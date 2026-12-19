// Maternity and paternity pay calculator. Rates from window.SCK_PARENTAL (pay-rules.json → statutory_parental).
// Rules: Social Security Contributions and Benefits Act 1992 ss164-166 (SMP) and GOV.UK guidance. Nothing leaves the browser.
(function () {
  'use strict';
  var form = document.getElementById('mp-form');
  if (!form) return;
  var out = document.getElementById('mp-result');
  var actions = document.getElementById('mp-actions');
  var DAY = 86400000, WEEK = 7 * DAY;
  var HINT = {
    week: 'Weekly paid: add up the 8 weekly payslips paid on or before the end of the qualifying week, before tax.',
    '2weeks': 'Paid every 2 weeks: add up the 4 payslips paid on or before the end of the qualifying week, before tax.',
    '4weeks': 'Paid every 4 weeks: add up the 2 payslips paid on or before the end of the qualifying week, before tax.',
    month: 'Monthly paid: add up your last 2 monthly payslips on or before the end of the qualifying week, before tax.'
  };
  var how = document.getElementById('mp-how');
  how.addEventListener('change', function () { document.getElementById('mp-earned-hint').textContent = HINT[how.value]; });

  function parse(iso) { var p = (iso || '').split('-'); return p.length === 3 ? Date.UTC(+p[0], +p[1] - 1, +p[2]) : NaN; }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function nice(t) { return new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }
  function money(n) { return '\u00a3' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function rateOn(t) {
    var list = (window.SCK_PARENTAL || []).slice().sort(function (a, b) { return a.starts.localeCompare(b.starts); });
    var d = iso(t), best = null;
    list.forEach(function (r) { if (r.starts <= d) best = r; });
    return { rule: best || list[list.length - 1], known: !!best, latest: list[list.length - 1] };
  }
  /** Key dates from the due date (all UTC midnights). */
  function dates(due) {
    var ewc = due - new Date(due).getUTCDay() * DAY;      // Sunday of the expected week of childbirth
    var qw = ewc - 15 * WEEK;                              // Sunday of the qualifying week
    return { ewc: ewc, qwStart: qw, qwEnd: qw + 6 * DAY, serviceFrom: qw - 25 * WEEK, earliestLeave: ewc - 11 * WEEK };
  }
  function awe(earned, period) { return period === 'month' ? earned * 6 / 52 : earned / 8; }
  function calc(input) {
    var d = dates(input.due);
    var service = input.start <= d.serviceFrom ? 'yes' : input.start <= d.serviceFrom + 6 * DAY ? 'check' : 'no';
    var lel = rateOn(d.qwEnd);
    var pay = rateOn(d.ewc);
    var a = awe(input.earned, input.period);
    var earnsEnough = a >= lel.rule.lower_earnings_limit;
    var r = pay.rule.weekly_rate, ninety = a * 0.9;
    var lower = Math.min(r, ninety);
    var smp = { first6: ninety, rest: lower, total: 6 * ninety + 33 * lower };
    var spp = { weekly: lower, total: 2 * lower };
    return { d: d, service: service, awe: a, earnsEnough: earnsEnough, lel: lel, pay: pay, smp: smp, spp: spp };
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var input = { who: document.getElementById('mp-who').value, due: parse(document.getElementById('mp-due').value),
      start: parse(document.getElementById('mp-start').value), period: how.value, earned: parseFloat(document.getElementById('mp-earned').value) || 0 };
    out.hidden = false;
    if (isNaN(input.due) || isNaN(input.start) || !input.earned) {
      out.className = 'tool-result warn';
      out.innerHTML = '<h2>Add the dates and your pay</h2><p>Enter the due date, the date you started with this employer, and your pay for the 8 weeks up to the qualifying week.</p>';
      out.focus();
      return;
    }
    var c = calc(input), d = c.d;
    var smp = input.who === 'smp';
    var html = '<h2>' + (smp ? 'Statutory Maternity Pay' : 'Statutory Paternity Pay') + '</h2>'
      + '<h3>Key dates</h3><table><tbody>'
      + '<tr><th scope="row">Week the baby is due starts</th><td>' + nice(d.ewc) + '</td></tr>'
      + '<tr><th scope="row">Qualifying week</th><td>' + nice(d.qwStart) + ' to ' + nice(d.qwEnd) + '</td></tr>'
      + '<tr><th scope="row">The 26 weeks of service run from</th><td>' + nice(d.serviceFrom) + ' to ' + nice(d.qwEnd) + '</td></tr>'
      + (smp ? '<tr><th scope="row">Earliest you can usually start maternity leave</th><td>' + nice(d.earliestLeave) + '</td></tr>' : '<tr><th scope="row">Tell your employer by</th><td>' + nice(d.qwEnd) + ' (at least 15 weeks before the due week)</td></tr>')
      + '</tbody></table>';
    var problems = [];
    if (c.service === 'no') problems.push('You started after ' + nice(d.serviceFrom + 6 * DAY) + ', so you won\u2019t have 26 weeks\u2019 service by the end of the qualifying week.');
    if (!c.earnsEnough) problems.push('Your average weekly earnings of ' + money(c.awe) + ' are below the lower earnings limit of ' + money(c.lel.rule.lower_earnings_limit) + '.');
    if (problems.length) {
      html += '<p class="result-figure">You don\u2019t look eligible for ' + (smp ? 'SMP' : 'SPP') + '</p><ul>' + problems.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul>'
        + (smp ? '<p>Your employer must give you form SMP1 explaining why. You may be able to get <a href="https://www.gov.uk/maternity-allowance">Maternity Allowance</a> instead. You still have the right to 52 weeks\u2019 maternity leave.</p>'
          : '<p>Your employer must tell you why using form SPP1. You can still take paternity leave if you\u2019re an employee: it\u2019s a day-one right.</p>');
      out.className = 'tool-result warn';
    } else {
      if (smp) {
        html += '<p class="result-figure">About ' + money(c.smp.total) + ' over 39 weeks</p><table><tbody>'
          + '<tr><th scope="row">Your average weekly earnings</th><td>' + money(c.awe) + '</td></tr>'
          + '<tr><th scope="row">Weeks 1 to 6 (90% of your earnings)</th><td>' + money(c.smp.first6) + ' a week</td></tr>'
          + '<tr><th scope="row">Weeks 7 to 39</th><td>' + money(c.smp.rest) + ' a week</td></tr></tbody></table>';
      } else {
        html += '<p class="result-figure">' + money(c.spp.weekly) + ' a week, for up to 2 weeks</p>'
          + '<p>Your average weekly earnings are ' + money(c.awe) + '. Two weeks would be ' + money(c.spp.total) + '.</p>';
      }
      if (c.service === 'check') html += '<p class="notice notice-warn">You started during the first of the 26 weeks. Whether that week counts depends on the exact rules, so check with your employer or GOV.UK\u2019s calculator.</p>';
      out.className = 'tool-result pass';
    }
    {
      html += '<p class="form-hint">Uses the weekly rate of ' + money(c.pay.rule.weekly_rate) + ' from ' + c.pay.rule.starts + '. The rate usually rises each April, so later weeks may be paid at a higher rate.</p>';
    }
    html += '<p class="form-hint">Estimate only, before tax and National Insurance. Not legal advice.</p><p class="print-only">SocialCareKit maternity and paternity pay calculator, ' + new Date().toLocaleDateString('en-GB') + '.</p>';
    out.innerHTML = html;
    actions.hidden = false;
    out.focus();
  });
  window.SCK_ParentalPay = { calc: calc, dates: dates };
})();
