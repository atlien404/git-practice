(function () {
  'use strict';

  var RT = window.RoofTags;
  var esc = RT.ui.esc;
  var app = document.getElementById('app');
  var ready = false;

  function hasCoord(finding) {
    return finding.lat != null && finding.lng != null && isFinite(Number(finding.lat)) && isFinite(Number(finding.lng));
  }

  function route() {
    var raw = (location.hash || '#/jobs').replace(/^#/, '');
    var qIndex = raw.indexOf('?');
    var path = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
    var query = new URLSearchParams(qIndex >= 0 ? raw.slice(qIndex + 1) : '');
    if (!path || path === '/') path = '/jobs';
    var parts = path.split('/').filter(Boolean).map(function (part) {
      try { return decodeURIComponent(part); } catch (err) { return part; }
    });
    return { parts: parts, query: query };
  }

  function setTabs(name) {
    ['jobs', 'map', 'data'].forEach(function (id) {
      var link = document.getElementById('tab-' + id);
      if (!link) return;
      if (id === name) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function render() {
    RT.mapView.destroy();
    window.scrollTo(0, 0);
    var r = route();
    var head = r.parts[0] || 'jobs';
    if (head === 'map') {
      setTabs('map');
      renderMap(r.query);
      return;
    }
    if (head === 'data') {
      setTabs('data');
      renderData();
      return;
    }
    setTabs('jobs');
    if (head === 'findings' && r.parts[1]) return renderFinding(r.parts[1]);
    if (head === 'jobs' && r.parts[1] === 'new') return renderNewJob();
    if (head === 'jobs' && r.parts[2] === 'new-finding') return renderNewFinding(r.parts[1]);
    if (head === 'jobs' && r.parts[1]) return renderJob(r.parts[1]);
    renderHome();
  }

  function renderHome() {
    var jobs = RT.store.getState().jobs;
    var cards = jobs.map(function (job) {
      var counts = RT.store.counts(job.id);
      return '<a class="row job" href="#/jobs/' + encodeURIComponent(job.id) + '">' +
        '<strong>' + esc(job.name) + '</strong>' +
        '<span class="sub">' + esc(job.address || 'No address') + ' · ' + counts.open + ' open · ' + counts.fixed + ' fixed</span>' +
      '</a>';
    }).join('');
    app.innerHTML =
      RT.ui.localBanner() +
      '<div class="stack tight">' +
        '<a class="btn" href="#/jobs/new">New job</a>' +
      '</div>' +
      '<h1>Jobs</h1>' +
      (cards
        ? '<div class="list">' + cards + '</div>'
        : '<div class="card"><p>No jobs on this phone yet.</p><p class="hint">Create a job, then add a finding for each repair spot. Each finding gets a short link you can write to an NFC tag.</p></div>');
  }

  function renderNewJob() {
    app.innerHTML =
      '<p class="back"><a href="#/jobs">Back</a></p>' +
      '<h1>New job</h1>' +
      '<form id="job-form" class="card">' +
        '<p class="banner bad" id="form-error" hidden></p>' +
        '<label class="field"><span>Job name</span><input name="name" required maxlength="48" autocomplete="off"></label>' +
        '<label class="field"><span>Address</span><input name="address" maxlength="80" autocomplete="street-address"></label>' +
        '<button class="btn" type="submit">Save job</button>' +
      '</form>';
    document.getElementById('job-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var form = event.target;
      var button = form.querySelector('button');
      button.disabled = true;
      RT.ui.setFormError('');
      RT.store.createJob({
        name: form.name.value,
        address: form.address.value
      }).then(function (job) {
        location.hash = '#/jobs/' + encodeURIComponent(job.id);
      }).catch(function (err) {
        RT.ui.setFormError(err.message);
        button.disabled = false;
      });
    });
  }

  function renderJob(id) {
    var job = RT.store.job(id);
    if (!job) {
      app.innerHTML = '<div class="card"><h1>Job not on this phone</h1><a class="btn" href="#/jobs">Jobs</a></div>';
      return;
    }
    var findings = RT.store.findingsForJob(id).map(findingRow).join('');
    app.innerHTML =
      '<p class="back"><a href="#/jobs">Jobs</a></p>' +
      '<h1>' + esc(job.name) + '</h1>' +
      '<p class="hint">' + esc(job.address || 'No address yet') + '</p>' +
      '<div class="stack tight">' +
        '<a class="btn" href="#/jobs/' + encodeURIComponent(id) + '/new-finding">Add finding</a>' +
        '<a class="btn plain" href="#/map?job=' + encodeURIComponent(id) + '">Map this job</a>' +
        '<a class="btn plain" href="stickers.html?job=' + encodeURIComponent(id) + '">Print QR stickers</a>' +
      '</div>' +
      '<h2>Findings</h2>' +
      (findings ? '<div class="list">' + findings + '</div>' : '<div class="card"><p>No findings yet. Add one at each repair spot.</p></div>') +
      '<details class="panel"><summary>Edit job</summary><div class="pad">' +
        '<form id="edit-job">' +
          '<p class="banner bad" id="form-error" hidden></p>' +
          '<label class="field"><span>Job name</span><input name="name" maxlength="48" value="' + esc(job.name) + '"></label>' +
          '<label class="field"><span>Address</span><input name="address" maxlength="80" value="' + esc(job.address) + '"></label>' +
          '<div class="stack">' +
            '<button class="btn" type="submit">Save job</button>' +
            '<button class="btn danger" type="button" id="delete-job">Delete job</button>' +
          '</div>' +
        '</form></div></details>';
    document.getElementById('edit-job').addEventListener('submit', function (event) {
      event.preventDefault();
      var form = event.target;
      RT.store.updateJob(id, { name: form.name.value, address: form.address.value }).then(function () {
        RT.ui.toast('Job saved. Rewrite any tag that used the old name.');
        render();
      }).catch(function (err) { RT.ui.setFormError(err.message); });
    });
    document.getElementById('delete-job').addEventListener('click', function () {
      RT.ui.confirmBox('Delete job', 'This removes the job and its findings from this phone. Tags already on the roof still open the old link.', 'Delete job').then(function (ok) {
        if (!ok) return;
        return RT.store.deleteJob(id).then(function () { location.hash = '#/jobs'; });
      }).catch(function (err) { RT.ui.toast(err.message); });
    });
  }

  function findingRow(finding) {
    var status = finding.status === 'fixed' ? 'fixed' : 'open';
    var acc = finding.accuracyM != null ? ' · ' + RT.codec.formatAccuracy(finding.accuracyM) : '';
    return '<a class="row ' + status + '" href="#/findings/' + encodeURIComponent(finding.id) + '">' +
      '<span class="badge ' + status + '">' + (status === 'fixed' ? 'Fixed' : 'Open') + '</span>' +
      '<strong>' + esc(finding.title) + '</strong>' +
      '<span class="sub">' + esc(RT.codec.typeLabel(finding.type)) + ' · ' + esc(finding.jobName || 'Job') + esc(acc) + '</span>' +
    '</a>';
  }

  function typeChips(selected) {
    return '<div class="chips" role="radiogroup" aria-label="Repair type">' +
      RT.codec.TYPES.map(function (type) {
        return '<label class="chip"><input type="radio" name="type" value="' + type.code + '"' +
          (type.code === selected ? ' checked' : '') + '><span>' + esc(type.label) + '</span></label>';
      }).join('') +
    '</div>';
  }

  function renderNewFinding(jobId) {
    var job = RT.store.job(jobId);
    if (!job) {
      app.innerHTML = '<div class="card"><h1>Job not on this phone</h1><a class="btn" href="#/jobs">Jobs</a></div>';
      return;
    }
    var fix = null;
    var photo = '';
    app.innerHTML =
      '<p class="back"><a href="#/jobs/' + encodeURIComponent(jobId) + '">Back</a></p>' +
      '<h1>New finding</h1>' +
      '<p class="hint">' + esc(job.name) + '</p>' +
      '<form id="finding-form">' +
        '<p class="banner bad" id="form-error" hidden></p>' +
        '<div class="card">' +
          '<label class="field"><span>Title</span><input name="title" required maxlength="60" autocomplete="off" placeholder="Open seam at drain"></label>' +
          '<div class="field-label">Repair type</div>' +
          typeChips('') +
          '<label class="field" style="margin-top:12px"><span>Notes</span><textarea name="notes" maxlength="240" placeholder="North edge, two feet from the drain"></textarea></label>' +
        '</div>' +
        '<div class="card">' +
          '<h2>Before photo</h2>' +
          '<p class="hint">The photo stays on this phone. It is not written to the tag.</p>' +
          '<label class="btn file-btn">Take before photo<input id="photo" type="file" accept="image/*" capture="environment"></label>' +
          '<img id="photo-preview" class="photo" alt="" hidden>' +
        '</div>' +
        '<div class="card">' +
          '<h2>Location</h2>' +
          '<p class="hint">Phone GPS on a roof is often 10 to 30 ft off. The number is this fix.</p>' +
          '<p id="gps-readout" class="meter">No fix yet.</p>' +
          '<button class="btn" type="button" id="btn-gps">Get GPS</button>' +
          '<details class="panel"><summary>Type latitude and longitude</summary><div class="pad">' +
            '<label class="field"><span>Latitude</span><input id="lat" inputmode="decimal" autocomplete="off"></label>' +
            '<label class="field"><span>Longitude</span><input id="lng" inputmode="decimal" autocomplete="off"></label>' +
            '<button class="btn plain" type="button" id="btn-typed">Use typed location</button>' +
          '</div></details>' +
        '</div>' +
        '<div id="tag-meter" class="meter">Tag size updates as you type.</div>' +
        '<button class="btn" type="submit">Save finding</button>' +
      '</form>';

    function draftFields() {
      var form = document.getElementById('finding-form');
      var selected = form.querySelector('input[name="type"]:checked');
      return {
        id: 'abcdef',
        jobId: job.id,
        jobName: job.name,
        title: form.title.value.trim() || 'Title',
        type: selected ? selected.value : 'o',
        notes: form.notes.value.trim(),
        lat: fix ? fix.lat : 0,
        lng: fix ? fix.lng : 0
      };
    }

    function refreshMeter() {
      var plan = RT.ui.tagPlan(draftFields());
      var message = RT.ui.fitMessage(plan);
      var extra = '';
      if (plan.notesOnTag) extra = ' Notes are included.';
      else if (plan.notesDropped) extra = ' Notes stay on this phone. They do not fit on an NTAG215 with this text.';
      else extra = ' Notes are empty, so the tag carries the key fields only.';
      var el = document.getElementById('tag-meter');
      el.className = 'meter ' + message.cls;
      el.textContent = message.text + extra;
    }

    function showFix() {
      var el = document.getElementById('gps-readout');
      if (!fix) {
        el.className = 'meter';
        el.textContent = 'No fix yet.';
        return;
      }
      var wide = fix.accuracyM != null && fix.accuracyM > 9.2;
      el.className = 'meter ' + (fix.accuracyM == null ? 'warn' : wide ? 'warn' : 'ok');
      var line = Number(fix.lat).toFixed(5) + ', ' + Number(fix.lng).toFixed(5);
      if (fix.accuracyM != null) {
        line += ' · ' + RT.codec.formatAccuracy(fix.accuracyM);
        if (wide) line += '. Wider than 30 ft. Step into the open and try again.';
      } else {
        line += '. Typed coordinates. Accuracy unknown.';
      }
      el.textContent = line;
    }

    document.getElementById('finding-form').addEventListener('input', refreshMeter);
    document.getElementById('finding-form').addEventListener('change', refreshMeter);
    refreshMeter();

    document.getElementById('photo').addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      RT.ui.compressImage(file).then(function (url) {
        photo = url;
        var img = document.getElementById('photo-preview');
        img.src = url;
        img.hidden = false;
        img.alt = 'Before photo';
      }).catch(function (err) { RT.ui.setFormError(err.message); });
    });

    document.getElementById('btn-gps').addEventListener('click', function () {
      var button = document.getElementById('btn-gps');
      button.disabled = true;
      button.textContent = 'Looking for GPS…';
      readGps().then(function (pos) {
        fix = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyM: pos.coords.accuracy
        };
        showFix();
      }).catch(function (err) {
        RT.ui.setFormError(gpsError(err));
      }).then(function () {
        button.disabled = false;
        button.textContent = 'Get GPS';
      });
    });

    document.getElementById('btn-typed').addEventListener('click', function () {
      var lat = Number(document.getElementById('lat').value);
      var lng = Number(document.getElementById('lng').value);
      if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        RT.ui.setFormError('Enter a latitude from -90 to 90 and a longitude from -180 to 180.');
        return;
      }
      fix = { lat: lat, lng: lng, accuracyM: null };
      RT.ui.setFormError('');
      showFix();
    });

    document.getElementById('finding-form').addEventListener('submit', function (event) {
      event.preventDefault();
      var form = event.target;
      var button = form.querySelector('button[type="submit"]');
      var selected = form.querySelector('input[name="type"]:checked');
      if (!selected) return RT.ui.setFormError('Pick a repair type.');
      if (!fix) return RT.ui.setFormError('Get a GPS fix, or type the latitude and longitude.');
      button.disabled = true;
      RT.ui.setFormError('');
      RT.store.createFinding({
        jobId: job.id,
        title: form.title.value,
        type: selected.value,
        notes: form.notes.value,
        lat: fix.lat,
        lng: fix.lng,
        accuracyM: fix.accuracyM,
        beforePhoto: photo
      }).then(function (finding) {
        location.hash = '#/findings/' + encodeURIComponent(finding.id);
      }).catch(function (err) {
        RT.ui.setFormError(err.message);
        button.disabled = false;
      });
    });
  }

  function renderFinding(id) {
    var finding = RT.store.finding(id);
    if (!finding) {
      app.innerHTML = '<div class="card"><h1>Finding not on this phone</h1><p class="hint">Open the tag on this phone, or import a backup under Data.</p><a class="btn" href="#/jobs">Jobs</a></div>';
      return;
    }
    var plan = RT.ui.tagPlan(finding);
    var message = RT.ui.fitMessage(plan);
    var status = finding.status === 'fixed' ? 'fixed' : 'open';
    var photo = RT.ui.safePhoto(finding.beforePhoto);
    var after = RT.ui.safePhoto(finding.afterPhoto);
    var acc = finding.accuracyM != null ? RT.codec.formatAccuracy(finding.accuracyM) : 'Accuracy not stored';
    var coordText = hasCoord(finding)
      ? Number(finding.lat).toFixed(5) + ', ' + Number(finding.lng).toFixed(5) + ' · ' + acc
      : 'No GPS on this finding yet.';
    var notesLine = plan.notesOnTag
      ? 'Notes are in the tag link.'
      : (plan.notesDropped ? 'Notes stay on this phone. They do not fit on an NTAG215 with this text.' : 'The tag carries id, job, title, type, and location.');
    var writeBlock = '';
    if (RT.nfc.canWrite()) {
      writeBlock = '<button class="btn" type="button" id="write-tag"' + (message.cls === 'bad' ? ' disabled' : '') + '>Write NFC tag</button>';
    }
    app.innerHTML =
      '<p class="back"><a href="#/jobs/' + encodeURIComponent(finding.jobId) + '">Back to job</a></p>' +
      RT.ui.localBanner() +
      '<span class="badge ' + status + '">' + (status === 'fixed' ? 'Fixed' : 'Open') + '</span>' +
      '<h1>' + esc(finding.title) + '</h1>' +
      '<p class="hint">' + esc(RT.codec.typeLabel(finding.type)) + ' · ' + esc(finding.jobName || 'Job') + '</p>' +
      '<p class="id-line">Tag ' + esc(finding.id) + '</p>' +
      '<p class="meter ' + (hasCoord(finding) && finding.accuracyM != null && finding.accuracyM <= 9.2 ? 'ok' : 'warn') + '">' +
        esc(coordText) +
      '</p>' +
      '<p class="meter ' + message.cls + '" id="fit-line">' + esc(message.text + ' ' + notesLine) + '</p>' +
      '<div class="stack tight">' +
        writeBlock +
        '<button class="btn' + (RT.nfc.canWrite() ? ' plain' : '') + '" type="button" id="copy-link">Copy link</button>' +
        (hasCoord(finding) ? '<a class="btn plain" href="' + esc(RT.ui.mapsUrl(finding.lat, finding.lng)) + '" target="_blank" rel="noopener">Navigate</a>' : '') +
      '</div>' +
      '<label class="field"><span>Tag link</span><textarea class="link-box" id="tag-url" rows="3" readonly spellcheck="false">' + esc(plan.url) + '</textarea></label>' +
      '<div class="qr-box" id="qr"></div>' +
      iphonePanel() +
      (finding.notes ? '<div class="card"><h2>Notes</h2><p class="notes">' + esc(finding.notes) + '</p></div>' : '') +
      (photo ? '<div class="card"><h2>Before photo</h2><img class="photo" alt="Before photo" src="' + photo + '"></div>' : '<p class="hint">No before photo on this phone.</p>') +
      (status === 'fixed'
        ? '<div class="card"><h2>Fixed</h2><p>' + esc(finding.fixedBy || 'Crew') + ' · ' + esc(RT.codec.formatWhen(finding.fixedAt)) + '</p>' +
          (finding.fixedNote ? '<p class="notes">' + esc(finding.fixedNote) + '</p>' : '') +
          (after ? '<img class="photo" alt="After photo" src="' + after + '">' : '<p class="hint">No after photo on this phone. Import the crew JSON to add it.</p>') +
          '</div>'
        : '') +
      '<div class="stack tight">' +
        '<button class="btn plain" type="button" id="refresh-gps">Refresh GPS</button>' +
        '<a class="btn plain" href="stickers.html?finding=' + encodeURIComponent(finding.id) + '">Print this QR</a>' +
      '</div>' +
      '<details class="panel"><summary>Edit finding</summary><div class="pad"><form id="edit-finding">' +
        '<p class="banner bad" id="form-error" hidden></p>' +
        '<label class="field"><span>Title</span><input name="title" maxlength="60" value="' + esc(finding.title) + '"></label>' +
        '<div class="field-label">Repair type</div>' + typeChips(finding.type) +
        '<label class="field" style="margin-top:12px"><span>Notes</span><textarea name="notes" maxlength="240">' + esc(finding.notes) + '</textarea></label>' +
        '<label class="btn file-btn">Replace before photo<input id="replace-photo" type="file" accept="image/*" capture="environment"></label>' +
        '<div class="stack" style="margin-top:10px">' +
          '<button class="btn" type="submit">Save edits</button>' +
          '<button class="btn danger" type="button" id="delete-finding">Delete finding</button>' +
        '</div>' +
      '</form></div></details>';

    try {
      document.getElementById('qr').innerHTML = RT.qr.svg(plan.url, 'QR code for tag ' + finding.id);
    } catch (err) {
      document.getElementById('qr').textContent = 'QR code could not be drawn.';
    }

    var copy = document.getElementById('copy-link');
    copy.addEventListener('click', function () {
      var url = document.getElementById('tag-url').value;
      RT.ui.copyText(url).then(function (ok) {
        RT.ui.toast(ok ? 'Link copied.' : 'Select the link and copy it.');
        if (!ok) document.getElementById('tag-url').focus();
      });
    });

    var write = document.getElementById('write-tag');
    if (write) {
      write.addEventListener('click', function () {
        var url = document.getElementById('tag-url').value;
        write.disabled = true;
        write.textContent = 'Hold the tag to the phone…';
        RT.nfc.writeUrl(url).then(function () {
          RT.ui.toast('Tag written. Tap it with a phone to test the link.');
        }).catch(function (err) {
          RT.ui.toast(RT.nfc.explainError(err));
        }).then(function () {
          write.disabled = false;
          write.textContent = 'Write NFC tag';
        });
      });
    }

    document.getElementById('refresh-gps').addEventListener('click', function () {
      var button = document.getElementById('refresh-gps');
      button.disabled = true;
      readGps().then(function (pos) {
        return RT.store.updateFinding(id, {
          lat: Number(RT.codec.roundCoord(pos.coords.latitude)),
          lng: Number(RT.codec.roundCoord(pos.coords.longitude)),
          accuracyM: pos.coords.accuracy
        });
      }).then(function () {
        RT.ui.toast('Location updated. Write the tag again so the roof tag matches.');
        render();
      }).catch(function (err) {
        button.disabled = false;
        RT.ui.toast(err.message && err.code == null ? err.message : gpsError(err));
      });
    });

    var replace = document.getElementById('replace-photo');
    var nextPhoto = null;
    replace.addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      RT.ui.compressImage(file).then(function (url) {
        nextPhoto = url;
        RT.ui.toast('Photo ready. Save edits to keep it.');
      }).catch(function (err) { RT.ui.setFormError(err.message); });
    });

    document.getElementById('edit-finding').addEventListener('submit', function (event) {
      event.preventDefault();
      var form = event.target;
      var selected = form.querySelector('input[name="type"]:checked');
      var patch = {
        title: form.title.value.trim(),
        type: selected ? selected.value : finding.type,
        notes: form.notes.value.trim()
      };
      if (!patch.title) return RT.ui.setFormError('Enter a short title.');
      if (nextPhoto) patch.beforePhoto = nextPhoto;
      RT.store.updateFinding(id, patch).then(function () {
        RT.ui.toast('Saved. Write the tag again if the link changed.');
        render();
      }).catch(function (err) { RT.ui.setFormError(err.message); });
    });

    document.getElementById('delete-finding').addEventListener('click', function () {
      RT.ui.confirmBox('Delete finding', 'This removes the finding from this phone. A tag already on the roof still opens the old link.', 'Delete finding').then(function (ok) {
        if (!ok) return;
        return RT.store.deleteFinding(id).then(function () {
          location.hash = '#/jobs/' + encodeURIComponent(finding.jobId);
        });
      }).catch(function (err) { RT.ui.toast(err.message); });
    });
  }

  function iphonePanel() {
    var open = RT.nfc.canWrite() ? '' : ' open';
    var lead = RT.nfc.canWrite()
      ? 'Chrome on this phone can write the tag with the button. Hold the tag against the back of the phone until the page confirms it.'
      : 'This browser cannot write NFC tags. Copy the link, then write it with the free NFC Tools app.';
    return '<details class="panel"' + open + '><summary>Write the tag from an iPhone</summary><div class="pad">' +
      '<p>' + lead + '</p>' +
      '<p>On an iPhone, install the free NFC Tools app. Choose Write, add a URL record, paste the link, then hold the top of the phone on the tag.</p>' +
      '<p class="hint">An iPhone opens a tag link in the browser. Writing the tag is done in NFC Tools.</p>' +
    '</div></details>';
  }

  function renderMap(query) {
    var status = query.get('status') || 'all';
    if (status !== 'open' && status !== 'fixed') status = 'all';
    var jobId = query.get('job') || '';
    var findings = RT.store.getState().findings.filter(function (finding) {
      if (status === 'open' && finding.status === 'fixed') return false;
      if (status === 'fixed' && finding.status !== 'fixed') return false;
      if (jobId && finding.jobId !== jobId) return false;
      return true;
    });
    var jobs = RT.store.getState().jobs;
    var options = '<option value="">All jobs</option>' + jobs.map(function (job) {
      return '<option value="' + esc(job.id) + '"' + (job.id === jobId ? ' selected' : '') + '>' + esc(job.name) + '</option>';
    }).join('');
    function seg(value, label) {
      var q = new URLSearchParams();
      if (value !== 'all') q.set('status', value);
      if (jobId) q.set('job', jobId);
      var href = '#/map' + (q.toString() ? '?' + q.toString() : '');
      return '<a class="btn plain' + (status === value ? ' on' : '') + '" href="' + href + '">' + label + '</a>';
    }
    var missing = findings.some(function (finding) { return finding.lat == null || finding.lng == null; });
    app.innerHTML =
      '<div class="seg" role="group" aria-label="Filter status">' +
        seg('all', 'All') + seg('open', 'Open') + seg('fixed', 'Fixed') +
      '</div>' +
      '<label class="field"><span>Job</span><select id="job-filter">' + options + '</select></label>' +
      '<div id="map" class="map-frame" role="region" aria-label="Map of findings"></div>' +
      (missing ? '<p class="hint">Findings without GPS are in the list only.</p>' : '') +
      '<div class="list">' + (findings.map(findingRow).join('') || '<div class="card"><p>No findings for this filter.</p></div>') + '</div>';
    document.getElementById('job-filter').addEventListener('change', function (event) {
      var q = new URLSearchParams();
      if (status !== 'all') q.set('status', status);
      if (event.target.value) q.set('job', event.target.value);
      location.hash = '#/map' + (q.toString() ? '?' + q.toString() : '');
    });
    RT.mapView.mount(document.getElementById('map'), findings);
  }

  function renderData() {
    var state = RT.store.getState();
    var offline = navigator.serviceWorker && navigator.serviceWorker.controller
      ? 'This phone can open the app offline.'
      : 'Open the site once while online. After that, the pages are stored on this phone.';
    if (RT.swError) offline = 'Offline copy did not install: ' + RT.swError;
    app.innerHTML =
      '<h1>Data</h1>' +
      '<p class="hint">' + state.jobs.length + ' jobs · ' + state.findings.length + ' findings on this phone (' + esc(RT.store.storageLabel()) + ').</p>' +
      '<div class="card"><p>' + esc(offline) + '</p></div>' +
      '<div class="stack tight">' +
        '<button class="btn" type="button" id="export">Export backup</button>' +
        '<label class="btn plain file-btn">Import file<input id="import-file" type="file" accept="application/json,text/plain,.json,.txt"></label>' +
      '</div>' +
      '<div id="import-choice"></div>' +
      '<div class="card">' +
        '<h2>Paste a close-out</h2>' +
        '<p class="hint">Paste the text or JSON the crew shared. A close-out marks that finding fixed on this phone.</p>' +
        '<textarea id="paste" placeholder="Paste a close-out"></textarea>' +
        '<button class="btn" type="button" id="apply-paste">Apply paste</button>' +
      '</div>' +
      '<div class="card">' +
        '<h2>Public link</h2>' +
        '<p class="hint">Tag links currently start with</p>' +
        '<p class="id-line" style="word-break:break-all">' + esc(RT.ui.pageBase()) + '</p>' +
        '<label class="field"><span>Public site folder</span><input id="public-base" type="url" inputmode="url" placeholder="https://example.github.io/repo/roof-tags-test/" value="' + esc(RT.ui.prefsGet('publicBase', '')) + '"></label>' +
        '<button class="btn plain" type="button" id="save-base">Save public link</button>' +
      '</div>' +
      '<button class="btn danger" type="button" id="erase">Erase this phone</button>';

    document.getElementById('export').addEventListener('click', function () {
      var data = RT.store.exportData();
      var day = data.exportedAt.slice(0, 10);
      RT.ui.download('roof-tags-backup-' + day + '.json', JSON.stringify(data));
      RT.ui.toast('Backup downloaded.');
    });

    document.getElementById('import-file').addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      event.target.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        handleImportText(String(reader.result || ''));
      };
      reader.onerror = function () { RT.ui.toast('Could not read that file.'); };
      reader.readAsText(file);
    });

    document.getElementById('apply-paste').addEventListener('click', function () {
      handleImportText(document.getElementById('paste').value);
    });

    document.getElementById('save-base').addEventListener('click', function () {
      var value = document.getElementById('public-base').value.trim();
      if (!value) {
        RT.ui.prefsSet('publicBase', '');
        RT.ui.toast('Tag links use this site address.');
        render();
        return;
      }
      if (!/^https?:\/\//i.test(value)) {
        RT.ui.toast('Public link must start with http:// or https://');
        return;
      }
      RT.ui.prefsSet('publicBase', value);
      RT.ui.toast('Tag links will use that address.');
      render();
    });

    document.getElementById('erase').addEventListener('click', function () {
      RT.ui.confirmBox('Erase this phone', 'This deletes every job, finding, and photo stored here. Export a backup first if you still need them.', 'Erase everything').then(function (ok) {
        if (!ok) return;
        return RT.store.clearAll().then(function () {
          RT.ui.toast('Erased.');
          location.hash = '#/jobs';
        });
      }).catch(function (err) { RT.ui.toast(err.message); });
    });
  }

  function handleImportText(text) {
    var data;
    try { data = RT.store.parseAny(text); }
    catch (err) { RT.ui.toast(err.message); return; }
    if (data && Array.isArray(data.jobs) && Array.isArray(data.findings)) {
      var box = document.getElementById('import-choice');
      if (!box) {
        RT.ui.toast('Open Data to import a backup.');
        return;
      }
      box.innerHTML =
        '<div class="card"><p><strong>' + data.jobs.length + ' jobs · ' + data.findings.length + ' findings</strong> in this file.</p>' +
        '<div class="stack">' +
          '<button class="btn" type="button" id="import-merge">Add to this phone</button>' +
          '<button class="btn plain" type="button" id="import-replace">Replace this phone</button>' +
        '</div></div>';
      document.getElementById('import-merge').addEventListener('click', function () { runImport(data, 'merge'); });
      document.getElementById('import-replace').addEventListener('click', function () {
        RT.ui.confirmBox('Replace this phone', 'The file becomes the only copy on this phone.', 'Replace').then(function (ok) {
          if (ok) runImport(data, 'replace');
        });
      });
      return;
    }
    var label = data && data.title ? data.title : (data && data.id ? data.id : 'this finding');
    RT.ui.confirmBox('Apply close-out', 'Mark ' + label + ' fixed on this phone.', 'Mark fixed').then(function (ok) {
      if (!ok) return;
      return RT.store.importData(data).then(function () {
        RT.ui.toast('Finding marked fixed.');
        if (data && data.id) location.hash = '#/findings/' + encodeURIComponent(data.id);
        else render();
      });
    }).catch(function (err) { RT.ui.toast(err.message); });
  }

  function runImport(data, mode) {
    RT.store.importData(data, mode).then(function (result) {
      RT.ui.toast(mode === 'replace' ? 'Backup replaced this phone.' : 'Backup added.');
      render();
      return result;
    }).catch(function (err) { RT.ui.toast(err.message); });
  }

  function readGps() {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) {
        reject(new Error('This phone has no GPS reading available to the browser.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
      });
    });
  }

  function gpsError(err) {
    var code = err && err.code;
    if (code === 1) return 'Location permission is blocked. Allow location for this site and try again.';
    if (code === 2) return 'GPS has no fix. Step into the open, or type the latitude and longitude.';
    if (code === 3) return 'GPS timed out. Try again, or type the latitude and longitude.';
    return (err && err.message) || 'Could not read GPS.';
  }

  window.addEventListener('hashchange', function () { if (ready) render(); });
  RT.ui.watchNet();
  RT.ui.registerSw();
  RT.store.init().then(function () {
    ready = true;
    render();
  }).catch(function (err) {
    app.innerHTML = '<div class="card"><h1>Could not open saved findings</h1><p>' + esc(err.message) + '</p></div>';
  });
})();
