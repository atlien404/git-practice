(function (root) {
  'use strict';

  // Screens talk only to RoofTags.store. IndexedDB (or localStorage if
  // IndexedDB is blocked) stays inside this file.
  //
  // A shared backend later assigns RoofTags.store.setRemote({ pull, push }):
  //   pull() -> { jobs, findings }
  //   push(kind, record) with kind "job" | "finding" | "delete-job" | "delete-finding" | "clear"
  // init() merges a pull after the device copy loads.
  // applyCloseout() is the rule a live update should keep: a fix wins over an open record.
  // Photo fields are data URLs today. A remote adapter can upload the file and store a URL in the same field.

  var RT = root.RoofTags = root.RoofTags || {};
  var DB_NAME = 'roof-tags';
  var DB_VERSION = 1;
  var LS_KEY = 'roofTags.db.v1';

  var state = { jobs: [], findings: [] };
  var dbp = null;
  var memoryMode = false;
  var remote = null;

  function openDb() {
    if (dbp) return dbp;
    dbp = new Promise(function (resolve, reject) {
      if (!root.indexedDB) {
        reject(new Error('IndexedDB is not available'));
        return;
      }
      var req = root.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('jobs')) db.createObjectStore('jobs', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('findings')) db.createObjectStore('findings', { keyPath: 'id' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('Could not open storage')); };
    });
    dbp.then(function () {}, function () { dbp = null; });
    return dbp;
  }

  function getAll(db, name) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(name, 'readonly');
      var req = tx.objectStore(name).getAll();
      req.onsuccess = function () { resolve(req.result || []); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function txDone(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error('Save failed')); };
      tx.onabort = function () { reject(tx.error || new Error('Save aborted')); };
    });
  }

  function friendly(err) {
    var name = err && err.name;
    var message = err && err.message ? err.message : '';
    if (name === 'QuotaExceededError' || /quota/i.test(message)) {
      return new Error('This phone is out of storage space. Export a backup, then delete old findings with photos.');
    }
    return err || new Error('Save failed');
  }

  function readLocal() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return { jobs: [], findings: [] };
      var data = JSON.parse(raw);
      return { jobs: data.jobs || [], findings: data.findings || [] };
    } catch (err) {
      return { jobs: [], findings: [] };
    }
  }

  function saveLocal() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ jobs: state.jobs, findings: state.findings }));
    } catch (err) {
      throw friendly(err);
    }
  }

  function byCreatedDesc(a, b) {
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  }

  function byWork(a, b) {
    var ar = a.status === 'fixed' ? 1 : 0;
    var br = b.status === 'fixed' ? 1 : 0;
    if (ar !== br) return ar - br;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  }

  function resort() {
    state.jobs.sort(byCreatedDesc);
    state.findings.sort(byWork);
  }

  function idMap() {
    var map = {};
    state.jobs.forEach(function (job) { map[job.id] = true; });
    state.findings.forEach(function (finding) { map[finding.id] = true; });
    return map;
  }

  function uniqueId() {
    var taken = idMap();
    var id = RT.codec.shortId(6);
    var guard = 0;
    while (taken[id] && guard < 8) {
      id = RT.codec.shortId(6);
      guard += 1;
    }
    return id;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function notify(kind, record) {
    if (!remote || typeof remote.push !== 'function') return Promise.resolve();
    return Promise.resolve().then(function () {
      return remote.push(kind, record);
    }).catch(function () {});
  }

  function putRecord(storeName, record) {
    if (memoryMode) {
      saveLocal();
      return Promise.resolve();
    }
    return openDb().then(function (db) {
      var tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      return txDone(tx);
    }).catch(function (err) { throw friendly(err); });
  }

  function putAll(jobs, findings) {
    if (memoryMode) {
      saveLocal();
      return Promise.resolve();
    }
    return openDb().then(function (db) {
      var tx = db.transaction(['jobs', 'findings'], 'readwrite');
      var jobsStore = tx.objectStore('jobs');
      var findingsStore = tx.objectStore('findings');
      jobsStore.clear();
      findingsStore.clear();
      jobs.forEach(function (job) { jobsStore.put(job); });
      findings.forEach(function (finding) { findingsStore.put(finding); });
      return txDone(tx);
    }).catch(function (err) { throw friendly(err); });
  }

  function blankFinding(partial) {
    var now = nowIso();
    return {
      id: partial.id,
      jobId: partial.jobId || '',
      jobName: partial.jobName || '',
      title: partial.title || 'Finding',
      type: partial.type || 'o',
      notes: partial.notes || '',
      lat: partial.lat == null ? null : Number(partial.lat),
      lng: partial.lng == null ? null : Number(partial.lng),
      accuracyM: partial.accuracyM == null || partial.accuracyM === '' ? null : Number(partial.accuracyM),
      beforePhoto: safePhoto(partial.beforePhoto || ''),
      status: partial.status === 'fixed' ? 'fixed' : 'open',
      createdAt: partial.createdAt || now,
      updatedAt: now,
      fixedAt: partial.fixedAt || '',
      fixedBy: partial.fixedBy || '',
      fixedNote: partial.fixedNote || '',
      afterPhoto: safePhoto(partial.afterPhoto || '')
    };
  }

  function safePhoto(url) {
    if (typeof url !== 'string') return '';
    if (url.indexOf('data:image/jpeg;') === 0 || url.indexOf('data:image/png;') === 0 || url.indexOf('data:image/webp;') === 0) return url;
    return '';
  }

  function validCoord(lat, lng) {
    return typeof lat === 'number' && typeof lng === 'number' && isFinite(lat) && isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  }

  var api = {
    setRemote: function (adapter) { remote = adapter || null; },

    init: function () {
      var loaded = openDb().then(function (db) {
        return Promise.all([getAll(db, 'jobs'), getAll(db, 'findings')]);
      }).then(function (both) {
        memoryMode = false;
        state.jobs = both[0];
        state.findings = both[1];
      }).catch(function () {
        memoryMode = true;
        var local = readLocal();
        state.jobs = local.jobs;
        state.findings = local.findings;
      }).then(function () {
        resort();
        if (remote && typeof remote.pull === 'function') {
          return Promise.resolve().then(function () { return remote.pull(); }).then(function (incoming) {
            if (incoming) return api.importData(incoming, 'merge');
          }).catch(function () {});
        }
      }).then(function () { return api.getState(); });
      return loaded;
    },

    storageLabel: function () {
      return memoryMode ? 'localStorage' : 'IndexedDB';
    },

    getState: function () {
      return { jobs: state.jobs.slice(), findings: state.findings.slice() };
    },

    job: function (id) {
      for (var i = 0; i < state.jobs.length; i++) if (state.jobs[i].id === id) return state.jobs[i];
      return null;
    },

    finding: function (id) {
      for (var i = 0; i < state.findings.length; i++) if (state.findings[i].id === id) return state.findings[i];
      return null;
    },

    findingsForJob: function (jobId) {
      return state.findings.filter(function (finding) { return finding.jobId === jobId; });
    },

    counts: function (jobId) {
      var list = api.findingsForJob(jobId);
      var fixed = 0;
      for (var i = 0; i < list.length; i++) if (list[i].status === 'fixed') fixed += 1;
      return { open: list.length - fixed, fixed: fixed, total: list.length };
    },

    createJob: function (input) {
      var name = String(input.name || '').trim();
      if (!name) return Promise.reject(new Error('Enter a job name.'));
      var now = nowIso();
      var job = {
        id: uniqueId(),
        name: name.slice(0, 48),
        address: String(input.address || '').trim().slice(0, 80),
        createdAt: now,
        updatedAt: now
      };
      state.jobs.unshift(job);
      resort();
      return putRecord('jobs', job).then(function () {
        return notify('job', job).then(function () { return job; });
      });
    },

    updateJob: function (id, patch) {
      var job = api.job(id);
      if (!job) return Promise.reject(new Error('Job not on this phone.'));
      var name = patch.name != null ? String(patch.name).trim().slice(0, 48) : job.name;
      if (!name) return Promise.reject(new Error('Enter a job name.'));
      var next = {
        id: job.id,
        name: name,
        address: patch.address != null ? String(patch.address).trim().slice(0, 80) : job.address,
        createdAt: job.createdAt,
        updatedAt: nowIso()
      };
      var index = state.jobs.findIndex(function (item) { return item.id === id; });
      state.jobs[index] = next;
      state.findings.forEach(function (finding, i) {
        if (finding.jobId === id && finding.jobName !== next.name) {
          state.findings[i] = Object.assign({}, finding, { jobName: next.name, updatedAt: next.updatedAt });
        }
      });
      resort();
      var writes = [putRecord('jobs', next)];
      state.findings.forEach(function (finding) {
        if (finding.jobId === id) writes.push(putRecord('findings', finding));
      });
      return Promise.all(writes).then(function () {
        return notify('job', next).then(function () { return next; });
      });
    },

    deleteJob: function (id) {
      var doomed = state.findings.filter(function (finding) { return finding.jobId === id; }).map(function (finding) { return finding.id; });
      state.jobs = state.jobs.filter(function (job) { return job.id !== id; });
      state.findings = state.findings.filter(function (finding) { return finding.jobId !== id; });
      var done;
      if (memoryMode) {
        saveLocal();
        done = Promise.resolve();
      } else {
        done = openDb().then(function (db) {
          var tx = db.transaction(['jobs', 'findings'], 'readwrite');
          tx.objectStore('jobs').delete(id);
          doomed.forEach(function (fid) { tx.objectStore('findings').delete(fid); });
          return txDone(tx);
        }).catch(function (err) { throw friendly(err); });
      }
      return done.then(function () { return notify('delete-job', { id: id }); });
    },

    createFinding: function (input) {
      var job = api.job(input.jobId);
      if (!job) return Promise.reject(new Error('Pick a job first.'));
      var title = String(input.title || '').trim();
      if (!title) return Promise.reject(new Error('Enter a short title.'));
      if (!input.type) return Promise.reject(new Error('Pick a repair type.'));
      var lat = input.lat == null ? null : Number(input.lat);
      var lng = input.lng == null ? null : Number(input.lng);
      if (!validCoord(lat, lng)) return Promise.reject(new Error('Get a GPS fix, or type the latitude and longitude.'));
      var finding = blankFinding({
        id: uniqueId(),
        jobId: job.id,
        jobName: job.name,
        title: title.slice(0, 60),
        type: input.type,
        notes: String(input.notes || '').trim().slice(0, 240),
        lat: Number(RT.codec.roundCoord(lat)),
        lng: Number(RT.codec.roundCoord(lng)),
        accuracyM: input.accuracyM == null ? null : Number(input.accuracyM),
        beforePhoto: safePhoto(input.beforePhoto || ''),
        status: 'open'
      });
      state.findings.unshift(finding);
      resort();
      return putRecord('findings', finding).then(function () {
        return notify('finding', finding).then(function () { return finding; });
      });
    },

    updateFinding: function (id, patch) {
      var current = api.finding(id);
      if (!current) return Promise.reject(new Error('Finding not on this phone.'));
      var next = Object.assign({}, current, patch, { id: current.id, updatedAt: nowIso() });
      if (patch.beforePhoto != null) next.beforePhoto = safePhoto(patch.beforePhoto);
      if (patch.afterPhoto != null) next.afterPhoto = safePhoto(patch.afterPhoto);
      if (next.lat != null) next.lat = Number(next.lat);
      if (next.lng != null) next.lng = Number(next.lng);
      var index = state.findings.findIndex(function (item) { return item.id === id; });
      state.findings[index] = next;
      resort();
      return putRecord('findings', next).then(function () {
        return notify('finding', next).then(function () { return next; });
      });
    },

    deleteFinding: function (id) {
      state.findings = state.findings.filter(function (finding) { return finding.id !== id; });
      var done;
      if (memoryMode) {
        saveLocal();
        done = Promise.resolve();
      } else {
        done = openDb().then(function (db) {
          var tx = db.transaction('findings', 'readwrite');
          tx.objectStore('findings').delete(id);
          return txDone(tx);
        }).catch(function (err) { throw friendly(err); });
      }
      return done.then(function () { return notify('delete-finding', { id: id }); });
    },

    ensureFromTag: function (tag) {
      if (!tag || !tag.id) return Promise.reject(new Error('This link has no finding id.'));
      var chain = Promise.resolve(tag.jobId || '');
      if (tag.jobId) {
        if (!api.job(tag.jobId)) {
          var created = nowIso();
          var job = {
            id: tag.jobId,
            name: (tag.jobName || 'Job').slice(0, 48),
            address: '',
            createdAt: created,
            updatedAt: created
          };
          state.jobs.unshift(job);
          chain = putRecord('jobs', job).then(function () { return tag.jobId; });
        }
      } else if (tag.jobName) {
        var match = null;
        for (var i = 0; i < state.jobs.length; i++) {
          if (state.jobs[i].name === tag.jobName) match = state.jobs[i];
        }
        if (match) chain = Promise.resolve(match.id);
        else chain = api.createJob({ name: tag.jobName, address: '' }).then(function (job) { return job.id; });
      }
      return chain.then(function (jobId) {
        var existing = api.finding(tag.id);
        var job = jobId ? api.job(jobId) : null;
        if (!existing) {
          var finding = blankFinding({
            id: tag.id,
            jobId: jobId || '',
            jobName: tag.jobName || (job ? job.name : ''),
            title: tag.title || 'Finding',
            type: tag.type || 'o',
            notes: tag.notes || '',
            lat: tag.lat,
            lng: tag.lng,
            status: 'open'
          });
          state.findings.unshift(finding);
          resort();
          return putRecord('findings', finding).then(function () { return finding; });
        }
        var patch = {};
        if (!existing.jobId && jobId) patch.jobId = jobId;
        if (!existing.jobName && (tag.jobName || (job && job.name))) patch.jobName = tag.jobName || job.name;
        if (!existing.title && tag.title) patch.title = tag.title;
        if (!existing.notes && tag.notes) patch.notes = tag.notes;
        if (existing.lat == null && tag.lat != null) patch.lat = tag.lat;
        if (existing.lng == null && tag.lng != null) patch.lng = tag.lng;
        if (!existing.type && tag.type) patch.type = tag.type;
        if (!Object.keys(patch).length) return existing;
        return api.updateFinding(existing.id, patch);
      });
    },

    applyCloseout: function (closeout) {
      var c = normalizeCloseout(closeout);
      if (!c.id) return Promise.reject(new Error('This close-out has no finding id.'));
      return api.ensureFromTag({
        id: c.id,
        jobId: c.jobId,
        jobName: c.jobName,
        title: c.title,
        type: c.type,
        lat: c.lat,
        lng: c.lng,
        notes: ''
      }).then(function (finding) {
        var patch = {
          status: 'fixed',
          fixedAt: c.fixedAt || nowIso(),
          fixedBy: c.crew || finding.fixedBy || '',
          fixedNote: c.note || finding.fixedNote || ''
        };
        if (c.title && !finding.title) patch.title = c.title;
        if (c.afterPhoto) patch.afterPhoto = c.afterPhoto;
        return api.updateFinding(finding.id, patch);
      });
    },

    exportData: function () {
      return {
        app: 'roof-tags',
        version: 1,
        exportedAt: nowIso(),
        jobs: state.jobs,
        findings: state.findings
      };
    },

    importData: function (data, mode) {
      if (typeof data === 'string') data = parseAny(data);
      if (Array.isArray(data)) {
        var list = data;
        return list.reduce(function (chain, item) {
          return chain.then(function () { return api.applyCloseout(item); });
        }, Promise.resolve()).then(function () {
          return { kind: 'closeout', count: list.length };
        });
      }
      if (data && (data.kind === 'roof-tags-closeout' || data.kind === 'closeout')) {
        return api.applyCloseout(data).then(function () { return { kind: 'closeout', count: 1 }; });
      }
      if (data && data.kind === 'roof-tags-closeouts' && Array.isArray(data.items)) {
        return api.importData(data.items);
      }
      if (!data || !Array.isArray(data.jobs) || !Array.isArray(data.findings)) {
        return Promise.reject(new Error('This file is not a roof tags backup or a close-out.'));
      }
      if (mode === 'replace') {
        state.jobs = data.jobs.map(cleanJob);
        state.findings = data.findings.map(cleanFinding);
        resort();
        return putAll(state.jobs, state.findings).then(function () {
          return { kind: 'backup', mode: 'replace', jobs: state.jobs.length, findings: state.findings.length };
        });
      }
      data.jobs.forEach(function (incoming) { mergeJob(cleanJob(incoming)); });
      data.findings.forEach(function (incoming) { mergeFinding(cleanFinding(incoming)); });
      resort();
      return putAll(state.jobs, state.findings).then(function () {
        return { kind: 'backup', mode: 'merge', jobs: data.jobs.length, findings: data.findings.length };
      });
    },

    clearAll: function () {
      state.jobs = [];
      state.findings = [];
      return putAll([], []).then(function () { return notify('clear', {}); });
    }
  };

  function cleanJob(job) {
    var now = nowIso();
    return {
      id: String(job.id || uniqueId()),
      name: String(job.name || 'Job').slice(0, 48),
      address: String(job.address || '').slice(0, 80),
      createdAt: job.createdAt || now,
      updatedAt: job.updatedAt || job.createdAt || now
    };
  }

  function cleanFinding(finding) {
    return blankFinding(finding);
  }

  function mergeJob(incoming) {
    var local = api.job(incoming.id);
    if (!local) {
      state.jobs.unshift(incoming);
      return;
    }
    if (String(incoming.updatedAt || '') >= String(local.updatedAt || '')) {
      var index = state.jobs.findIndex(function (job) { return job.id === incoming.id; });
      state.jobs[index] = incoming;
    }
  }

  function mergeFinding(incoming) {
    var local = api.finding(incoming.id);
    if (!local) {
      ensureJobShell(incoming);
      state.findings.unshift(incoming);
      return;
    }
    if (incoming.status === 'fixed' && local.status !== 'fixed') {
      var fixed = Object.assign({}, local, {
        status: 'fixed',
        fixedAt: incoming.fixedAt || local.fixedAt,
        fixedBy: incoming.fixedBy || local.fixedBy,
        fixedNote: incoming.fixedNote || local.fixedNote,
        updatedAt: nowIso()
      });
      if (incoming.afterPhoto) fixed.afterPhoto = incoming.afterPhoto;
      if (!local.notes && incoming.notes) fixed.notes = incoming.notes;
      if (!local.beforePhoto && incoming.beforePhoto) fixed.beforePhoto = incoming.beforePhoto;
      if (local.lat == null && incoming.lat != null) fixed.lat = incoming.lat;
      if (local.lng == null && incoming.lng != null) fixed.lng = incoming.lng;
      var fixedIndex = state.findings.findIndex(function (item) { return item.id === incoming.id; });
      state.findings[fixedIndex] = fixed;
      return;
    }
    if (String(incoming.updatedAt || '') >= String(local.updatedAt || '')) {
      var next = Object.assign({}, incoming);
      if (!incoming.beforePhoto) next.beforePhoto = local.beforePhoto;
      if (!incoming.afterPhoto) next.afterPhoto = local.afterPhoto;
      var index = state.findings.findIndex(function (item) { return item.id === incoming.id; });
      state.findings[index] = next;
    }
  }

  function ensureJobShell(finding) {
    if (finding.jobId && api.job(finding.jobId)) return;
    var created = nowIso();
    var job = {
      id: finding.jobId || uniqueId(),
      name: finding.jobName || 'Job',
      address: '',
      createdAt: created,
      updatedAt: created
    };
    finding.jobId = job.id;
    state.jobs.unshift(job);
  }

  function normalizeCloseout(closeout) {
    if (!closeout || typeof closeout !== 'object') throw new Error('Close-out was empty.');
    return {
      id: closeout.id,
      jobId: closeout.jobId || '',
      jobName: closeout.jobName || closeout.job || '',
      title: closeout.title || '',
      type: closeout.type || 'o',
      lat: closeout.lat == null || closeout.lat === '' ? null : Number(closeout.lat),
      lng: closeout.lng == null || closeout.lng === '' ? null : Number(closeout.lng),
      crew: closeout.crew || closeout.fixedBy || '',
      fixedAt: closeout.fixedAt || '',
      note: closeout.note || closeout.fixedNote || '',
      afterPhoto: safePhoto(closeout.afterPhoto || '')
    };
  }

  function parseAny(text) {
    var trimmed = String(text || '').trim();
    if (!trimmed) throw new Error('Nothing to import.');
    if (trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[') return JSON.parse(trimmed);
    var closeout = RT.codec.parseCloseoutText(trimmed);
    if (closeout) return closeout;
    throw new Error('Paste a close-out or choose a JSON backup file.');
  }

  api.parseAny = parseAny;
  RT.store = api;
})(typeof window !== 'undefined' ? window : globalThis);
