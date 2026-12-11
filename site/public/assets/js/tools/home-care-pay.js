// Home Care Pay Checker: minimum wage averaged over the pay period, counting travel
// between visits and other unpaid working time. Runs in the browser; nothing is sent.
(function () {
  'use strict';
  var form = document.getElementById('hc-form');
  if (!form) return;
  var out = document.getElementById('hc-result');
  var actions = document.getElementById('hc-actions');
  var LABEL = { week: 'week', '2weeks': 'two weeks', '4weeks': 'four weeks', month: 'month' };

  function num(id) { var v = parseFloat(document.getElementById(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function money(n) { return '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hrs(n) { var h = Math.floor(n + 1e-9); var m = Math.round((n - h) * 60); if (m === 60) { h++; m = 0; } return h + 'h' + (m ? ' ' + m + 'm' : ''); }
  function currentRate(band) {
    var today = new Date().toISOString().slice(0, 10), best = null;
    (window.SCK_NMW_RATES || []).forEach(function (r) {
      if (r.band === band && r.effective_from <= today && (!best || r.effective_from > best.effective_from)) best = r;
    });
    return best;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  document.getElementById('hc-estimate-open').addEventListener('click', function () {
    var box = document.getElementById('hc-estimate');
    box.hidden = !box.hidden;
    if (!box.hidden) document.getElementById('hc-days').focus();
  });
  document.getElementById('hc-estimate-use').addEventListener('click', function () {
    var days = num('hc-days'), visits = num('hc-visits'), mins = num('hc-mins');
    var gaps = Math.max(0, Math.round(visits) - 1);
    var total = days * gaps * mins / 60;
    document.getElementById('hc-travel').value = (Math.round(total * 4) / 4).toString();
    document.getElementById('hc-estimate').hidden = true;
    document.getElementById('hc-travel').focus();
  });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var nmw = currentRate(document.getElementById('si-band').value);
    if (!nmw) return;
    var rate = parseFloat(nmw.hourly_rate);
    var period = LABEL[document.getElementById('hc-period').value];
    var basic = num('hc-basic'), travelPay = num('hc-travelpay'), other = num('hc-other'), costs = num('hc-costs');
    var paidH = num('hc-contact'), travelH = num('hc-travel'), unpaidH = num('hc-unpaid');
    var pay = basic + travelPay + other - costs;
    var hours = paidH + travelH + unpaidH;

    out.hidden = false;
    if (!hours || !basic) {
      out.className = 'tool-result warn';
      out.innerHTML = '<h2>Add your pay and hours</h2><p>Enter at least your basic pay and paid hours for the period.</p>';
      out.focus();
      return;
    }
    var effective = pay / hours;
    var pass = effective >= rate - 0.00001;
    var owed = Math.max(0, rate * hours - pay);
    var headroom = pay - rate * hours;
    var paidOnly = paidH ? (basic + travelPay + other) / paidH : 0;

    out.className = 'tool-result ' + (pass ? (headroom < rate * 2 ? 'warn' : 'pass') : 'fail');
    var html = '<h2>' + (pass ? '✓ At or above the minimum wage' : '✗ Possibly below the minimum wage') + '</h2>'
      + '<p class="result-figure">' + money(effective) + ' an hour on average</p>'
      + '<table><tbody>'
      + '<tr><th scope="row">Hours that count this ' + period + '</th><td>' + hrs(hours) + ' (paid ' + hrs(paidH) + ', travel ' + hrs(travelH) + ', other unpaid ' + hrs(unpaidH) + ')</td></tr>'
      + '<tr><th scope="row">Pay that counts</th><td>' + money(pay) + (costs ? ' (after taking off ' + money(costs) + ' work costs)' : '') + '</td></tr>'
      + '<tr><th scope="row">Your minimum wage</th><td>' + esc(nmw.label) + ': ' + money(rate) + ' an hour, so at least ' + money(rate * hours) + ' for these hours</td></tr>'
      + (paidOnly ? '<tr><th scope="row">Your rate counting paid hours only</th><td>' + money(paidOnly) + ' an hour</td></tr>' : '')
      + (pass ? '' : '<tr><th scope="row">Possible underpayment this ' + period + '</th><td><strong>' + money(owed) + '</strong></td></tr>')
      + '</tbody></table>';
    if (!pass) {
      html += '<p>Averaged over all the time that counts, your pay seems to fall below the legal minimum. If this happens most ' + period + 's, the arrears add up quickly: ' + money(owed) + ' a ' + period + ' is about ' + money(owed * ({ week: 52, 'two weeks': 26, 'four weeks': 13, month: 12 })[period]) + ' a year.</p>'
        + '<p><strong>What to do:</strong> keep your rotas, timesheets, payslips and any travel records (phone apps and call-monitoring logs help). Raise it with your employer in writing, call Acas on 0300 123 1100, or complain to HMRC. See <a href="/rights/home-care-travel-time-and-minimum-wage/">your rights on travel time</a>.</p>';
    } else if (headroom < rate * 2) {
      html += '<p>You\'re only just above the minimum: ' + money(headroom) + ' over this ' + period + '. A little more travel, an unpaid meeting or a uniform cost could take you below it. Keep checking each payslip.</p>';
    } else {
      html += '<p>Your average pay across all your working time meets the minimum wage for this period. Your contract may promise more, for example paid travel at your full rate, so check that too.</p>';
    }
    html += '<p class="print-only">SocialCareKit home care pay checker, ' + new Date().toLocaleDateString('en-GB') + '. Guidance only, not legal advice.</p>';
    out.innerHTML = html;
    actions.hidden = false;
    out.focus();
  });
})();
