// Share and feedback buttons at the foot of every tool (ToolFooter.astro). Nothing is sent anywhere:
// sharing uses the device's own share sheet or the clipboard, and "Yes" only says thank you.
(function () {
  'use strict';
  var box = document.querySelector('[data-share]');
  if (box) {
    var url = box.getAttribute('data-share-url');
    var title = box.getAttribute('data-share-title');
    var status = box.querySelector('[data-share-status]');
    var nativeBtn = box.querySelector('[data-share-native]');
    if (navigator.share) {
      nativeBtn.hidden = false;
      nativeBtn.addEventListener('click', function () {
        navigator.share({ title: title, url: url }).catch(function () { /* cancelled */ });
      });
    }
    box.querySelector('[data-share-copy]').addEventListener('click', function () {
      var done = function () { status.textContent = 'Link copied.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () { status.textContent = 'Copy the link shown below.'; });
      } else {
        status.textContent = 'Copy the link shown below.';
      }
    });
  }
  var fb = document.querySelector('[data-feedback]');
  if (fb) {
    fb.querySelector('[data-feedback-yes]').addEventListener('click', function () {
      fb.querySelector('[data-feedback-status]').textContent = 'Thanks. Tell a colleague who might find it useful.';
    });
  }
})();
