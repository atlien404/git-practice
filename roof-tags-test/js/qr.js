(function (root) {
  'use strict';

  var RT = root.RoofTags = root.RoofTags || {};

  function svg(text, label) {
    if (!root.qrcode) throw new Error('QR library did not load.');
    if (root.qrcode.stringToBytesFuncs && root.qrcode.stringToBytesFuncs['UTF-8']) {
      root.qrcode.stringToBytes = root.qrcode.stringToBytesFuncs['UTF-8'];
    }
    var qr = root.qrcode(0, 'Q');
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({
      cellSize: 4,
      margin: 4,
      scalable: true,
      alt: { text: label || 'QR code' }
    });
  }

  RT.qr = { svg: svg };
})(typeof window !== 'undefined' ? window : globalThis);
