// Payslip Checker: income tax (non-cumulative), employee NI and pension for one pay
// period, from the tax year rules in window.SCK_TAX_YEARS. Nothing leaves the browser.
(function () {
  'use strict';
  var form = document.getElementById('ps-form');
  if (!form) return;
  var out = document.getElementById('ps-result');
  var actions = document.getElementById('ps-actions');
  var PER_YEAR = { week: 52, '2weeks': 26, '4weeks': 13, month: 12 };
  var WEEKS = { week: 1, '2weeks': 2, '4weeks': 4 };
  var LABEL = { week: 'week', '2weeks': 'two weeks', '4weeks': 'four weeks', month: 'month' };

  function num(id) { var v = parseFloat(document.getElementById(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function opt(id) { var v = document.getElementById(id).value; return v === '' ? null : Math.max(0, parseFloat(v) || 0); }
  function money(n) { return '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function taxYear() {
    var today = new Date().toISOString().slice(0, 10), best = null, years = window.SCK_TAX_YEARS || [];
    years.forEach(function (y) { if (y.starts <= today && (!best || y.starts > best.starts)) best = y; });
    return best || years[0];
  }

  /** Reads a tax code. Returns { region, kind, allowance, flat, text } or null. */
  function parseCode(raw) {
    var c = String(raw || '').toUpperCase().replace(/\s+/g, '');
    var nonCum = /(W1|M1|X)$/.test(c);
    c = c.replace(/(W1|M1|X)$/, '');
    var region = 'ruk';
    if (/^S/.test(c)) { region = 'scot'; c = c.slice(1); }
    else if (/^C/.test(c)) { region = 'wales'; c = c.slice(1); }
    var m;
    if (c === 'NT') return { region: region, kind: 'nt', nonCum: nonCum };
    if (c === 'BR') return { region: region, kind: 'flat', band: 'basic', nonCum: nonCum };
    if (/^D[0-3]$/.test(c)) return { region: region, kind: 'flat', band: 'D' + c.charAt(1), nonCum: nonCum };
    if (c === '0T') return { region: region, kind: 'allow', allowance: 0, nonCum: nonCum };
    if ((m = /^K(\d{1,5})$/.exec(c))) return { region: region, kind: 'allow', allowance: -(parseInt(m[1], 10) * 10 + 9), nonCum: nonCum, k: true };
    if ((m = /^(\d{1,5})[LMNT]$/.exec(c))) return { region: region, kind: 'allow', allowance: parseInt(m[1], 10) * 10 + 9, nonCum: nonCum };
    return null;
  }

  /** Bands for the region, with their per-period limits. */
  function bands(y, region, perYear) {
    var list = region === 'scot' ? y.scottish_bands : y.ruk_bands;
    return list.map(function (b) { return { name: b.name, rate: b.rate, upTo: b.up_to ? Math.ceil(b.up_to / perYear) : Infinity }; });
  }

  function incomeTax(y, code, taxablePay, perYear) {
    var list = bands(y, code.region, perYear);
    if (code.kind === 'nt') return { tax: 0, lines: ['No tax (NT code).'] };
    if (code.kind === 'flat') {
      var b;
      if (code.band === 'basic') b = list.filter(function (x) { return x.name === 'Basic rate'; })[0];
      else {
        // D0 = the band above basic, D1 the next, and so on.
        var idx = list.map(function (x) { return x.name; }).indexOf('Basic rate') + 1 + parseInt(code.band.charAt(1), 10);
        b = list[Math.min(idx, list.length - 1)];
      }
      return { tax: Math.floor(taxablePay * b.rate) / 100, lines: ['All pay taxed at ' + b.rate + '% (' + b.name.toLowerCase() + ', ' + esc(code.text) + ' code).'] };
    }
    var free = code.allowance / perYear; // negative for K codes
    var taxable = Math.max(0, Math.floor(taxablePay - free));
    var tax = 0, prev = 0, lines = [];
    list.forEach(function (b) {
      if (taxable <= prev) return;
      var slice = Math.min(taxable, b.upTo) - prev;
      if (slice > 0) { var t = slice * b.rate / 100; tax += t; lines.push(money(slice) + ' at ' + b.rate + '% (' + b.name.toLowerCase() + ') = ' + money(t)); }
      prev = b.upTo;
    });
    if (code.k) tax = Math.min(tax, taxablePay / 2); // K-code tax is capped at 50% of pay
    return { tax: Math.floor(tax * 100) / 100, free: free, taxable: taxable, lines: lines };
  }

  function nationalInsurance(y, pay, period) {
    var weeks = WEEKS[period];
    var lower = weeks ? y.ni_threshold_week * weeks : y.ni_threshold_month;
    var upper = weeks ? y.ni_upper_week * weeks : y.ni_upper_month;
    var main = Math.max(0, Math.min(pay, upper) - lower);
    var above = Math.max(0, pay - upper);
    return { ni: Math.round((main * y.ni_rate + above * y.ni_upper_rate)) / 100, lower: lower, upper: upper };
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var y = taxYear();
    var period = document.getElementById('ps-period').value;
    var perYear = PER_YEAR[period];
    var gross = num('ps-gross');
    var codeText = document.getElementById('ps-code').value.trim().toUpperCase() || '1257L';
    var code = parseCode(codeText);
    out.hidden = false;
    if (!gross) { out.className = 'tool-result warn'; out.innerHTML = '<h2>Add your gross pay</h2><p>Enter your pay for the period before deductions.</p>'; out.focus(); return; }
    if (!code) { out.className = 'tool-result warn'; out.innerHTML = '<h2>We don\'t recognise that tax code</h2><p>Check it against your payslip. Codes usually look like 1257L, S1257L, C1257L, BR, D0, 0T, NT or K475, sometimes followed by M1 or W1.</p>'; out.focus(); return; }
    code.text = codeText;

    // Pension
    var pct = Math.max(0, parseFloat(document.getElementById('ps-pct').value) || 0);
    var basis = document.getElementById('ps-basis').value;
    var method = document.getElementById('ps-method').value;
    var lowerQ = y.pension_lower / perYear, upperQ = y.pension_upper / perYear;
    var pensionable = basis === 'all' ? gross : Math.max(0, Math.min(gross, upperQ) - lowerQ);
    var contribution = Math.round(pensionable * pct) / 100; // the full contribution, including tax relief
    var pensionDeducted = method === 'ras' ? Math.round(contribution * 80) / 100 : contribution;

    var payForTax = method === 'ras' ? gross : gross - contribution;
    var payForNI = method === 'sacrifice' ? gross - contribution : gross;

    var t = incomeTax(y, code, payForTax, perYear);
    var spa = document.getElementById('ps-spa').checked;
    var n = spa ? { ni: 0 } : nationalInsurance(y, payForNI, period);
    var other = num('ps-other');
    var takeHome = gross - t.tax - n.ni - pensionDeducted - other;

    var rows = '<tr><th scope="row">Gross pay</th><td>' + money(gross) + '</td></tr>'
      + '<tr><th scope="row">Income tax</th><td><strong>' + money(t.tax) + '</strong></td></tr>'
      + '<tr><th scope="row">National Insurance</th><td><strong>' + money(n.ni) + '</strong>' + (spa ? ' (over State Pension age)' : '') + '</td></tr>'
      + '<tr><th scope="row">Pension</th><td>' + money(pensionDeducted) + (method === 'ras' && contribution ? ' taken from your pay; the government adds ' + money(contribution - pensionDeducted) + ' tax relief' : '') + '</td></tr>'
      + (other ? '<tr><th scope="row">Other deductions</th><td>' + money(other) + '</td></tr>' : '')
      + '<tr><th scope="row">Expected take-home pay</th><td><strong>' + money(takeHome) + '</strong></td></tr>';

    var checks = [];
    var taxActual = opt('ps-tax-actual'), niActual = opt('ps-ni-actual');
    if (taxActual !== null) {
      var dt = taxActual - t.tax;
      if (Math.abs(dt) <= 1.5) checks.push(['pass', 'Your tax matches our estimate.']);
      else checks.push(['warn', 'Your payslip shows ' + money(Math.abs(dt)) + (dt > 0 ? ' more' : ' less') + ' tax than we\'d expect for this period on its own. '
        + (dt > 0 ? 'This can be right if your code is cumulative and you earned less earlier in the year, or wrong if you\'re on an emergency code. Check your tax code in the HMRC app.'
                  : 'This can happen with a cumulative code if you earned less earlier in the tax year, so you\'re getting unused allowance back. If not, you may be underpaying and owe tax later.')]);
    }
    if (niActual !== null) {
      var dn = niActual - n.ni;
      if (Math.abs(dn) <= 1) checks.push(['pass', 'Your National Insurance matches our estimate.']);
      else checks.push(['fail', 'Your payslip shows ' + money(Math.abs(dn)) + (dn > 0 ? ' more' : ' less') + ' National Insurance than expected. NI isn\'t cumulative for most workers, so ask payroll to explain the difference (directors and some salary sacrifice schemes work differently).']);
    }
    if (/^(S|C)?(BR|D\d|0T)$/.test(codeText.replace(/(W1|M1|X)$/, '')) || /(W1|M1|X)$/.test(codeText))
      checks.push(['warn', '"' + esc(codeText) + '" is often an emergency or second-job code. If this is your only or main job, ask HMRC to check it: you may be paying too much tax.']);
    if (code.allowance && code.allowance < 0) checks.push(['warn', 'A K code means you have more taxable benefits or untaxed income than allowance. Check the reason in your HMRC account.']);
    var yearly = gross * perYear;
    if (pct === 0 && yearly >= y.pension_trigger) checks.push(['warn', 'You earn enough to be automatically enrolled in a pension. If you didn\'t choose to opt out, ask your employer why nothing is being paid.']);

    var html = '<h2>Your estimate for this ' + LABEL[period] + '</h2>'
      + '<p class="result-figure">' + money(takeHome) + ' take-home</p>'
      + '<table><tbody>' + rows + '</tbody></table>';
    if (t.lines && t.lines.length) {
      html += '<details><summary>How your tax was worked out</summary><ul>'
        + (typeof t.free === 'number' ? '<li>Tax-free pay this period from code ' + esc(codeText) + ': ' + money(t.free) + (t.free < 0 ? ' (K code: added to your taxable pay)' : '') + '</li>' : '')
        + (typeof t.taxable === 'number' ? '<li>Taxable pay (rounded down to the pound): ' + money(t.taxable) + '</li>' : '')
        + t.lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>'
        + '<p>Rates for the ' + esc(y.year) + ' tax year' + (code.region === 'scot' ? ', Scottish rates and bands' : code.region === 'wales' ? ', Welsh rates' : '') + '.</p></details>';
    }
    checks.forEach(function (c) { html += '<p class="notice ' + (c[0] === 'pass' ? 'notice-success' : c[0] === 'fail' ? 'notice-danger' : 'notice-warn') + '">' + c[1] + '</p>'; });
    html += '<p class="form-hint">An estimate for one pay period on its own. Your employer\'s payroll uses your full tax history for the year, so small differences are normal.</p>'
      + '<p class="print-only">SocialCareKit payslip checker, ' + new Date().toLocaleDateString('en-GB') + '. Guidance only, not tax advice.</p>';
    var worst = checks.some(function (c) { return c[0] === 'fail'; }) ? 'fail' : checks.some(function (c) { return c[0] === 'warn'; }) ? 'warn' : 'pass';
    out.className = 'tool-result ' + worst;
    out.innerHTML = html;
    actions.hidden = false;
    out.focus();
  });
})();
