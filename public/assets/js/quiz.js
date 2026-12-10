// Guide quizzes: marked in the browser, nothing is stored or sent.
(function () {
  'use strict';
  function init(box) {
    var form = box.querySelector('.quiz-form');
    var result = box.querySelector('.quiz-result');
    var qs = Array.prototype.slice.call(box.querySelectorAll('.quiz-q'));

    function clear() {
      qs.forEach(function (q) {
        q.classList.remove('is-right', 'is-wrong');
        q.querySelectorAll('.quiz-opt').forEach(function (l) { l.classList.remove('opt-right', 'opt-wrong'); });
        q.querySelector('.quiz-feedback').hidden = true;
        var why = q.querySelector('.quiz-why');
        if (why) why.hidden = true;
        q.querySelectorAll('input').forEach(function (i) { i.disabled = false; });
      });
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var unanswered = qs.filter(function (q) { return !q.querySelector('input:checked'); });
      if (unanswered.length) {
        result.hidden = false;
        result.className = 'quiz-result notice notice-warn';
        result.innerHTML = '<p>Please answer every question first. ' + unanswered.length + ' still to go.</p>';
        unanswered[0].querySelector('input').focus();
        return;
      }
      clear();
      var score = 0;
      qs.forEach(function (q) {
        var answer = q.getAttribute('data-answer');
        var picked = q.querySelector('input:checked');
        var ok = picked.value === answer;
        if (ok) score++;
        q.classList.add(ok ? 'is-right' : 'is-wrong');
        var opts = q.querySelectorAll('.quiz-opt');
        opts[+answer].classList.add('opt-right');
        if (!ok) picked.closest('.quiz-opt').classList.add('opt-wrong');
        var fb = q.querySelector('.quiz-feedback');
        fb.textContent = ok ? 'Correct.' : 'Not quite. The right answer is: ' + opts[+answer].textContent.trim();
        fb.hidden = false;
        var why = q.querySelector('.quiz-why');
        if (why) why.hidden = false;
        q.querySelectorAll('input').forEach(function (i) { i.disabled = true; });
      });
      var total = qs.length;
      var msg = score === total ? 'Full marks. Well done.'
        : score >= Math.ceil(total * 0.6) ? 'Good. Read the explanations for the ones you missed.'
        : 'Worth another read of the guide, then try again.';
      var d = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      result.className = 'quiz-result tool-result ' + (score === total ? 'pass' : score >= Math.ceil(total * 0.6) ? 'warn' : 'fail');
      result.innerHTML = '<p class="result-figure">' + score + ' out of ' + total + '</p><p>' + msg + '</p>'
        + '<div class="print-only quiz-sign"><p>Quiz taken on ' + d + '</p><p>Name: ______________________________ &nbsp; Supervisor: ______________________________</p></div>'
        + '<div class="tool-actions no-print"><button type="button" class="btn btn-outline" data-quiz-print>Print my result for supervision</button>'
        + '<button type="button" class="btn btn-ghost" data-quiz-again>Try again</button></div>';
      result.hidden = false;
      result.focus();
    });

    result.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-quiz-again]')) {
        clear();
        form.reset();
        result.hidden = true;
        qs[0].querySelector('input').focus();
      } else if (ev.target.closest('[data-quiz-print]')) {
        document.body.classList.add('quiz-printing');
        window.print();
      }
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('quiz-printing'); });
  }
  function start() { document.querySelectorAll('[data-quiz]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
