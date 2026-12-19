// Mileage and travel calculator. Rates from window.SCK_MILEAGE (pay-rules.json → mileage).
// Mileage Allowance Relief: ITEPA 2003 ss229-232; GOV.UK "Tax relief for employees: vehicles".
// Nothing leaves the browser.
(function () {
  'use strict';
  var form = document.getElementById('mi-form');
  if (!form) return;
  var out = document.getElementById('mi-result');
  var actions = document.getElementById('mi-actions');
  function money(n) { return '\u00a3' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function round2(n) { return Math.round(n * 100) / 100; }
  /** rate: one pay-rules mileage row; paidPence: pence a mile; taxRate: percent. */
  function calc(rate, vehicle, miles, paidPence, taxRate) {
    var approved;
    if (vehicle === 'car') approved = Math.min(miles, 10000) * rate.car_first_10000 + Math.max(0, miles - 10000) * rate.car_after_10000;
    else approved = miles * rate[vehicle];
    approved = round2(approved);
    var paid = round2(miles * paidPence / 100);
    var diff = round2(approved - paid);
    return {
      approved: approved,
      paid: paid,
      shortfall: diff > 0 ? diff : 0,
      relief: diff > 0 ? round2(diff * taxRate / 100) : 0,
      taxable: diff < 0 ? -diff : 0
    };
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var start = document.getElementById('mi-year').value;
    var rate = (window.SCK_MILEAGE || []).filter(function (r) { return r.starts === start; })[0];
    var vehicle = document.getElementById('mi-vehicle').value;
    var miles = Math.max(0, parseFloat(document.getElementById('mi-miles').value) || 0);
    var paidP = Math.max(0, parseFloat(document.getElementById('mi-paid').value) || 0);
    var tax = Math.max(0, parseFloat(document.getElementById('mi-tax').value) || 0);
    if (!rate || !miles) {
      out.className = 'tool-result warn';
      out.innerHTML = '<p>Enter your business miles for the tax year.</p>';
      out.hidden = false; out.focus();
      return;
    }
    var r = calc(rate, vehicle, miles, paidP, tax);
    var html;
    if (r.shortfall) {
      html = '<h2>You could claim about ' + money(r.relief) + ' in tax relief</h2>'
        + '<p>Your employer paid ' + money(r.shortfall) + ' less than HMRC\u2019s approved amount. At ' + tax + '% tax, the relief is worth ' + money(r.relief) + '.</p>';
    } else if (r.taxable) {
      html = '<h2>Your employer pays more than the approved amount</h2>'
        + '<p>The extra ' + money(r.taxable) + ' is taxable. It should be taxed through your payslip, so there\u2019s no relief to claim.</p>';
    } else {
      html = '<h2>Your employer pays the approved amount</h2><p>There\u2019s no relief to claim and nothing extra to tax.</p>';
    }
    html += '<table><tbody>'
      + '<tr><th scope="row">HMRC approved amount for ' + miles.toLocaleString('en-GB') + ' miles</th><td>' + money(r.approved) + '</td></tr>'
      + '<tr><th scope="row">Paid by your employer</th><td>' + money(r.paid) + '</td></tr>'
      + '</tbody></table>'
      + '<p class="form-hint">Estimate only. Keep a mileage log: HMRC asks for the reason and the start and end postcodes of each journey.</p>'
      + '<p class="print-only">SocialCareKit mileage and travel calculator, ' + new Date().toLocaleDateString('en-GB') + '.</p>';
    out.className = 'tool-result ' + (r.shortfall ? 'warn' : 'pass');
    out.innerHTML = html;
    out.hidden = false;
    actions.hidden = false;
    out.focus();
  });
  window.SCK_Mileage = { calc: calc };
})();
