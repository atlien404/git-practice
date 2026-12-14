(function (root) {
  'use strict';

  var RT = root.RoofTags = root.RoofTags || {};

  function canWrite() {
    return typeof root.NDEFReader === 'function';
  }

  function writeUrl(url) {
    if (!canWrite()) {
      return Promise.reject(new Error('This phone cannot write NFC tags from the browser. Copy the link and write it with the NFC Tools app.'));
    }
    var reader = new root.NDEFReader();
    return reader.write({
      records: [{ recordType: 'url', data: url }]
    });
  }

  function explainError(err) {
    var name = err && err.name;
    if (name === 'NotAllowedError') return 'NFC permission was blocked. Allow NFC for this site in Chrome, then try again.';
    if (name === 'NotSupportedError') return 'Web NFC is not available in this browser. Chrome on Android can write tags.';
    if (name === 'SecurityError') return 'NFC writes need a secure page. Open the https site in Chrome.';
    if (name === 'NotReadableError') return 'The tag did not answer. Hold it flat against the back of the phone and try again.';
    if (name === 'NetworkError') return 'The phone lost the tag. Hold it steady and try again.';
    if (name === 'AbortError') return 'The write was cancelled.';
    if (name === 'InvalidStateError') return 'NFC is busy. Wait a second and try again.';
    return (err && err.message) || 'Could not write the tag.';
  }

  RT.nfc = {
    canWrite: canWrite,
    writeUrl: writeUrl,
    explainError: explainError
  };
})(typeof window !== 'undefined' ? window : globalThis);
