(function () {
  'use strict';

  var RT = window.RoofTags;
  var esc = RT.ui.esc;
  var app = document.getElementById('app');

  function boot() {
    RT.ui.watchNet();
    RT.ui.registerSw();
    var decoded = RT.codec.decodeHash(RT.ui.rawHash());
    RT.store.init().then(function () {
      if (!decoded) {
        app.innerHTML =
          '<h1>Finding link needed</h1>' +
          '<p>Open a tag, a QR sticker, or a close-out link to see the repair spot.</p>' +
          '<a class="btn" href="index.html#/jobs">Jobs on this phone</a>';
        return;
      }
      if (decoded.kind === 'closeout') {
        renderCloseout(decoded);
        return;
      }
      return RT.store.ensureFromTag(decoded).then(function (finding) {
        renderFinding(finding);
      });
    }).catch(function (err) {
      app.innerHTML = '<div class="card"><h1>Could not open this finding</h1><p>' + esc(err.message) + '</p></div>';
    });
  }

  function renderCloseout(closeout) {
    document.title = 'Close-out';
    app.innerHTML =
      '<span class="badge fixed">Close-out</span>' +
      '<h1>' + esc(closeout.title || closeout.id) + '</h1>' +
      '<p class="hint">' + esc(RT.codec.typeLabel(closeout.type)) + ' · ' + esc(closeout.jobName || 'Job') + '</p>' +
      '<p><strong>' + esc(closeout.crew || 'Crew') + '</strong> · ' + esc(RT.codec.formatWhen(closeout.fixedAt)) + '</p>' +
      (closeout.note ? '<p class="notes">' + esc(closeout.note) + '</p>' : '') +
      '<p class="hint">This link marks the finding fixed. The after photo travels in the JSON file, not in the link.</p>' +
      '<div class="stack">' +
        '<button class="btn good" type="button" id="apply">Apply on this phone</button>' +
        '<a class="btn plain" href="index.html#/map">Map</a>' +
      '</div>';
    document.getElementById('apply').addEventListener('click', function () {
      var button = document.getElementById('apply');
      button.disabled = true;
      RT.store.applyCloseout(closeout).then(function () {
        RT.ui.toast('Finding marked fixed on this phone.');
        location.href = 'index.html#/findings/' + encodeURIComponent(closeout.id);
      }).catch(function (err) {
        button.disabled = false;
        RT.ui.toast(err.message);
      });
    });
  }

  function renderFinding(finding) {
    document.title = finding.title || 'Finding';
    var status = finding.status === 'fixed' ? 'fixed' : 'open';
    var coords = finding.lat != null && finding.lng != null && isFinite(Number(finding.lat)) && isFinite(Number(finding.lng));
    var photo = RT.ui.safePhoto(finding.beforePhoto);
    var after = RT.ui.safePhoto(finding.afterPhoto);
    var accuracy = finding.accuracyM != null ? ' · ' + RT.codec.formatAccuracy(finding.accuracyM) : '';
    app.innerHTML =
      '<span class="badge ' + status + '">' + (status === 'fixed' ? 'Fixed' : 'Open') + '</span>' +
      '<h1>' + esc(finding.title) + '</h1>' +
      '<p class="hint">' + esc(RT.codec.typeLabel(finding.type)) + ' · ' + esc(finding.jobName || 'Job') + '</p>' +
      '<p class="id-line">Tag ' + esc(finding.id) + '</p>' +
      '<div class="card">' +
        '<h2>Notes</h2>' +
        (finding.notes
          ? '<p class="notes">' + esc(finding.notes) + '</p>'
          : '<p class="hint">No notes on this tag. Notes that did not fit stay on the phone that created the finding.</p>') +
      '</div>' +
      '<div class="card">' +
        '<h2>Location</h2>' +
        '<p class="id-line">' + (coords ? esc(Number(finding.lat).toFixed(5) + ', ' + Number(finding.lng).toFixed(5)) : 'No GPS on this finding.') + '</p>' +
        '<p class="hint">Phone GPS on a roof is about 10 to 30 ft.' + esc(accuracy) + '</p>' +
        (coords ? '<a class="btn" href="' + esc(RT.ui.mapsUrl(finding.lat, finding.lng)) + '" target="_blank" rel="noopener">Navigate</a>' : '') +
      '</div>' +
      '<div id="fix-panel"></div>' +
      (photo
        ? '<div class="card"><h2>Before photo</h2><img class="photo" alt="Before photo" src="' + photo + '"><p class="hint">This photo is on this phone. It was not stored on the tag.</p></div>'
        : '<p class="hint">The before photo stays on the phone that created the finding. Photos are not written to the tag.</p>');
    renderFixPanel(finding, false);
  }

  function renderFixPanel(finding, editing) {
    var panel = document.getElementById('fix-panel');
    if (!panel) return;
    if (finding.status === 'fixed' && !editing) {
      var after = RT.ui.safePhoto(finding.afterPhoto);
      panel.innerHTML =
        '<div class="card">' +
          '<h2>Fixed</h2>' +
          '<p><strong>' + esc(finding.fixedBy || 'Crew') + '</strong> · ' + esc(RT.codec.formatWhen(finding.fixedAt)) + '</p>' +
          (after ? '<img class="photo" alt="After photo" src="' + after + '">' : '<p class="hint">No after photo stored on this phone.</p>') +
          '<p class="hint">Share the close-out so the inspector can mark this pin green.</p>' +
          '<div class="stack">' +
            '<button class="btn good" type="button" id="share">Share close-out</button>' +
            '<button class="btn plain" type="button" id="copy-closeout">Copy close-out link</button>' +
            '<button class="btn plain" type="button" id="download-closeout">Download JSON</button>' +
            '<button class="btn plain" type="button" id="update-fix">Update fix</button>' +
          '</div>' +
        '</div>';
      document.getElementById('share').addEventListener('click', function () { shareCloseout(finding); });
      document.getElementById('copy-closeout').addEventListener('click', function () { copyCloseout(finding); });
      document.getElementById('download-closeout').addEventListener('click', function () { downloadCloseout(finding); });
      document.getElementById('update-fix').addEventListener('click', function () { renderFixPanel(finding, true); });
      return;
    }
    var crew = RT.ui.prefsGet('crewName', '');
    panel.innerHTML =
      '<div class="card">' +
        '<h2>' + (finding.status === 'fixed' ? 'Update fix' : 'Mark fixed') + '</h2>' +
        '<p class="banner bad" id="form-error" hidden></p>' +
        '<label class="field"><span>Crew name</span><input id="crew-name" maxlength="40" autocomplete="name" value="' + esc(crew) + '"></label>' +
        '<label class="btn file-btn">Take after photo<input id="after-photo" type="file" accept="image/*" capture="environment"></label>' +
        '<img id="after-preview" class="photo" alt="" hidden>' +
        '<p class="hint">The time is saved when you mark it fixed.</p>' +
        '<button class="btn good" type="button" id="mark-fixed">Mark fixed</button>' +
      '</div>';
    var afterPhoto = '';
    document.getElementById('after-photo').addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      RT.ui.compressImage(file).then(function (url) {
        afterPhoto = url;
        var img = document.getElementById('after-preview');
        img.src = url;
        img.alt = 'After photo';
        img.hidden = false;
      }).catch(function (err) { RT.ui.setFormError(err.message); });
    });
    document.getElementById('mark-fixed').addEventListener('click', function () {
      var name = document.getElementById('crew-name').value.trim();
      if (!name) return RT.ui.setFormError('Enter the crew name.');
      if (!afterPhoto && !RT.ui.safePhoto(finding.afterPhoto)) return RT.ui.setFormError('Take an after photo before marking this fixed.');
      var button = document.getElementById('mark-fixed');
      button.disabled = true;
      var when = new Date().toISOString();
      RT.ui.prefsSet('crewName', name);
      RT.store.updateFinding(finding.id, {
        status: 'fixed',
        fixedBy: name,
        fixedAt: when,
        afterPhoto: afterPhoto || finding.afterPhoto
      }).then(function (saved) {
        RT.ui.toast('Saved on this phone. Share the close-out with the inspector.');
        renderFinding(saved);
      }).catch(function (err) {
        button.disabled = false;
        RT.ui.setFormError(err.message);
      });
    });
  }

  function closeoutLink(finding) {
    var closeout = RT.codec.closeoutFromFinding(finding);
    return RT.ui.pageBase() + 'f.html#' + RT.codec.hashForCloseout(closeout);
  }

  function shareCloseout(finding) {
    var closeout = RT.codec.closeoutFromFinding(finding);
    var link = closeoutLink(finding);
    var text = RT.codec.closeoutText(closeout) + '\nlink: ' + link;
    var json = JSON.stringify(closeout);
    RT.ui.shareOut({
      title: 'Roof tag close-out',
      text: text,
      filename: 'closeout-' + finding.id + '.json',
      json: json
    }).then(function (shared) {
      if (!shared) RT.ui.toast('Use Copy close-out link or Download JSON.');
    }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      RT.ui.toast('Sharing failed. Use Copy close-out link or Download JSON.');
    });
  }

  function copyCloseout(finding) {
    var text = RT.codec.closeoutText(RT.codec.closeoutFromFinding(finding)) + '\nlink: ' + closeoutLink(finding);
    RT.ui.copyText(text).then(function (ok) {
      RT.ui.toast(ok ? 'Close-out copied.' : 'Sharing is unavailable. Download the JSON instead.');
    });
  }

  function downloadCloseout(finding) {
    var closeout = RT.codec.closeoutFromFinding(finding);
    RT.ui.download('closeout-' + finding.id + '.json', JSON.stringify(closeout));
    RT.ui.toast('JSON downloaded. It includes the after photo.');
  }

  boot();
})();
