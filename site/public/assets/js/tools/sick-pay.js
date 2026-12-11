// Statutory Sick Pay Calculator (rules from window.SCK_SSP). Nothing leaves the browser.
(function () {
  'use strict';
  var form = document.getElementById('ssp-form');
  if (!form) return;
  var out = document.getElementById('ssp-result');
  var actions = document.getElementById('ssp-actions');
  var HINT = {
    week: 'Weekly paid: add up your last 8 weekly payslips before you went off sick, before tax.',
    '2weeks': 'Paid every 2 weeks: add up your last 4 payslips before you went off sick, before tax.',
    '4weeks': 'Paid every 4 weeks: add up your last 2 payslips before you went off sick, before tax.',
    month: 'Monthly paid: add up your last 2 monthly payslips before you went off sick, before tax.'
  };
  var how = document.getElementById('ssp-how');
  how.addEventListener('change', function () { document.getElementById('ssp-earned-hint').textContent = HINT[how.value]; });

  function num(id) { var v = parseFloat(document.getElementById(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function money(n) { return '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function rule() {
    var today = new Date().toISOString().slice(0, 10), best = null;
    (window.SCK_SSP || []).forEach(function (r) { if (r.starts <= today && (!best || r.starts > best.starts)) best = r; });
    return best;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var r = rule();
    var earned = num('ssp-earned');
    var qdays = parseInt(document.getElementById('ssp-qdays').value, 10);
    var days = Math.round(num('ssp-days'));
    var used = Math.min(28, num('ssp-used'));
    out.hidden = false;
    if (!earned || !days) {
      out.className = 'tool-result warn';
      out.innerHTML = '<h2>Add your pay and days off</h2><p>Enter your pay for the 8 weeks before you went off sick and how many working days you were off.</p>';
      out.focus();
      return;
    }
    // Monthly pay: 2 months × 12 ÷ 52 gives a weekly figure; other pay periods cover 8 weeks.
    var awe = how.value === 'month' ? earned * 6 / 52 : earned / 8;
    var pctAmount = r.earnings_percent ? awe * r.earnings_percent / 100 : r.weekly_rate;
    var weekly = Math.min(r.weekly_rate, pctAmount);
    if (r.lower_earnings_limit && awe < r.lower_earnings_limit) weekly = 0;
    var daily = weekly / qdays;
    var maxDays = Math.max(0, Math.round((28 - used) * qdays));
    var paidDays = Math.min(days, maxDays);
    var total = Math.round(daily * paidDays * 100) / 100;
    var byPercent = weekly < r.weekly_rate;

    var html = '<h2>Your Statutory Sick Pay</h2>'
      + '<p class="result-figure">' + money(total) + ' for ' + paidDays + ' day' + (paidDays === 1 ? '' : 's') + '</p>'
      + '<table><tbody>'
      + '<tr><th scope="row">Your average weekly earnings</th><td>' + money(awe) + '</td></tr>'
      + '<tr><th scope="row">Weekly SSP</th><td>' + money(weekly) + (byPercent ? ' (' + r.earnings_percent + '% of your earnings, which is lower than ' + money(r.weekly_rate) + ')' : ' (the full weekly rate)') + '</td></tr>'
      + '<tr><th scope="row">Daily rate</th><td>' + money(daily) + ' (' + money(weekly) + ' ÷ ' + qdays + ' working day' + (qdays === 1 ? '' : 's') + ')</td></tr>'
      + '</tbody></table>';
    if (paidDays < days) html += '<p class="notice notice-warn">SSP stops after 28 weeks, so only ' + paidDays + ' of your ' + days + ' days are covered. Ask your employer for form SSP1 so you can apply for Universal Credit or Employment and Support Allowance.</p>';
    html += '<p>Check your contract too: many employers pay more than SSP for some or all of your absence. If you have more than one job, you may get SSP from each employer.</p>'
      + '<p class="form-hint">Estimate only. Payroll may round slightly differently. Not legal advice.</p>'
      + '<p class="print-only">SocialCareKit Statutory Sick Pay calculator, ' + new Date().toLocaleDateString('en-GB') + '.</p>';
    out.className = 'tool-result pass';
    out.innerHTML = html;
    actions.hidden = false;
    out.focus();
  });
})();
