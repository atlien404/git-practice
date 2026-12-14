(function () {
  'use strict';

  var RT = window.RoofTags;
  var esc = RT.ui.esc;

  function boot() {
    RT.ui.registerSw();
    var params = new URLSearchParams(location.search);
    var jobId = params.get('job') || '';
    var findingId = params.get('finding') || '';
    var back = document.getElementById('back');
    if (jobId) back.href = 'index.html#/jobs/' + encodeURIComponent(jobId);
    RT.store.init().then(function () {
      var findings = RT.store.getState().findings.filter(function (finding) {
        if (findingId) return finding.id === findingId;
        if (jobId) return finding.jobId === jobId;
        return true;
      });
      var sheet = document.getElementById('sheet');
      if (!findings.length) {
        sheet.innerHTML = '<div class="card"><p>No findings to print. Add one on the job first.</p></div>';
        return;
      }
      sheet.innerHTML = findings.map(function (finding) {
        return '<article class="sticker">' +
          '<div class="qr-box" id="qr-' + esc(finding.id) + '"></div>' +
          '<p class="sticker-id">' + esc(finding.id) + '</p>' +
          '<p class="sticker-title">' + esc(finding.title) + '</p>' +
          '<p class="sticker-meta">' + esc(RT.codec.typeLabel(finding.type)) + ' · ' + esc(finding.jobName || 'Job') + '</p>' +
          '<p class="hint">Scan to open this finding</p>' +
        '</article>';
      }).join('');
      findings.forEach(function (finding) {
        var plan = RT.ui.tagPlan(finding);
        var box = document.getElementById('qr-' + finding.id);
        try {
          box.innerHTML = RT.qr.svg(plan.url, 'QR code for ' + finding.title);
        } catch (err) {
          box.textContent = 'QR could not be drawn.';
        }
      });
    }).catch(function (err) {
      document.getElementById('sheet').innerHTML = '<div class="card"><p>' + esc(err.message) + '</p></div>';
    });
    document.getElementById('print').addEventListener('click', function () { window.print(); });
  }

  boot();
})();
