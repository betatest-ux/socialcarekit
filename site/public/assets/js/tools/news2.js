// NEWS2 calculator (Royal College of Physicians, 2017). Nothing is stored or sent.
(function () {
  'use strict';
  var C = window.SCKChart;
  var form = document.getElementById('nw-form');
  if (!C || !form) return;
  var $ = function (id) { return document.getElementById(id); };
  var out = $('nw-result');
  var last = null;
  $('nw-time').value = C.nowTime();

  function rr(v) { return v <= 8 ? 3 : v <= 11 ? 1 : v <= 20 ? 0 : v <= 24 ? 2 : 3; }
  function spo2(v, scale, oxygen) {
    if (scale === '2') {
      if (v <= 83) return 3; if (v <= 85) return 2; if (v <= 87) return 1;
      if (v <= 92 || !oxygen) return 0;
      return v <= 94 ? 1 : v <= 96 ? 2 : 3;
    }
    return v <= 91 ? 3 : v <= 93 ? 2 : v <= 95 ? 1 : 0;
  }
  function sbp(v) { return v <= 90 ? 3 : v <= 100 ? 2 : v <= 110 ? 1 : v <= 219 ? 0 : 3; }
  function hr(v) { return v <= 40 ? 3 : v <= 50 ? 1 : v <= 90 ? 0 : v <= 110 ? 1 : v <= 130 ? 2 : 3; }
  function temp(v) { return v <= 35.0 ? 3 : v <= 36.0 ? 1 : v <= 38.0 ? 0 : v <= 39.0 ? 1 : 2; }
  window.SCKNews2 = { rr: rr, spo2: spo2, sbp: sbp, hr: hr, temp: temp }; // for tests

  function badge(s) { return '<span class="news-score s' + s + '">' + s + '</span>'; }
  function ticked(id) { return Array.prototype.map.call(document.querySelectorAll('#' + id + ' input:checked'), function (c) { return c.value; }); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ids = ['nw-rr', 'nw-spo2', 'nw-sbp', 'nw-hr', 'nw-temp'];
    var missing = ids.filter(function (id) { return $(id).value === '' || !isFinite(parseFloat($(id).value)); });
    out.hidden = false;
    if (missing.length) {
      out.className = 'tool-result warn';
      out.innerHTML = '<h2>Some observations are missing</h2><p>Enter all seven measurements. If you can\'t take one, don\'t guess: tell the nurse or senior, and escalate on how the person looks.</p>';
      $(missing[0]).focus();
      return;
    }
    var v = { rr: +$('nw-rr').value, spo2: +$('nw-spo2').value, sbp: +$('nw-sbp').value, hr: +$('nw-hr').value, temp: parseFloat($('nw-temp').value) };
    var oxygen = $('nw-o2').value === 'oxygen', scale = $('nw-scale').value, acvpu = $('nw-acvpu').value;
    var s = {
      rr: rr(v.rr), spo2: spo2(v.spo2, scale, oxygen), o2: oxygen ? 2 : 0, sbp: sbp(v.sbp), hr: hr(v.hr), acvpu: acvpu === 'A' ? 0 : 3, temp: temp(v.temp)
    };
    var total = s.rr + s.spo2 + s.o2 + s.sbp + s.hr + s.acvpu + s.temp;
    var single3 = [s.rr, s.spo2, s.sbp, s.hr, s.acvpu, s.temp].some(function (x) { return x === 3; });
    var soft = ticked('nw-soft'), red = ticked('nw-red');
    var infection = red.indexOf('a possible infection') !== -1;
    var redFlags = red.filter(function (r) { return r !== 'a possible infection'; });
    // NICE NG51 high-risk criteria that can be read from the observations.
    if (acvpu !== 'A') redFlags.push(acvpu === 'C' ? 'new confusion' : 'reduced consciousness');
    if (v.sbp <= 90) redFlags.push('systolic BP 90 or below');
    if (v.hr > 130) redFlags.push('pulse over 130');
    if (v.rr >= 25) redFlags.push('breathing 25 or more a minute');
    if (oxygen && v.spo2 < 92 && scale === '1') redFlags.push('low oxygen even on oxygen');
    var sepsis = infection && redFlags.length > 0;

    var band, cls, action;
    if (total >= 7 || sepsis) {
      band = 'High risk: emergency'; cls = 'fail';
      action = '<strong>Call 999 now.</strong> Stay with the person, tell the nurse or senior, and have this record, their medication list and any care or treatment plan ready.' + (sepsis ? ' Say "<strong>I think this could be sepsis</strong>".' : '');
    } else if (total >= 5 || single3) {
      band = total >= 5 ? 'Medium risk: urgent response' : 'A score of 3 in one measurement: urgent review';
      cls = 'fail';
      action = '<strong>Get an urgent clinical review now:</strong> tell the nurse or senior straight away and contact the GP, community or care home team, or NHS 111 (within the hour). Repeat observations at least every hour until a clinician has reviewed the person. If they get worse, call 999.';
    } else if (total >= 1) {
      band = 'Low risk'; cls = 'warn';
      action = 'Tell the nurse or senior on shift, who will decide whether a clinician should review the person and how often to repeat observations (often every 4 to 6 hours). Escalate sooner if anything changes.';
    } else {
      band = 'Low risk (score 0)'; cls = 'pass';
      action = 'Continue routine observations as the care plan says. Escalate if the person seems unwell, whatever the score.';
    }
    if (soft.length && cls === 'pass') cls = 'warn';

    var rows = [
      ['Respiration rate', v.rr + ' a minute', s.rr], ['SpO₂ (scale ' + scale + ')', v.spo2 + '%', s.spo2], ['Air or oxygen', oxygen ? 'Oxygen' : 'Air', s.o2],
      ['Systolic BP', v.sbp + ' mmHg', s.sbp], ['Pulse', v.hr + ' a minute', s.hr], ['Consciousness', $('nw-acvpu').selectedOptions[0].textContent, s.acvpu], ['Temperature', v.temp.toFixed(1) + '°C', s.temp]
    ];
    var html = '<h2>NEWS2 score: ' + total + '</h2><p class="result-figure">' + band + '</p><p>' + action + '</p>';
    if (sepsis) html += '<p class="notice notice-danger"><strong>Possible sepsis:</strong> a possible infection plus ' + C.esc(redFlags.join(', ')) + '.</p>';
    else if (redFlags.length && !infection) html += '<p class="notice notice-warn">Red flags noted (' + C.esc(redFlags.join(', ')) + '). If there could be any infection, treat this as possible sepsis and call 999.</p>';
    if (soft.length) html += '<p class="notice notice-warn"><strong>Soft signs:</strong> the person is ' + C.esc(soft.join(', ')) + '. Soft signs can show someone is becoming unwell before the score changes: include them when you escalate.</p>';
    html += '<table><thead><tr><th>Measurement</th><th>Reading</th><th>Score</th></tr></thead><tbody>'
      + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + C.esc(r[1]) + '</td><td>' + badge(r[2]) + '</td></tr>'; }).join('')
      + '<tr><th>Total</th><th></th><th>' + total + '</th></tr></tbody></table>'
      + '<p class="form-hint">When you call for help, use SBAR: <strong>S</strong>ituation (who you are, who the person is, what\'s wrong), <strong>B</strong>ackground (their conditions and normal self), <strong>A</strong>ssessment (these observations and the NEWS2 score), <strong>R</strong>ecommendation (what you need, and by when).</p>';
    out.className = 'tool-result ' + cls;
    out.innerHTML = html;
    $('nw-actions').hidden = false;
    last = { rows: rows, total: total, band: band, action: action.replace(/<[^>]+>/g, ''), soft: soft, red: sepsis ? redFlags.concat(['possible infection']) : redFlags };
    C.setDirty(true);
    out.focus();
  });

  $('nw-print').addEventListener('click', function () {
    if (!last) return;
    C.printChart('<h1>NEWS2 observations</h1><div class="print-meta"><span><strong>Resident:</strong> ' + (C.esc(C.val('nw-who')) || '______________') + '</span><span><strong>Date:</strong> '
      + C.ukDate(C.today()) + '</span><span><strong>Time:</strong> ' + C.esc(C.val('nw-time')) + '</span><span><strong>By:</strong> ' + (C.esc(C.val('nw-by')) || '______') + '</span></div>'
      + '<table><thead><tr><th>Measurement</th><th>Reading</th><th>Score</th></tr></thead><tbody>'
      + last.rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + C.esc(r[1]) + '</td><td>' + r[2] + '</td></tr>'; }).join('')
      + '<tr><th>NEWS2 total</th><th>' + C.esc(last.band) + '</th><th>' + last.total + '</th></tr></tbody></table>'
      + (last.soft.length ? '<p><strong>Soft signs:</strong> ' + C.esc(last.soft.join(', ')) + '</p>' : '')
      + (last.red.length ? '<p><strong>Red flags:</strong> ' + C.esc(last.red.join(', ')) + '</p>' : '')
      + '<p><strong>Action advised:</strong> ' + C.esc(last.action) + '</p><p>Escalated to: ______________________ at ______ (time). Advice given: ____________________________________________</p>');
    C.setDirty(false);
  });
})();
