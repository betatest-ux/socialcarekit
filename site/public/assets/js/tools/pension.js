// Pension auto-enrolment checker. Thresholds from window.SCK_PENSION_YEARS (pay-rules.json → tax_years).
// Rules: Pensions Act 2008 and GOV.UK "Workplace pensions". Minimum contributions 8% total, 3% employer.
// Nothing leaves the browser.
(function () {
  'use strict';
  var form = document.getElementById('pe-form');
  if (!form) return;
  var out = document.getElementById('pe-result');
  var actions = document.getElementById('pe-actions');
  var PERIODS = { week: 52, '4weeks': 13, month: 12 };
  var EMPLOYER_MIN = 3, TOTAL_MIN = 8;
  function money(n) { return '\u00a3' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function year() {
    var today = new Date().toISOString().slice(0, 10), best = null;
    (window.SCK_PENSION_YEARS || []).forEach(function (y) { if (y.starts <= today && (!best || y.starts > best.starts)) best = y; });
    return best || (window.SCK_PENSION_YEARS || [])[0];
  }
  /** Category and contributions for one pay period. Thresholds are pro-rated to the pay period. */
  function calc(age, period, pay, y) {
    var n = PERIODS[period];
    var lower = y.lower / n, upper = y.upper / n, trigger = y.trigger / n;
    var inRange = age !== 'under16' && age !== '75plus';
    var kind;
    if (!inRange) kind = 'none';
    else if (age === '22-spa' && pay > trigger) kind = 'eligible';
    else if (pay > lower) kind = 'non-eligible';
    else kind = 'entitled';
    var band = Math.max(0, Math.min(pay, upper) - lower);
    var employer = kind === 'eligible' || kind === 'non-eligible' ? band * EMPLOYER_MIN / 100 : 0;
    var total = kind === 'eligible' || kind === 'non-eligible' ? band * TOTAL_MIN / 100 : 0;
    return { kind: kind, lower: lower, upper: upper, trigger: trigger, band: band, employer: employer, you: total - employer, total: total };
  }
  var TEXT = {
    eligible: ['Your employer must enrol you', 'You\u2019re aged 22 to State Pension age and earn over the threshold, so your employer must put you in a workplace pension automatically and pay into it. You can opt out, but you\u2019d lose your employer\u2019s contributions.'],
    'non-eligible': ['You can choose to join, and your employer must pay in', 'You won\u2019t be enrolled automatically, but if you ask to join, your employer must enrol you and pay in at least the minimum.'],
    entitled: ['You can choose to join', 'You can ask to join a workplace pension and your employer must let you, but they don\u2019t have to pay into it at your current earnings.'],
    none: ['Automatic enrolment doesn\u2019t apply', 'Automatic enrolment covers workers aged 16 to 74. Your employer may still offer a pension.']
  };
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var pay = parseFloat(document.getElementById('pe-pay').value) || 0;
    var period = document.getElementById('pe-how').value;
    var y = year();
    var r = calc(document.getElementById('pe-age').value, period, pay, y);
    var t = TEXT[r.kind];
    var html = '<h2>' + t[0] + '</h2><p>' + t[1] + '</p>';
    if (r.total) {
      html += '<p class="result-figure">' + money(r.total) + ' a pay period, at the legal minimum</p><table><tbody>'
        + '<tr><th scope="row">Pay the contributions are worked out on (' + money(r.lower) + ' to ' + money(r.upper) + ')</th><td>' + money(r.band) + '</td></tr>'
        + '<tr><th scope="row">Your employer (at least ' + EMPLOYER_MIN + '%)</th><td>' + money(r.employer) + '</td></tr>'
        + '<tr><th scope="row">You, including tax relief (' + (TOTAL_MIN - EMPLOYER_MIN) + '%)</th><td>' + money(r.you) + '</td></tr>'
        + '</tbody></table><p class="form-hint">Your scheme may work this out on all your pay, or your employer may pay more. Check your enrolment letter.</p>';
    }
    html += '<p class="form-hint">Thresholds for ' + y.year + ', shared evenly across the year. Your employer uses official figures for each pay period, which can differ by a pound or so. Estimate only. Not financial advice.</p><p class="print-only">SocialCareKit pension auto-enrolment checker, ' + new Date().toLocaleDateString('en-GB') + '.</p>';
    out.className = 'tool-result ' + (r.kind === 'eligible' || r.kind === 'non-eligible' ? 'pass' : 'warn');
    out.innerHTML = html;
    out.hidden = false;
    actions.hidden = false;
    out.focus();
  });
  window.SCK_Pension = { calc: calc };
})();
