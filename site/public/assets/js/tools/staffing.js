// Staffing ratio and rota cost planner. Employer NI and pension thresholds from window.SCK_STAFFING
// (pay-rules.json → tax_years). Figures are saved on this device only (localStorage). Nothing is sent anywhere.
(function () {
  'use strict';
  var form = document.getElementById('sp-form');
  if (!form) return;
  var KEY = 'sck_staffing_v1';
  var D = window.SCK_STAFFING || { tax: [], nlw: [] };
  var out = document.getElementById('sp-result');
  var actions = document.getElementById('sp-actions');
  var SHIFTS = ['s1', 's2', 's3', 's4'];
  var HOLIDAY = 5.6 / 46.4;
  var fields = Array.prototype.slice.call(form.querySelectorAll('input, select'));

  function val(id) { var v = parseFloat(document.getElementById(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function money(n) { return '\u00a3' + Math.round(n).toLocaleString('en-GB'); }
  function money2(n) { return '\u00a3' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function one(n) { return (Math.round(n * 10) / 10).toLocaleString('en-GB'); }
  function current(list, key) {
    var today = new Date().toISOString().slice(0, 10), best = null;
    list.forEach(function (r) { if (r[key] <= today && (!best || r[key] > best[key])) best = r; });
    return best || list[0];
  }

  /** Pure calculation, also used by tests. Costs are per week unless named otherwise. */
  function calc(input, tax) {
    var shifts = input.shifts.filter(function (s) { return s.hours && s.staff; }).map(function (s) {
      var hours = s.hours * s.staff * input.days;
      return { name: s.name, staff: s.staff, ratio: input.people ? input.people / s.staff : 0, hours: hours, pay: hours * s.rate, rate: s.rate };
    });
    var hours = shifts.reduce(function (n, s) { return n + s.hours; }, 0);
    var pay = shifts.reduce(function (n, s) { return n + s.pay; }, 0);
    var sleepNights = input.sleepStaff * input.days;
    var sleepPay = sleepNights * input.sleepPay;
    var cover = input.holiday ? HOLIDAY : 0;
    var grossPay = (pay + sleepPay) * (1 + cover);
    var paidHours = hours * (1 + cover);
    var fte = input.fte ? paidHours / input.fte : 0;
    var posts = Math.max(1, Math.ceil(fte));
    var annualPay = grossPay * 52;
    var ni = tax ? Math.max(0, annualPay - tax.ni_threshold * fte) * tax.ni_rate / 100 / 52 : 0;
    var pension = tax ? Math.max(0, annualPay - tax.pension_lower * fte) * input.pension / 100 / 52 : 0;
    var total = grossPay + ni + pension;
    return { shifts: shifts, hours: hours, paidHours: paidHours, sleepNights: sleepNights, sleepPay: sleepPay, holidayCost: (pay + sleepPay) * cover,
      grossPay: grossPay, ni: ni, pension: pension, total: total, annual: total * 52, fte: fte, posts: posts, perPerson: input.people ? total / input.people : 0 };
  }

  function read() {
    return {
      people: val('sp-people'), days: Math.min(7, val('sp-days') || 7), fte: val('sp-fte'), pension: parseFloat(document.getElementById('sp-pension').value) || 0,
      holiday: document.getElementById('sp-holiday').value === 'yes', sleepStaff: val('sp-sleep-staff'), sleepPay: val('sp-sleep-pay'),
      shifts: SHIFTS.map(function (id) { return { name: document.getElementById('sp-' + id + '-name').value.trim() || 'Shift', hours: val('sp-' + id + '-hours'), staff: val('sp-' + id + '-staff'), rate: val('sp-' + id + '-rate') }; })
    };
  }
  function save() {
    var data = {};
    fields.forEach(function (f) { data[f.id] = f.value; });
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked */ }
  }
  function restore() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY));
      if (data) fields.forEach(function (f) { if (data[f.id] != null) f.value = data[f.id]; });
    } catch (e) { /* ignore */ }
  }

  form.addEventListener('change', save);
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    save();
    var input = read();
    out.hidden = false;
    var missingRate = input.shifts.some(function (s) { return s.hours && s.staff && !s.rate; });
    if (!input.people || !input.shifts.some(function (s) { return s.hours && s.staff; }) || missingRate) {
      out.className = 'tool-result warn';
      out.innerHTML = '<h2>Add a few more figures</h2><p>Enter how many people you support and, for each shift you use, the hours, the number of staff and the hourly rate.</p>';
      out.focus();
      return;
    }
    var tax = current(D.tax, 'starts');
    var nlw = current(D.nlw, 'effective_from');
    var r = calc(input, tax);
    var html = '<h2>Your rota</h2><table><thead><tr><th scope="col">Shift</th><th scope="col">Staff</th><th scope="col">Ratio</th><th scope="col">Hours a week</th><th scope="col">Pay a week</th></tr></thead><tbody>';
    r.shifts.forEach(function (s) {
      html += '<tr><th scope="row">' + esc(s.name) + '</th><td>' + s.staff + '</td><td>1 to ' + one(s.ratio) + '</td><td>' + one(s.hours) + '</td><td>' + money(s.pay) + '</td></tr>';
    });
    if (r.sleepNights) html += '<tr><th scope="row">Sleep-ins</th><td>' + input.sleepStaff + '</td><td></td><td>' + r.sleepNights + ' nights</td><td>' + money(r.sleepPay) + '</td></tr>';
    html += '</tbody></table>'
      + '<p class="result-figure">' + money(r.total) + ' a week, about ' + money(r.annual) + ' a year</p><table><tbody>'
      + (input.holiday ? '<tr><th scope="row">Holiday cover (5.6 weeks)</th><td>' + money(r.holidayCost) + ' a week</td></tr>' : '')
      + '<tr><th scope="row">Pay, including any holiday cover</th><td>' + money(r.grossPay) + ' a week</td></tr>'
      + '<tr><th scope="row">Employer National Insurance (' + tax.ni_rate + '%, estimate)</th><td>' + money(r.ni) + ' a week</td></tr>'
      + '<tr><th scope="row">Employer pension (' + input.pension + '%, estimate)</th><td>' + money(r.pension) + ' a week</td></tr>'
      + '<tr><th scope="row">Cost per person supported</th><td>' + money2(r.perPerson) + ' a week</td></tr>'
      + '<tr><th scope="row">Staff hours needed' + (input.holiday ? ', with holiday cover' : '') + '</th><td>' + one(r.paidHours) + ' a week</td></tr>'
      + '<tr><th scope="row">Full-time equivalent posts (' + input.fte + ' hours)</th><td>' + one(r.fte) + '</td></tr>'
      + '</tbody></table>';
    var low = nlw ? r.shifts.filter(function (s) { return s.rate < nlw.hourly_rate; }) : [];
    if (low.length) html += '<p class="notice notice-warn">' + low.map(function (s) { return esc(s.name); }).join(', ') + ': the hourly rate is below the National Living Wage of ' + money2(nlw.hourly_rate) + ' for workers aged 21 and over.</p>';
    html += '<p class="form-hint">Estimate only, using ' + tax.year + ' rates. Doesn\u2019t include management, training, sickness, agency or overtime costs, or the Employment Allowance.</p>'
      + '<p class="print-only">SocialCareKit staffing ratio and rota cost planner, ' + new Date().toLocaleDateString('en-GB') + '.</p>';
    out.className = 'tool-result ' + (low.length ? 'warn' : 'pass');
    out.innerHTML = html;
    actions.hidden = false;
    out.focus();
  });
  document.getElementById('sp-clear').addEventListener('click', function () {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    form.reset(); out.hidden = true; actions.hidden = true;
  });
  restore();
  window.SCK_Staffing = { calc: calc };
})();
