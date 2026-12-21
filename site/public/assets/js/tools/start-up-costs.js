// Children's home start-up cost and fee calculator. Ofsted fees come from window.SCK_OFSTED_FEES
// (src/data/ofsted-fees.json). The figures typed in are kept on this device only (localStorage).
(function () {
  'use strict';
  var form = document.getElementById('su-form');
  if (!form) return;
  var KEY = 'sck_startup_v1';
  var out = document.getElementById('su-result');
  var actions = document.getElementById('su-actions');
  var F = window.SCK_OFSTED_FEES;
  var ONE_OFF = ['su-property', 'su-works', 'su-furniture', 'su-vehicle', 'su-it', 'su-recruit', 'su-legal', 'su-other'];
  var FIXED = ['mo-rent', 'mo-utilities', 'mo-insurance', 'mo-maintenance', 'mo-training', 'mo-reg44', 'mo-overheads'];
  var fields = Array.prototype.slice.call(form.querySelectorAll('input, select'));

  function val(id) { var v = parseFloat(document.getElementById(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function money(n) { return '\u00a3' + Math.round(n).toLocaleString('en-GB'); }
  function money2(n) { return '\u00a3' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /** Ofsted registration fees (provider + manager) for this home. */
  function registration(type, places) {
    var r = type === 'multi_building' ? F.registration.multi_building : places <= 3 ? F.registration.home_3_or_fewer : F.registration.home_4_or_more;
    return { provider: r.provider, manager: r.manager };
  }
  /** Ofsted annual fee, or null where Ofsted doesn't publish one for this size of home. */
  function annual(type, places) {
    if (type === 'multi_building') {
      var m = F.annual.multi_building;
      if (places <= 3) return m.flat_3_or_fewer;
      if (places <= m.max_places_listed) return m.flat_4_to_6 + m.per_place_4_to_6 * (places - 3);
      return null;
    }
    var h = F.annual.home;
    if (places <= 3) return h.flat_3_or_fewer;
    if (places <= 8) return h.flat_4_to_8 + h.per_place_4_to_8 * (places - 3);
    return h.flat_9_or_more;
  }
  function currentNlw() {
    var today = new Date().toISOString().slice(0, 10), best = null;
    (window.SCK_NLW || []).forEach(function (r) { if (r.effective_from <= today && (!best || r.effective_from > best.effective_from)) best = r; });
    return best;
  }

  function calculate() {
    var places = Math.max(1, Math.round(val('su-places')) || 1);
    var type = document.getElementById('su-type').value;
    var months = Math.round(val('su-months'));
    var contingency = val('su-contingency') / 100;
    var oneOff = ONE_OFF.reduce(function (t, id) { return t + val(id); }, 0);
    var reg = registration(type, places);
    var ann = annual(type, places);
    var oncost = val('st-oncost') / 100;
    var staffYear = (val('st-fte') * val('st-rate') * val('st-hours') * 52 + val('st-managers')) * (1 + oncost);
    var staffMonth = staffYear / 12;
    var fixedMonth = FIXED.reduce(function (t, id) { return t + val(id); }, 0);
    var occupancy = Math.min(100, val('in-occupancy') || 100) / 100;
    var childMonth = val('mo-child') * places * occupancy * 52 / 12;
    var ofstedMonth = (ann || 0) / 12;
    var runMonth = fixedMonth + staffMonth + childMonth + ofstedMonth;
    var preOpening = months * (fixedMonth + staffMonth * val('st-preopen') / 100);
    var startUp = oneOff * (1 + contingency) + reg.provider + reg.manager + preOpening;
    var breakEven = runMonth * 12 / 52 / (places * occupancy);
    var fee = val('in-fee');
    return { places: places, type: type, months: months, oneOff: oneOff, contingency: oneOff * contingency, reg: reg, ann: ann,
      staffMonth: staffMonth, fixedMonth: fixedMonth, childMonth: childMonth, ofstedMonth: ofstedMonth, runMonth: runMonth,
      preOpening: preOpening, startUp: startUp, breakEven: breakEven, fee: fee, occupancy: occupancy,
      surplus: fee ? fee * places * occupancy * 52 / 12 - runMonth : null, rate: val('st-rate') };
  }

  function render(r) {
    var html = '<h2>Your estimate</h2>'
      + '<p class="result-figure">' + money(r.startUp) + ' to open</p>'
      + '<p class="result-figure">' + money2(r.breakEven) + ' a week per child to break even</p>'
      + '<p>At ' + Math.round(r.occupancy * 100) + '% occupancy of ' + r.places + ' place' + (r.places === 1 ? '' : 's') + '.</p>'
      + '<h3>Start-up costs</h3><table><tbody>'
      + '<tr><th scope="row">One-off costs</th><td>' + money(r.oneOff) + '</td></tr>'
      + '<tr><th scope="row">Contingency</th><td>' + money(r.contingency) + '</td></tr>'
      + '<tr><th scope="row">Ofsted registration fee: provider</th><td>' + money(r.reg.provider) + '</td></tr>'
      + '<tr><th scope="row">Ofsted registration fee: registered manager</th><td>' + (r.reg.manager ? money(r.reg.manager) : 'None for homes with 3 or fewer places') + '</td></tr>'
      + '<tr><th scope="row">Running costs before opening (' + r.months + ' month' + (r.months === 1 ? '' : 's') + ')</th><td>' + money(r.preOpening) + '</td></tr>'
      + '<tr><th scope="row">Total</th><td><strong>' + money(r.startUp) + '</strong></td></tr>'
      + '</tbody></table>'
      + '<h3>Monthly running costs once open</h3><table><tbody>'
      + '<tr><th scope="row">Staffing, with on-costs</th><td>' + money(r.staffMonth) + '</td></tr>'
      + '<tr><th scope="row">Property and overheads</th><td>' + money(r.fixedMonth) + '</td></tr>'
      + '<tr><th scope="row">Food, allowances and activities</th><td>' + money(r.childMonth) + '</td></tr>'
      + '<tr><th scope="row">Ofsted annual fee (' + (r.ann == null ? 'not published for this size' : money(r.ann) + ' a year') + ')</th><td>' + money(r.ofstedMonth) + '</td></tr>'
      + '<tr><th scope="row">Total a month</th><td><strong>' + money(r.runMonth) + '</strong></td></tr>'
      + '</tbody></table>';
    if (r.surplus != null) {
      html += '<h3>At your fee of ' + money(r.fee) + ' a week</h3>'
        + '<p>' + (r.surplus >= 0 ? 'You would make about <strong>' + money(r.surplus) + ' a month</strong> over your running costs'
          + (r.surplus > 0 ? ', so it would take about ' + Math.ceil(r.startUp / r.surplus) + ' months to cover your start-up costs.' : '.')
          : 'You would be about <strong>' + money(-r.surplus) + ' a month short</strong> of your running costs.') + '</p>';
    }
    var notes = [];
    var nlw = currentNlw();
    if (r.rate && nlw && r.rate < nlw.hourly_rate) notes.push('Your average hourly pay is below the National Living Wage of ' + money2(nlw.hourly_rate) + '. Staff aged 21 and over must be paid at least this for every hour they work.');
    if (r.ann == null) notes.push('Ofsted doesn\u2019t publish an annual fee for a multi-building home with this many places, so it isn\u2019t included. Ask Ofsted.');
    if (!r.staffMonth) notes.push('You haven\u2019t added any staffing costs. Staffing is usually the largest cost of running a children\u2019s home.');
    notes.forEach(function (n) { html += '<p class="notice notice-warn">' + esc(n) + '</p>'; });
    html += '<p class="form-hint">Estimate only, from your own figures and Ofsted\u2019s published fees. Not financial advice: check your plan with an accountant.</p>'
      + '<p class="print-only">SocialCareKit children\u2019s home start-up cost calculator, ' + new Date().toLocaleDateString('en-GB') + '.</p>';
    out.className = 'tool-result ' + (r.surplus != null && r.surplus < 0 ? 'warn' : 'pass');
    out.innerHTML = html;
    out.hidden = false;
    actions.hidden = false;
  }

  function saveInputs() {
    var d = {};
    fields.forEach(function (f) { if (f.id) d[f.id] = f.value; });
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* storage blocked */ }
  }
  function restore() {
    var d;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
    if (!d) return false;
    fields.forEach(function (f) { if (f.id && typeof d[f.id] === 'string') f.value = d[f.id]; });
    return true;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    saveInputs();
    render(calculate());
    out.focus();
  });
  document.getElementById('su-clear').addEventListener('click', function () {
    if (!window.confirm('Clear all your figures from this calculator? This can\u2019t be undone.')) return;
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    form.reset();
    out.hidden = true;
    actions.hidden = true;
  });
  if (restore()) render(calculate());
  window.SCK_StartUp = { registration: registration, annual: annual, calculate: calculate };
})();
