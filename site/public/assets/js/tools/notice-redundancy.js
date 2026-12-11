// Notice & Redundancy Pay Calculator. Nothing leaves the browser.
(function () {
  'use strict';
  var form = document.getElementById('nr-form');
  if (!form) return;
  var out = document.getElementById('nr-result');
  var actions = document.getElementById('nr-actions');

  function date(id) { var v = document.getElementById(id).value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null; var p = v.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function money(n) { return '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function addYears(d, n) { var x = new Date(d.getTime()); x.setUTCFullYear(x.getUTCFullYear() + n); return x; }
  function addMonths(d, n) { var x = new Date(d.getTime()); x.setUTCMonth(x.getUTCMonth() + n); return x; }
  /** Complete years from a to b. */
  function years(a, b) { var n = b.getUTCFullYear() - a.getUTCFullYear(); if (addYears(a, n) > b) n--; return Math.max(0, n); }
  function weeks(n) { return n + ' week' + (n === 1 ? '' : 's'); }
  function fmt(d) { return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }
  function cap(end, where) {
    var iso = end.toISOString().slice(0, 10), best = null, all = window.SCK_REDUNDANCY_CAPS || [];
    all.forEach(function (c) { if (c.starts <= iso && (!best || c.starts > best.starts)) best = c; });
    best = best || all[all.length - 1];
    return { amount: best[where], starts: best.starts };
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var start = date('nr-start'), end = date('nr-end'), dob = date('nr-dob');
    var pay = parseFloat(document.getElementById('nr-pay').value) || 0;
    var where = document.getElementById('nr-where').value;
    var contract = parseInt(document.getElementById('nr-contract').value, 10) || 0;
    out.hidden = false;
    if (!start || !end || end < start) {
      out.className = 'tool-result warn';
      out.innerHTML = '<h2>Check your dates</h2><p>Enter the date you started and the date your job ends (or today). The end must be after the start.</p>';
      out.focus();
      return;
    }
    var service = years(start, end);
    var monthDone = addMonths(start, 1) <= end;
    var statEmployer = !monthDone ? 0 : service < 2 ? 1 : Math.min(12, service);
    var statEmployee = monthDone ? 1 : 0;
    var html = '<h2>Your results</h2>'
      + '<p>Continuous service: <strong>' + service + ' complete year' + (service === 1 ? '' : 's') + '</strong> (from ' + fmt(start) + ' to ' + fmt(end) + ').</p>'
      + '<h3>Notice</h3><table><tbody>'
      + '<tr><th scope="row">Your employer must give you at least</th><td><strong>' + weeks(Math.max(statEmployer, contract)) + '</strong>'
      + (contract > statEmployer ? ' (your contract; the legal minimum is ' + weeks(statEmployer) + ')' : contract && contract < statEmployer ? ' (the legal minimum is longer than your contract, so it applies)' : '') + '</td></tr>'
      + '<tr><th scope="row">You must give at least</th><td><strong>' + weeks(Math.max(statEmployee, contract)) + '</strong>' + (contract > statEmployee ? ' (from your contract)' : '') + '</td></tr>'
      + (pay && Math.max(statEmployer, contract) ? '<tr><th scope="row">Notice pay if you\'re not asked to work it</th><td>' + money(pay * Math.max(statEmployer, contract)) + ' (before tax)</td></tr>' : '')
      + '</tbody></table>';

    html += '<h3>Statutory redundancy pay</h3>';
    var cls = 'pass';
    if (service < 2) {
      html += '<p>You need 2 years\' continuous service to get statutory redundancy pay, so you aren\'t entitled yet. Your contract may still give you something, and your employer must still follow a fair process.</p>';
      cls = 'warn';
    } else if (!dob || !pay) {
      html += '<p>Add your date of birth and weekly pay to work out your redundancy pay.</p>';
      cls = 'warn';
    } else {
      var c = cap(end, where);
      var weekPay = Math.min(pay, c.amount);
      var counted = Math.min(20, service), w = 0, rows = '', split = { half: 0, one: 0, oneHalf: 0 };
      for (var k = 1; k <= counted; k++) {
        var yearStart = addYears(end, -k);
        var age = years(dob, yearStart); // age throughout that year of service
        if (age >= 41) { w += 1.5; split.oneHalf++; } else if (age >= 22) { w += 1; split.one++; } else { w += 0.5; split.half++; }
      }
      var total = Math.round(w * weekPay * 100) / 100;
      if (split.oneHalf) rows += '<li>' + split.oneHalf + ' year' + (split.oneHalf === 1 ? '' : 's') + ' aged 41 or over × 1.5 weeks</li>';
      if (split.one) rows += '<li>' + split.one + ' year' + (split.one === 1 ? '' : 's') + ' aged 22 to 40 × 1 week</li>';
      if (split.half) rows += '<li>' + split.half + ' year' + (split.half === 1 ? '' : 's') + ' under 22 × half a week</li>';
      html += '<p class="result-figure">' + money(total) + '</p>'
        + '<p>' + w + ' weeks × ' + money(weekPay) + ' a week' + (pay > c.amount ? ' (your pay is above the legal cap of ' + money(c.amount) + ', so the cap is used)' : '') + '.</p>'
        + '<ul>' + rows + '</ul>'
        + (service > 20 ? '<p>Only your last 20 years count.</p>' : '')
        + '<p>Statutory redundancy pay is tax-free up to £30,000. Your notice pay and any holiday pay you\'re owed are paid on top, and are taxed as normal.</p>';
    }
    html += '<p class="form-hint">Your statutory notice can extend your service for these rules if your employer doesn\'t let you work it. Estimate only, not legal advice.</p>'
      + '<p class="print-only">SocialCareKit notice and redundancy calculator, ' + new Date().toLocaleDateString('en-GB') + '.</p>';
    out.className = 'tool-result ' + cls;
    out.innerHTML = html;
    actions.hidden = false;
    out.focus();
  });
})();
