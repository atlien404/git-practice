(function (root) {
  'use strict';

  var RT = root.RoofTags = root.RoofTags || {};
  var toastTimer = 0;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3600);
  }

  function confirmBox(title, message, okLabel) {
    return new Promise(function (resolve) {
      var wrap = document.createElement('div');
      wrap.className = 'modal';
      wrap.innerHTML =
        '<div class="sheet" role="dialog" aria-modal="true">' +
          '<h2>' + esc(title) + '</h2>' +
          '<p>' + esc(message) + '</p>' +
          '<div class="stack">' +
            '<button type="button" class="btn danger" data-ok>' + esc(okLabel || 'Confirm') + '</button>' +
            '<button type="button" class="btn plain" data-cancel>Cancel</button>' +
          '</div>' +
        '</div>';
      function done(value) {
        wrap.remove();
        resolve(value);
      }
      wrap.querySelector('[data-ok]').addEventListener('click', function () { done(true); });
      wrap.querySelector('[data-cancel]').addEventListener('click', function () { done(false); });
      document.body.appendChild(wrap);
      wrap.querySelector('[data-cancel]').focus();
    });
  }

  function prefsGet(key, fallback) {
    try {
      var value = localStorage.getItem('roofTags.' + key);
      return value == null ? fallback : value;
    } catch (err) {
      return fallback;
    }
  }

  function prefsSet(key, value) {
    try {
      localStorage.setItem('roofTags.' + key, value);
      return true;
    } catch (err) {
      return false;
    }
  }

  function hasPublicBase() {
    return /^https?:\/\//i.test(prefsGet('publicBase', '').trim());
  }

  function pageBase() {
    var override = prefsGet('publicBase', '').trim();
    if (override) {
      override = override.replace(/[#?].*$/, '');
      override = override.replace(/index\.html$/i, '').replace(/f\.html$/i, '');
      if (/^https?:\/\//i.test(override)) {
        if (override.slice(-1) !== '/') override += '/';
        return override;
      }
    }
    return new URL('./', root.location.href).href;
  }

  function isLocalPreview() {
    var host = root.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  }

  function localBanner() {
    if (!isLocalPreview() || hasPublicBase()) return '';
    return '<p class="banner">This address only works on this computer. Open the public site, or save the public link under Data, before a tag is written for the crew.</p>';
  }

  function tagPlan(fields) {
    return RT.codec.chooseTag(pageBase() + 'f.html', fields);
  }

  function fitMessage(plan) {
    var bytes = plan.bytes;
    var fit = RT.codec.tagFit(bytes);
    if (fit === 'ntag215') {
      return { cls: 'ok', text: 'Tag link is ' + bytes + ' bytes. An NTAG215 holds ' + RT.codec.NTAG215_BYTES + '. This fits.' };
    }
    if (fit === 'tight') {
      return { cls: 'warn', text: 'Tag link is ' + bytes + ' bytes. It fills an NTAG215 (' + RT.codec.NTAG215_BYTES + ' bytes). Shorten the title if the write fails.' };
    }
    if (fit === 'ntag216') {
      return { cls: 'warn', text: 'Tag link is ' + bytes + ' bytes. That fits an NTAG216 (' + RT.codec.NTAG216_BYTES + ') and is over an NTAG215 (' + RT.codec.NTAG215_BYTES + '). Shorten the title or job name for an NTAG215.' };
    }
    return { cls: 'bad', text: 'Tag link is ' + bytes + ' bytes. That is past an NTAG215 and an NTAG216. Shorten the title or job name.' };
  }

  function mapsUrl(lat, lng) {
    var q = Number(lat).toFixed(5) + ',' + Number(lng).toFixed(5);
    var ua = navigator.userAgent || '';
    var iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (iOS) return 'https://maps.apple.com/?daddr=' + q;
    return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(q);
  }

  function safePhoto(url) {
    if (typeof url !== 'string') return '';
    if (url.indexOf('data:image/jpeg;') === 0 || url.indexOf('data:image/png;') === 0 || url.indexOf('data:image/webp;') === 0) return url;
    return '';
  }

  function loadBitmap(file) {
    if (typeof createImageBitmap === 'function') {
      try {
        return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () {
          return loadViaImage(file);
        });
      } catch (err) {
        return loadViaImage(file);
      }
    }
    return loadViaImage(file);
  }

  function loadViaImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read that photo. Use a JPEG or PNG.'));
      };
      img.src = url;
    });
  }

  function compressImage(file) {
    return loadBitmap(file).then(function (bitmap) {
      try {
        var maxEdge = 1280;
        var scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
        var w = Math.max(1, Math.round(bitmap.width * scale));
        var h = Math.max(1, Math.round(bitmap.height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d', { alpha: false });
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(bitmap, 0, 0, w, h);
        var url = canvas.toDataURL('image/jpeg', 0.72);
        if (!url || url.length < 32) throw new Error('Could not compress that photo.');
        return url;
      } finally {
        if (bitmap.close) bitmap.close();
      }
    });
  }

  function download(filename, text, type) {
    var blob = new Blob([text], { type: type || 'application/json' });
    var link = document.createElement('a');
    var url = URL.createObjectURL(blob);
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
        return copyWithSelection(text);
      });
    }
    return Promise.resolve(copyWithSelection(text));
  }

  function copyWithSelection(text) {
    var input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.top = '0';
    input.style.left = '0';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.focus();
    input.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    input.remove();
    return ok;
  }

  function shareOut(options) {
    if (!navigator.share) return Promise.resolve(false);
    var data = { title: options.title, text: options.text };
    if (options.json && options.filename) {
      var file = new File([options.json], options.filename, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
    }
    return navigator.share(data).then(function () { return true; });
  }

  function rawHash() {
    var href = root.location.href;
    var i = href.indexOf('#');
    return i < 0 ? '' : href.slice(i + 1);
  }

  function watchNet() {
    var el = document.getElementById('net');
    if (!el) return;
    function draw() { el.hidden = navigator.onLine; }
    root.addEventListener('online', draw);
    root.addEventListener('offline', draw);
    draw();
  }

  function registerSw() {
    if (!('serviceWorker' in navigator)) return;
    root.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        RT.swRegistration = reg;
      }).catch(function (err) {
        RT.swError = (err && err.message) ? err.message : String(err);
      });
    });
  }

  function setFormError(message) {
    var el = document.getElementById('form-error');
    if (!el) {
      if (message) toast(message);
      return;
    }
    if (!message) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.hidden = false;
    el.textContent = message;
    el.scrollIntoView({ block: 'nearest' });
  }

  RT.ui = {
    esc: esc,
    toast: toast,
    confirmBox: confirmBox,
    prefsGet: prefsGet,
    prefsSet: prefsSet,
    hasPublicBase: hasPublicBase,
    pageBase: pageBase,
    isLocalPreview: isLocalPreview,
    localBanner: localBanner,
    tagPlan: tagPlan,
    fitMessage: fitMessage,
    mapsUrl: mapsUrl,
    safePhoto: safePhoto,
    compressImage: compressImage,
    download: download,
    copyText: copyText,
    shareOut: shareOut,
    rawHash: rawHash,
    watchNet: watchNet,
    registerSw: registerSw,
    setFormError: setFormError
  };
})(window);
