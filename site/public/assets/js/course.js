// SocialCareKit courses: progress, knowledge checks and the final assessment.
// Progress is kept on this device only (localStorage). The final assessment is marked
// by the Worker (/api/certificate), which returns a signed certificate on a pass.
(function () {
  'use strict';

  var KEY = 'sck_courses_v1';
  var CERTS = 'sck_certs_v1';

  function read(k, fallback) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : fallback; } catch (e) { return fallback; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  function today() { return new Date().toISOString().slice(0, 10); }

  function progress(course) { var all = read(KEY, {}); return all[course] || { m: {} }; }
  function markDone(course, mod) {
    var all = read(KEY, {});
    var p = all[course] || { m: {} };
    if (!p.m) p.m = {};
    if (!p.m[mod]) p.m[mod] = today();
    all[course] = p;
    write(KEY, all);
  }
  function doneCount(course, total) {
    var m = progress(course).m || {};
    var n = 0;
    for (var i = 1; i <= total; i++) if (m['module-' + i]) n++;
    return n;
  }
  function hasCert(course) {
    var list = read(CERTS, []);
    if (!Array.isArray(list)) return null;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      try { if (c && c.token && JSON.parse(b64(c.token.split('.')[0])).c === course) return c; } catch (e) { /* skip */ }
    }
    return null;
  }
  function b64(s) {
    var bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    if (window.TextDecoder) return new TextDecoder().decode(Uint8Array.from(bin, function (ch) { return ch.charCodeAt(0); }));
    return bin;
  }

  // ---- Progress on the course list and course overview ----
  function showProgress() {
    document.querySelectorAll('[data-course-progress]').forEach(function (el) {
      var course = el.getAttribute('data-course-progress');
      var total = +el.getAttribute('data-modules');
      var n = doneCount(course, total);
      var cert = hasCert(course);
      if (cert) {
        el.innerHTML = '';
        el.appendChild(document.createTextNode('✓ Passed. '));
        var a = document.createElement('a');
        a.href = '/certificate/#' + cert.token;
        a.textContent = 'View your certificate';
        el.appendChild(a);
        el.hidden = false;
      } else if (n) {
        el.textContent = n + ' of ' + total + ' modules done on this device.';
        el.hidden = false;
      }
    });
    var root = document.querySelector('[data-course][data-modules]');
    if (!root) return;
    var course = root.getAttribute('data-course');
    var total = +root.getAttribute('data-modules');
    var m = progress(course).m || {};
    document.querySelectorAll('.course-modules [data-module]').forEach(function (li) {
      var tick = li.querySelector('.course-done');
      if (tick) tick.hidden = !m[li.getAttribute('data-module')];
    });
    var next = document.querySelector('[data-course-next]');
    if (next) {
      var first = null;
      for (var i = 1; i <= total; i++) if (!m['module-' + i]) { first = i; break; }
      var base = /\/$/.test(location.pathname) ? location.pathname : location.pathname + '/';
      if (first === null) { next.href = base + 'assessment/'; next.textContent = hasCert(course) ? 'Take the assessment again' : 'Take the final assessment'; }
      else if (first > 1 || doneCount(course, total)) { next.href = base + 'module-' + first + '/'; next.textContent = 'Continue: module ' + first; }
    }
  }

  // ---- Module knowledge check ----
  function initCheck(box) {
    var root = box.closest('[data-course]');
    var course = root.getAttribute('data-course');
    var mod = root.getAttribute('data-module');
    var form = box.querySelector('.quiz-form');
    var result = box.querySelector('.quiz-result');
    var qs = Array.prototype.slice.call(box.querySelectorAll('.quiz-q'));
    var nextLink = document.querySelector('[data-next]');

    if ((progress(course).m || {})[mod]) {
      result.hidden = false;
      result.className = 'quiz-result notice notice-success';
      result.innerHTML = '<p>You have already completed this module on this device.</p>';
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var unanswered = qs.filter(function (q) { return !q.querySelector('input:checked'); });
      if (unanswered.length) {
        result.hidden = false;
        result.className = 'quiz-result notice notice-warn';
        result.textContent = 'Please answer every question first.';
        unanswered[0].querySelector('input').focus();
        return;
      }
      var right = 0;
      qs.forEach(function (q) {
        var answer = q.getAttribute('data-answer');
        var picked = q.querySelector('input:checked');
        var opts = q.querySelectorAll('.quiz-opt');
        opts.forEach(function (o) { o.classList.remove('opt-right', 'opt-wrong'); });
        var ok = picked.value === answer;
        if (ok) { right++; opts[+answer].classList.add('opt-right'); }
        else picked.closest('.quiz-opt').classList.add('opt-wrong');
        var fb = q.querySelector('.quiz-feedback');
        fb.textContent = ok ? 'Correct.' : 'Not quite. Have another look at the module and try again.';
        fb.hidden = false;
        var why = q.querySelector('.quiz-why');
        if (why) why.hidden = !ok;
      });
      result.hidden = false;
      if (right === qs.length) {
        markDone(course, mod);
        result.className = 'quiz-result notice notice-success';
        result.innerHTML = '';
        var p = document.createElement('p');
        p.innerHTML = '<strong>Module complete.</strong> ';
        if (nextLink) { var a = document.createElement('a'); a.href = nextLink.getAttribute('href'); a.textContent = nextLink.textContent; p.appendChild(a); }
        result.appendChild(p);
      } else {
        result.className = 'quiz-result notice notice-warn';
        result.textContent = right + ' of ' + qs.length + ' correct. Change your answers and check again.';
      }
      result.focus();
    });
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-course-complete]');
    if (!b) return;
    var root = b.closest('[data-course]');
    markDone(root.getAttribute('data-course'), root.getAttribute('data-module'));
    b.textContent = '✓ Module complete';
    b.disabled = true;
  });

  // ---- Final assessment ----
  function initAssessment(form) {
    var root = form.closest('[data-course]');
    var course = root.getAttribute('data-course');
    var total = +root.getAttribute('data-modules');
    var result = form.querySelector('.quiz-result');
    var qs = Array.prototype.slice.call(form.querySelectorAll('.quiz-q'));
    var button = form.querySelector('button[type="submit"]');

    // Nudge (not a rule) to finish the modules first.
    var m = progress(course).m || {};
    var todo = [];
    var tpl = root.querySelector('template[data-module-links]');
    if (tpl) Array.prototype.forEach.call(tpl.content.querySelectorAll('a'), function (a) { if (!m[a.getAttribute('data-module')]) todo.push(a); });
    if (todo.length) {
      var box = root.querySelector('[data-course-unfinished]');
      var span = root.querySelector('[data-course-todo]');
      todo.forEach(function (a, i) { if (i) span.appendChild(document.createTextNode(', ')); span.appendChild(a.cloneNode(true)); });
      box.hidden = false;
    }
    try { var saved = localStorage.getItem('sck_cert_name'); if (saved) form.querySelector('[name="name"]').value = saved; } catch (e) { /* ignore */ }

    function say(kind, nodes) {
      result.hidden = false;
      result.className = 'quiz-result tool-result ' + kind;
      result.innerHTML = '';
      nodes.forEach(function (n) { result.appendChild(typeof n === 'string' ? para(n) : n); });
      result.focus();
    }
    function para(t) { var p = document.createElement('p'); p.textContent = t; return p; }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var unanswered = qs.filter(function (q) { return !q.querySelector('input:checked'); });
      if (unanswered.length) {
        say('warn', ['Please answer every question. ' + unanswered.length + ' still to go.']);
        unanswered[0].querySelector('input').focus();
        return;
      }
      var name = form.querySelector('[name="name"]').value.replace(/\s+/g, ' ').trim();
      if (name.length < 2) {
        say('warn', ['Please enter your name for the certificate.']);
        form.querySelector('[name="name"]').focus();
        return;
      }
      var answers = qs.map(function (q) { return +q.querySelector('input:checked').value; });
      button.disabled = true;
      button.textContent = 'Marking…';
      fetch('/api/certificate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course: course, name: name, answers: answers })
      }).then(function (r) { return r.json().catch(function () { return { error: 'unavailable' }; }); })
        .then(function (res) {
          button.disabled = false;
          button.textContent = 'Submit my answers';
          if (res.passed && res.token) {
            try { localStorage.setItem('sck_cert_name', name); } catch (e) { /* ignore */ }
            say('pass', ['You passed with ' + res.score + '%. Well done! Opening your certificate…']);
            setTimeout(function () { location.href = '/certificate/#' + res.token; }, 900);
          } else if (res.passed === false) {
            say('fail', ['You scored ' + res.score + '% (' + res.correct + ' out of ' + res.total + '). The pass mark is ' + res.pass_mark + '%.',
              'Have another look at the modules, then try again. You can retake the assessment as many times as you need.']);
          } else if (res.error === 'name') {
            say('warn', ['Please check your name: use letters, spaces, hyphens and apostrophes only (2 to 70 characters).']);
          } else if (res.error === 'not-configured') {
            say('warn', ["Certificates aren't switched on yet. Please try again later."]);
          } else if (res.error === 'course-changed') {
            say('warn', ['This course has just been updated. Please reload the page and answer the questions again.']);
          } else {
            say('warn', ["We couldn't mark your answers just now. Check your connection and try again; your answers are still here."]);
          }
        }, function () {
          button.disabled = false;
          button.textContent = 'Submit my answers';
          say('warn', ["We couldn't reach the server to mark your answers. Check your connection and try again; your answers are still here."]);
        });
    });
  }

  function start() {
    showProgress();
    document.querySelectorAll('[data-course-check]').forEach(initCheck);
    document.querySelectorAll('[data-course-assessment]').forEach(initAssessment);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
