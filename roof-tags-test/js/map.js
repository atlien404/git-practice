(function (root) {
  'use strict';

  var RT = root.RoofTags = root.RoofTags || {};
  var map = null;
  var layer = null;

  function pinIcon(status) {
    var kind = status === 'fixed' ? 'fixed' : 'open';
    return root.L.divIcon({
      className: 'rt-pin-wrap',
      html: '<span class="rt-pin ' + kind + '"></span>',
      iconSize: [36, 36],
      iconAnchor: [18, 34],
      popupAnchor: [0, -30]
    });
  }

  function popupNode(finding) {
    var wrap = document.createElement('div');
    var title = document.createElement('strong');
    title.textContent = finding.title || 'Finding';
    var meta = document.createElement('div');
    meta.textContent = RT.codec.typeLabel(finding.type) + ' · ' + (finding.status === 'fixed' ? 'Fixed' : 'Open');
    var link = document.createElement('a');
    link.href = '#/findings/' + encodeURIComponent(finding.id);
    link.textContent = 'Open';
    wrap.appendChild(title);
    wrap.appendChild(meta);
    wrap.appendChild(link);
    return wrap;
  }

  function hasCoord(finding) {
    return finding.lat != null && finding.lng != null && isFinite(Number(finding.lat)) && isFinite(Number(finding.lng));
  }

  RT.mapView = {
    mount: function (el, findings) {
      RT.mapView.destroy();
      if (!root.L) {
        el.innerHTML = '<p class="hint">Map library did not load. The list below still works.</p>';
        return;
      }
      map = root.L.map(el, { zoomControl: true, attributionControl: true });
      root.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);
      layer = root.L.layerGroup().addTo(map);
      RT.mapView.setFindings(findings || []);
      setTimeout(function () { if (map) map.invalidateSize(); }, 60);
    },

    setFindings: function (findings) {
      if (!map || !layer) return;
      layer.clearLayers();
      var bounds = [];
      (findings || []).forEach(function (finding) {
        if (!hasCoord(finding)) return;
        var marker = root.L.marker([Number(finding.lat), Number(finding.lng)], {
          icon: pinIcon(finding.status),
          keyboard: true,
          title: finding.title || 'Finding'
        });
        marker.bindPopup(popupNode(finding));
        marker.addTo(layer);
        bounds.push([Number(finding.lat), Number(finding.lng)]);
      });
      if (bounds.length === 1) map.setView(bounds[0], 18);
      else if (bounds.length > 1) map.fitBounds(bounds, { padding: [28, 28], maxZoom: 18 });
      else map.setView([39.8, -98.5], 4);
    },

    destroy: function () {
      if (map) {
        map.remove();
        map = null;
        layer = null;
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
