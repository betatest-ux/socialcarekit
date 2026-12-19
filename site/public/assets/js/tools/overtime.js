// Overtime and enhanced pay calculator. Minimum wage rates from window.SCK_NMW_RATES (rates.json).
// Premiums above the basic rate, unconsolidated allowances and expenses don't count towards the minimum
// wage (National Minimum Wage Regulations 2015, reg 10(j), (k) and (l)). Nothing leaves the browser.
(function () {
  'use strict';
  var form = document.getElementById('ot-form');
  if (!form) return;
  var out = document.getElementById('ot-result');
  var actions = document.getElementById('ot-actions');
  var ROWS = [['ot-over', 'Overtime'], ['ot-night', 'Nights'], ['ot-weekend', 'Weekends'], ['ot-bank', 'Bank holidays'], ['ot-other', 'Other enhanced hours']];
  function val(id) { var v = parseFloat(document.getElementById(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function money(n) { return '\u00a3' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hrs(n) { return (Math.round(n * 100) / 100).toLocaleString('en-GB'); }
  function nmwRate(band) {
    var today = new Date().toISOString().slice(0, 10), best = null;
    (window.SCK_NMW_RATES || []).forEach(function (r) { if (r.band === band && r.effective_from <= today && (!best || r.effective_from > best.effective_from)) best = r; });
    return best;
  }
  /** Pure calculation, also used by tests. */
  function calc(input) {
    var basicPay = input.rate * input.hours;
    var extraPay = 0, extraHours = 0, counted = basicPay, lines = [];
    input.rows.forEach(function (r) {
      if (!r.hours) return;
      var rate = r.rate || input.rate;
      extraPay += r.hours * rate;
      extraHours += r.hours;
      counted += r.hours * Math.min(rate, input.rate);
      lines.push({ label: r.label, hours: r.hours, rate: rate, pay: r.hours * rate });
    });
    var paidHours = input.hours + extraHours;
    var allHours = paidHours + input.unpaid;
    var gross = basicPay + extraPay + input.allow;
    return { basicPay: basicPay, extraPay: extraPay, lines: lines, gross: gross, paidHours: paidHours, allHours: allHours,
      counted: counted, countedHourly: allHours ? counted / allHours : 0, averageHourly: paidHours ? (basicPay + extraPay) / paidHours : 0 };
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var input = { rate: val('ot-rate'), hours: val('ot-hours'), unpaid: val('ot-unpaid'), allow: val('ot-allow'),
      rows: ROWS.map(function (r) { return { label: r[1], hours: val(r[0] + '-h'), rate: val(r[0] + '-r') }; }) };
    out.hidden = false;
    if (!input.rate || !(input.hours || input.rows.some(function (r) { return r.hours; }))) {
      out.className = 'tool-result warn';
      out.innerHTML = '<h2>Add your rate and hours</h2><p>Enter your basic hourly rate and the hours you worked in the period.</p>';
      out.focus();
      return;
    }
    var r = calc(input);
    var min = nmwRate(document.getElementById('ot-band').value);
    var pass = !min || r.countedHourly >= min.hourly_rate - 0.000001;
    var shortfall = min ? Math.max(0, min.hourly_rate * r.allHours - r.counted) : 0;
    var html = '<h2>Your pay for the ' + (document.getElementById('ot-period').value === 'week' ? 'week' : 'month') + '</h2>'
      + '<p class="result-figure">' + money(r.gross) + ' gross</p><table><tbody>'
      + '<tr><th scope="row">Basic: ' + hrs(input.hours) + ' hours × ' + money(input.rate) + '</th><td>' + money(r.basicPay) + '</td></tr>';
    r.lines.forEach(function (l) { html += '<tr><th scope="row">' + l.label + ': ' + hrs(l.hours) + ' hours × ' + money(l.rate) + '</th><td>' + money(l.pay) + '</td></tr>'; });
    if (input.allow) html += '<tr><th scope="row">Allowances</th><td>' + money(input.allow) + '</td></tr>';
    html += '<tr><th scope="row">Average for each paid hour (with enhancements)</th><td>' + money(r.averageHourly) + '</td></tr></tbody></table>'
      + '<h3>Minimum wage check</h3>'
      + '<p class="result-figure">' + (pass ? 'PASS' : 'BELOW THE MINIMUM WAGE') + '</p>'
      + '<table><tbody><tr><th scope="row">Pay that counts for the minimum wage</th><td>' + money(r.counted) + '</td></tr>'
      + '<tr><th scope="row">Hours worked' + (input.unpaid ? ' (including ' + hrs(input.unpaid) + ' unpaid)' : '') + '</th><td>' + hrs(r.allHours) + '</td></tr>'
      + '<tr><th scope="row">Pay that counts, per hour worked</th><td>' + money(r.countedHourly) + '</td></tr>'
      + (min ? '<tr><th scope="row">Your minimum wage rate</th><td>' + money(min.hourly_rate) + '</td></tr>' : '') + '</tbody></table>';
    if (!pass) html += '<p class="notice notice-warn">You look to be ' + money(shortfall) + ' short of the minimum wage for this period. Raise it with your employer, then contact Acas on 0300 123 1100 or report it to the Fair Work Agency.</p>';
    html += '<p>Enhancements above your basic rate, allowances and expenses don\u2019t count towards the minimum wage, so they can\u2019t make up for unpaid hours.</p>'
      + '<p class="form-hint">Estimate only. Not legal advice.</p><p class="print-only">SocialCareKit overtime and enhanced pay calculator, ' + new Date().toLocaleDateString('en-GB') + '.</p>';
    out.className = 'tool-result ' + (pass ? 'pass' : 'fail');
    out.innerHTML = html;
    actions.hidden = false;
    out.focus();
  });
  window.SCK_Overtime = { calc: calc };
})();
