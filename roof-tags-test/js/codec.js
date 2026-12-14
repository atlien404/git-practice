(function (root) {
  'use strict';

  var RT = root.RoofTags = root.RoofTags || {};

  // Short codes keep the NFC link small. Labels are what people see on screen.
  var TYPES = [
    { code: 'p', label: 'Puncture' },
    { code: 's', label: 'Open seam' },
    { code: 'f', label: 'Flashing' },
    { code: 'd', label: 'Drain' },
    { code: 'm', label: 'Membrane' },
    { code: 'b', label: 'Blister' },
    { code: 'c', label: 'Curb' },
    { code: 'e', label: 'Edge metal' },
    { code: 'w', label: 'Ponding' },
    { code: 'k', label: 'Pitch pocket' },
    { code: 'o', label: 'Other' }
  ];

  // NTAG215 user memory is 504 bytes. The safe line leaves a little room
  // for phones that refuse to fill the tag to the last byte.
  var NTAG215_BYTES = 504;
  var NTAG215_SAFE = 490;
  var NTAG216_BYTES = 888;

  function typeByCode(code) {
    for (var i = 0; i < TYPES.length; i++) {
      if (TYPES[i].code === code) return TYPES[i];
    }
    return { code: code || 'o', label: 'Other' };
  }

  function encodePairs(pairs) {
    var parts = [];
    for (var i = 0; i < pairs.length; i++) {
      var value = pairs[i][1];
      if (value == null || value === '') continue;
      parts.push(encodeURIComponent(pairs[i][0]) + '=' + encodeURIComponent(String(value)));
    }
    return parts.join('&');
  }

  function decodePairs(hash) {
    var out = {};
    var raw = String(hash || '').replace(/^#/, '');
    if (!raw) return out;
    var parts = raw.split('&');
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      var eq = parts[i].indexOf('=');
      var key = dec(eq < 0 ? parts[i] : parts[i].slice(0, eq));
      var value = dec(eq < 0 ? '' : parts[i].slice(eq + 1));
      out[key] = value;
    }
    return out;
  }

  function dec(value) {
    try { return decodeURIComponent(value); } catch (err) { return value; }
  }

  function num(value) {
    if (value == null || value === '') return null;
    var n = Number(value);
    return isFinite(n) ? n : null;
  }

  function roundCoord(value) {
    var n = num(value);
    if (n == null) return '';
    return (Math.round(n * 1e5) / 1e5).toFixed(5);
  }

  function findingPairs(fields, includeNotes) {
    var pairs = [
      ['v', '1'],
      ['i', fields.id || ''],
      ['ji', fields.jobId || ''],
      ['j', fields.jobName || fields.job || ''],
      ['t', fields.title || ''],
      ['y', fields.type || 'o'],
      ['la', roundCoord(fields.lat)],
      ['ln', roundCoord(fields.lng)]
    ];
    if (includeNotes && fields.notes) pairs.push(['n', fields.notes]);
    return pairs;
  }

  function hashForFinding(fields, includeNotes) {
    return encodePairs(findingPairs(fields, includeNotes));
  }

  function hashForCloseout(closeout) {
    return encodePairs([
      ['v', '1'],
      ['x', '1'],
      ['i', closeout.id || ''],
      ['ji', closeout.jobId || ''],
      ['j', closeout.jobName || closeout.job || ''],
      ['t', closeout.title || ''],
      ['y', closeout.type || ''],
      ['la', roundCoord(closeout.lat)],
      ['ln', roundCoord(closeout.lng)],
      ['w', closeout.crew || closeout.fixedBy || ''],
      ['at', closeout.fixedAt || ''],
      ['note', oneLine(closeout.note || closeout.fixedNote || '')]
    ]);
  }

  function decodeHash(hash) {
    var q = decodePairs(hash);
    if (!q.i && q.x !== '1') return null;
    var common = {
      id: q.i || '',
      jobId: q.ji || '',
      jobName: q.j || '',
      title: q.t || '',
      type: q.y || 'o',
      lat: num(q.la),
      lng: num(q.ln)
    };
    if (q.x === '1') {
      return {
        kind: 'closeout',
        id: common.id,
        jobId: common.jobId,
        jobName: common.jobName,
        title: common.title,
        type: common.type,
        lat: common.lat,
        lng: common.lng,
        crew: q.w || '',
        fixedAt: q.at || '',
        note: q.note || ''
      };
    }
    return {
      kind: 'finding',
      id: common.id,
      jobId: common.jobId,
      jobName: common.jobName,
      title: common.title,
      type: common.type,
      lat: common.lat,
      lng: common.lng,
      notes: q.n || ''
    };
  }

  // NDEF URI record inside a TLV, the way a tag stores a web link.
  // https:// is abbreviation code 0x04, so those 8 characters are one byte.
  // Hand check: https://example.com -> 19 bytes.
  function ndefUriBytes(url) {
    var rest = String(url || '');
    if (rest.indexOf('https://') === 0) rest = rest.slice(8);
    else if (rest.indexOf('http://') === 0) rest = rest.slice(7);
    var restBytes = new TextEncoder().encode(rest).length;
    var payload = 1 + restBytes;
    var record = 1 + 1 + (payload > 255 ? 4 : 1) + 1 + payload;
    return 1 + (record > 254 ? 3 : 1) + record + 1;
  }

  function tagFit(bytes) {
    if (bytes <= NTAG215_SAFE) return 'ntag215';
    if (bytes <= NTAG215_BYTES) return 'tight';
    if (bytes <= NTAG216_BYTES) return 'ntag216';
    return 'too-big';
  }

  // Key fields always go on the tag. Notes ride along only when the
  // finished NDEF record still fits an NTAG215 with room to spare.
  // Photos are never part of this URL.
  function chooseTag(pageUrl, fields) {
    var withNotes = hashForFinding(fields, true);
    var bare = hashForFinding(fields, false);
    var notesBytes = ndefUriBytes(pageUrl + '#' + withNotes);
    var bareBytes = ndefUriBytes(pageUrl + '#' + bare);
    var useNotes = !!(fields.notes) && notesBytes <= NTAG215_SAFE;
    return {
      hash: useNotes ? withNotes : bare,
      url: pageUrl + '#' + (useNotes ? withNotes : bare),
      bytes: useNotes ? notesBytes : bareBytes,
      notesOnTag: useNotes,
      notesDropped: !!(fields.notes) && !useNotes,
      bareBytes: bareBytes,
      notesBytes: notesBytes
    };
  }

  function formatAccuracy(meters) {
    var n = num(meters);
    if (n == null) return '';
    var feet = Math.round(n * 3.280839895);
    var metersText = n < 10 ? n.toFixed(1) : String(Math.round(n));
    return '± ' + feet + ' ft (' + metersText + ' m)';
  }

  function formatWhen(iso) {
    if (!iso) return '';
    var date = new Date(iso);
    if (isNaN(date.getTime())) return String(iso);
    try {
      return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch (err) {
      return date.toISOString();
    }
  }

  function oneLine(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function closeoutFromFinding(finding) {
    return {
      kind: 'roof-tags-closeout',
      version: 1,
      id: finding.id,
      jobId: finding.jobId || '',
      jobName: finding.jobName || '',
      title: finding.title || '',
      type: finding.type || 'o',
      lat: finding.lat,
      lng: finding.lng,
      crew: finding.fixedBy || '',
      fixedAt: finding.fixedAt || '',
      note: finding.fixedNote || '',
      afterPhoto: finding.afterPhoto || ''
    };
  }

  function closeoutText(closeout) {
    return [
      'roof-tags-closeout',
      'v: 1',
      'id: ' + (closeout.id || ''),
      'jobId: ' + (closeout.jobId || ''),
      'job: ' + oneLine(closeout.jobName || closeout.job || ''),
      'title: ' + oneLine(closeout.title || ''),
      'type: ' + (closeout.type || ''),
      'lat: ' + (closeout.lat == null ? '' : closeout.lat),
      'lng: ' + (closeout.lng == null ? '' : closeout.lng),
      'crew: ' + oneLine(closeout.crew || closeout.fixedBy || ''),
      'fixedAt: ' + (closeout.fixedAt || ''),
      'note: ' + oneLine(closeout.note || closeout.fixedNote || '')
    ].join('\n');
  }

  function parseCloseoutText(text) {
    var lines = String(text || '').split(/\r?\n/);
    var started = false;
    var obj = {};
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (!started) {
        if (line.trim() === 'roof-tags-closeout') started = true;
        continue;
      }
      var idx = line.indexOf(':');
      if (idx < 1) continue;
      obj[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
    if (!started || !obj.id) return null;
    return {
      kind: 'roof-tags-closeout',
      version: Number(obj.v || 1),
      id: obj.id,
      jobId: obj.jobId || '',
      jobName: obj.job || '',
      title: obj.title || '',
      type: obj.type || 'o',
      lat: num(obj.lat),
      lng: num(obj.lng),
      crew: obj.crew || '',
      fixedAt: obj.fixedAt || '',
      note: obj.note || ''
    };
  }

  function shortId(len) {
    var alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
    var size = len || 6;
    var bytes = new Uint8Array(size);
    root.crypto.getRandomValues(bytes);
    var out = '';
    for (var i = 0; i < bytes.length; i++) out += alphabet[bytes[i] % alphabet.length];
    return out;
  }

  RT.codec = {
    TYPES: TYPES,
    NTAG215_BYTES: NTAG215_BYTES,
    NTAG215_SAFE: NTAG215_SAFE,
    NTAG216_BYTES: NTAG216_BYTES,
    typeByCode: typeByCode,
    typeLabel: function (code) { return typeByCode(code).label; },
    hashForFinding: hashForFinding,
    hashForCloseout: hashForCloseout,
    decodeHash: decodeHash,
    ndefUriBytes: ndefUriBytes,
    tagFit: tagFit,
    chooseTag: chooseTag,
    formatAccuracy: formatAccuracy,
    formatWhen: formatWhen,
    closeoutFromFinding: closeoutFromFinding,
    closeoutText: closeoutText,
    parseCloseoutText: parseCloseoutText,
    shortId: shortId,
    roundCoord: roundCoord
  };
})(typeof window !== 'undefined' ? window : globalThis);
