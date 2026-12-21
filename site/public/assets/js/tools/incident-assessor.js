// Incident Assessor: severity rating, immediate actions, who to tell and what to record.
// Runs entirely in the browser; nothing is stored or sent.
(function () {
  'use strict';

  var RED = 2, AMBER = 1, GREEN = 0;
  var RATING = [
    { cls: 'green', name: 'Green: low harm', line: 'Record it, share it at handover and watch for patterns.' },
    { cls: 'amber', name: 'Amber: manager to know today', line: 'Tell your manager or on-call today. The incident needs a review, and others may need to know.' },
    { cls: 'red', name: 'Red: act now', line: 'Tell your manager or on-call straight away, by phone. People outside the service need to know without delay.' }
  ];

  var TYPES = [
    { id: 'injury', label: 'Someone was hurt: an injury, accident or fall' },
    { id: 'abuse', label: 'Abuse or neglect: a disclosure, allegation or worry' },
    { id: 'staff', label: 'A concern or allegation about a member of staff, volunteer or carer' },
    { id: 'missing', label: 'Missing: whereabouts unknown, or not back when expected' },
    { id: 'selfharm', label: 'Self-harm, or talk of suicide' },
    { id: 'restraint', label: 'Physical intervention or restraint was used' },
    { id: 'exploit', label: 'Exploitation concern: sexual, criminal, county lines or financial' },
    { id: 'peer', label: 'Harm caused by another child or resident' },
    { id: 'police', label: 'The police were involved' },
    { id: 'meds', label: 'Medication error or missed medication' },
    { id: 'online', label: 'Online harm: images, contact from strangers, bullying or scams' },
    { id: 'aggression', label: 'Aggression, threats or damage to property, with no injury' },
    { id: 'service', label: 'Fire, flood, power cut, or not enough staff to run safely' },
    { id: 'death', label: 'Death of someone the service supports' }
  ];

  // Follow-up questions shown when a type is ticked. Radio groups; the first option is the default.
  var FOLLOW = {
    injury: [
      { name: 'injLevel', q: 'How bad is the injury?', opts: [
        ['none', 'No visible injury: checked over and fine'],
        ['firstaid', 'Minor: first aid only'],
        ['medical', 'Needed a GP, NHS 111, a pharmacist or a minor injuries unit'],
        ['hospital', 'A&E or hospital, a head injury, a broken bone, or you think it is serious']
      ] },
      { name: 'injWho', q: 'Who was hurt?', opts: [
        ['person', 'A child or person we support'],
        ['worker', 'A member of staff'],
        ['visitor', 'A visitor or member of the public']
      ] }
    ],
    staff: [
      { name: 'staffLevel', q: 'What is the concern?', opts: [
        ['threshold', 'They may have harmed someone, committed an offence against someone, or behaved in a way that suggests they could be a risk'],
        ['low', 'Poor practice or a low-level concern, with no harm and no suggestion of risk']
      ] }
    ],
    missing: [
      { name: 'missingNow', q: 'Are they still missing?', opts: [
        ['still', 'Yes, still missing'],
        ['back', 'No, they are back now']
      ] },
      { name: 'missingRisk', q: 'Is there extra risk?', opts: [
        ['no', 'No more than usual for this person'],
        ['yes', 'Yes: exploitation risk, health needs, dementia, very young, out overnight, or I am worried']
      ] }
    ],
    selfharm: [
      { name: 'shLevel', q: 'What happened?', opts: [
        ['talk', 'Talk or thoughts of self-harm or suicide, with no injury'],
        ['minor', 'A minor injury, treated with first aid'],
        ['serious', 'Needed medical treatment, or a suicide attempt']
      ] }
    ],
    restraint: [
      { name: 'rsHold', q: 'Which best describes the hold?', opts: [
        ['trained', 'A hold staff are trained in, used as the plan says'],
        ['outside', 'Not a trained hold, a floor or prone hold, or it went on longer than planned']
      ] }
    ],
    peer: [
      { name: 'peerLevel', q: 'How serious was it?', opts: [
        ['minor', 'Minor: pushing, name-calling, a minor injury'],
        ['serious', 'Serious: sexual harm, an injury needing treatment, or ongoing bullying']
      ] }
    ],
    police: [
      { name: 'policeType', q: 'What was the police involvement?', opts: [
        ['called', 'Police were called to the service or attended'],
        ['arrest', 'The person we support was arrested, interviewed or charged'],
        ['victim', 'The person we support reported a crime against them']
      ] }
    ],
    meds: [
      { name: 'medsHarm', q: 'What has medical advice said?', opts: [
        ['unknown', 'We haven\'t asked yet'],
        ['noharm', 'No harm expected; no treatment needed'],
        ['harm', 'There was harm, or we were told to get medical treatment']
      ] }
    ],
    service: [
      { name: 'svcLevel', q: 'Did anyone have to leave the building, or is the service unsafe right now?', opts: [
        ['no', 'No, it was handled and the service is running safely'],
        ['yes', 'Yes']
      ] }
    ]
  };

  var form = document.getElementById('ia-form');
  if (!form) return;
  var typesEl = document.getElementById('ia-types');
  var followEl = document.getElementById('ia-follow');
  var resultEl = document.getElementById('ia-result');
  var errorEl = document.getElementById('ia-error');

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  typesEl.innerHTML = TYPES.map(function (t) {
    return '<label class="check-row"><input type="checkbox" name="type" value="' + t.id + '"> ' + esc(t.label) + '</label>';
  }).join('');

  followEl.innerHTML = Object.keys(FOLLOW).map(function (id) {
    var type = TYPES.filter(function (t) { return t.id === id; })[0];
    return '<div class="ia-follow" data-for="' + id + '" hidden>' + FOLLOW[id].map(function (f) {
      return '<fieldset class="ia-q ia-sub"><legend>' + esc(f.q) + ' <span class="ia-about">(' + esc(type.label.split(':')[0]) + ')</span></legend>'
        + f.opts.map(function (o, i) {
          return '<label class="radio-row"><input type="radio" name="' + f.name + '" value="' + o[0] + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(o[1]) + '</label>';
        }).join('') + '</fieldset>';
    }).join('') + '</div>';
  }).join('');

  function val(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }
  function ticked() {
    return Array.prototype.map.call(form.querySelectorAll('input[name="type"]:checked'), function (i) { return i.value; });
  }
  function syncFollow() {
    var on = ticked();
    followEl.querySelectorAll('.ia-follow').forEach(function (d) { d.hidden = on.indexOf(d.getAttribute('data-for')) === -1; });
    if (on.length) errorEl.hidden = true;
  }
  form.addEventListener('change', syncFollow);

  // ---- Assessment ---------------------------------------------------------------
  function assess() {
    var a = {
      kids: val('setting') === 'children',
      danger: val('danger') === 'yes',
      repeat: val('repeat') === 'yes',
      types: ticked()
    };
    Object.keys(FOLLOW).forEach(function (id) { FOLLOW[id].forEach(function (f) { a[f.name] = val(f.name); }); });
    var has = function (t) { return a.types.indexOf(t) !== -1; };

    var level = GREEN, reasons = [], notifiable = false;
    var now = [], tell = [], record = [], after = [];
    var seen = {};
    function raise(l, why) { if (l > level) level = l; reasons.push([l, why]); }
    function add(list, text, when) {
      var key = text;
      if (seen[key]) return;
      seen[key] = true;
      list.push({ text: text, when: when || '' });
    }
    var sw = a.kids ? 'the child\'s social worker at the placing authority (out of hours: the emergency duty team)' : 'the local authority adult safeguarding team';

    if (a.danger) {
      raise(RED, 'Someone may still be at risk of serious harm.');
      add(now, 'Call 999 now if anyone is in danger or needs urgent medical help. Do this before anything else.');
    }
    add(now, 'Make sure everyone is safe, and get first aid or medical help for anyone who is hurt.');

    if (has('death')) {
      raise(RED, 'A person the service supports has died.');
      notifiable = true;
      add(now, 'Call 999. Don\'t move anything unless you are giving first aid, and keep the room and the records as they are.');
      add(tell, 'Police (via 999). They will involve the coroner.', 'Straight away');
      add(tell, a.kids ? 'Ofsted, the placing authority, the Secretary of State (if not the placing authority), the local authority where the home is, and the integrated care board (Regulation 40(1)); in a secure children\'s home, also the Prisons and Probation Ombudsman' : 'CQC (death notification) and the person\'s GP', 'Without delay');
      add(tell, a.kids ? 'Parents or those with parental responsibility, as agreed with the placing authority' : 'Next of kin, or the person named in their care plan, unless the police say otherwise', 'As soon as it is agreed who will tell them');
      add(after, 'Look after the other people who live there and the staff team. Offer a debrief and support, such as an employee assistance line.');
    }

    if (has('injury')) {
      var lv = a.injLevel;
      if (lv === 'hospital') raise(RED, 'A serious injury, or one needing hospital treatment.');
      else if (lv === 'medical') raise(AMBER, 'An injury that needed medical advice or treatment.');
      else raise(GREEN, lv === 'firstaid' ? 'A minor injury treated with first aid.' : 'An incident with no visible injury.');
      if (lv === 'hospital' && a.injWho === 'person') notifiable = true;
      if (a.injWho === 'person') {
        if (lv !== 'none') add(record, 'A body map showing where any marks or injuries are, with size and colour.');
        if (lv === 'hospital' || lv === 'medical') add(tell, a.kids ? 'The child\'s social worker and parents or those with parental responsibility, as agreed in the placement plan' : 'Family or next of kin, if the person agrees or it is in their best interests', 'Today');
      }
      if (a.injWho === 'worker') {
        add(after, 'RIDDOR: if the staff member is off work, or can\'t do their normal job, for more than 7 days, or has a "specified injury" such as a fracture, report it to the HSE (within 10 days for specified injuries, 15 days for over-7-day injuries).');
        add(record, 'The accident book entry for the staff member.');
      }
      if (a.injWho === 'visitor' && lv === 'hospital') add(after, 'RIDDOR: if a visitor was taken straight to hospital for treatment because of something to do with the service\'s work, report it to the HSE.');
      if (lv !== 'none') add(record, 'What first aid or treatment was given, by whom, and any advice from health professionals.');
    }

    if (has('abuse')) {
      raise(RED, 'A disclosure, allegation or concern about abuse or neglect.');
      notifiable = true;
      add(now, 'Listen calmly. Don\'t ask leading questions, don\'t investigate, and don\'t promise to keep it secret. Explain who you need to tell.');
      add(now, 'Keep any evidence safe. Don\'t wash clothes or bedding, or clean up, if a crime may have happened.');
      add(tell, a.kids ? 'The child\'s social worker, or children\'s social care where the home is' : 'The local authority adult safeguarding team (a Care Act section 42 referral)', 'Today, without delay');
      add(tell, 'Police, if a crime may have been committed', 'Without delay');
      if (!a.kids) add(now, 'Ask the person what they want to happen (Making Safeguarding Personal), unless that would put them or others at risk.');
      add(record, 'The person\'s exact words, in quotation marks, and what prompted them to tell you.');
    }

    if (has('staff')) {
      if (a.staffLevel === 'threshold') {
        raise(RED, 'An allegation that a member of staff may have harmed someone or may pose a risk.');
        notifiable = true;
        add(tell, a.kids ? 'The LADO (Local Authority Designated Officer)' : 'The local authority adult safeguarding team (people in a position of trust process)', a.kids ? 'Within one working day, and before any internal investigation' : 'Today');
        add(now, 'Don\'t tell the member of staff about the allegation, and don\'t start your own investigation, until the LADO or safeguarding team has agreed what happens next.');
        add(after, 'Consider whether the member of staff should be moved or suspended while it is looked into. Suspension is a neutral act, not a finding.');
        add(after, 'If someone is removed from regulated activity because they harmed or might harm someone, you have a legal duty to refer them to the DBS.');
      } else {
        raise(AMBER, 'A low-level concern about a member of staff.');
        add(tell, 'Your manager. ' + (a.kids ? 'If you are not sure it is low-level, ask the LADO for advice.' : 'If you are not sure, ask the safeguarding team for advice.'), 'Today');
        add(after, 'Record it with your service\'s low-level concerns process, so patterns can be spotted.');
      }
    }

    if (has('missing')) {
      if (a.missingNow === 'still') {
        raise(RED, 'Someone is still missing.');
        add(now, 'Follow your missing-person protocol and the person\'s risk assessment: search the building and grounds, and call the people and places they are known to go to.');
        add(tell, 'Police, as missing', a.missingRisk === 'yes' ? 'Straight away (call 999 if there is immediate risk)' : 'When your protocol says to, and straight away if you are worried');
        if (!a.kids) add(now, 'If the person has dementia, give the police their Herbert Protocol form if they have one.');
      } else {
        raise(a.missingRisk === 'yes' ? RED : AMBER, 'Someone went missing and has now come back.');
        add(now, 'Welcome them back warmly. Check they are well and not hurt, and give them food, a drink and somewhere to rest.');
        add(tell, 'Police, to let them know the person is back', 'Straight away');
        if (a.kids) add(after, 'The local authority should offer the child an independent return home interview within 72 hours of coming back.');
      }
      add(tell, a.kids ? 'The child\'s social worker (emergency duty team out of hours)' : 'Family or next of kin, as agreed in the care plan', 'Without delay');
      if (a.kids) notifiable = true;
      add(record, 'When they were last seen, what they were wearing, who you contacted and when, and the time they came back.');
      add(after, 'Review the missing-person risk assessment, and think about why they went and where they were.');
    }

    if (has('selfharm')) {
      if (a.shLevel === 'serious') { raise(RED, 'Self-harm needing medical treatment, or a suicide attempt.'); notifiable = true; }
      else if (a.shLevel === 'minor') raise(AMBER, 'Self-harm with a minor injury.');
      else raise(AMBER, 'Talk or thoughts of self-harm or suicide.');
      add(now, 'Stay with them if they are at risk. Calmly remove anything they could use to hurt themselves, if it is safe to do so.');
      add(now, 'For urgent mental health help, call NHS 111 and choose the mental health option, or 999 if their life is at risk.');
      add(tell, a.kids ? 'The child\'s social worker, and CAMHS or the GP as set out in their care plan' : 'Their GP or mental health team, as set out in their care plan', a.shLevel === 'talk' ? 'Today' : 'Without delay');
      add(after, 'Update the risk assessment and safety plan with the person. Agree how staff will check in with them.');
      add(record, 'What they said, in their own words, and what they did. Don\'t guess at reasons.');
    }

    if (has('restraint')) {
      if (a.rsHold === 'outside') raise(RED, 'A hold outside training, a floor or prone hold, or a hold that went on too long.');
      else raise(AMBER, 'A physical intervention was used.');
      add(now, 'Check the person and the staff involved for injuries, and record any on a body map.');
      if (a.kids) add(tell, 'The child\'s social worker, as agreed in the placement plan', 'Within 24 hours');
      if (a.kids) {
        add(record, 'The restraint record, written within 24 hours (Regulation 35 of the Children\'s Homes Regulations 2015): what led up to it, the hold used and for how long, who was involved, and any injuries.');
        add(after, 'Within 48 hours, the registered manager (or someone they authorise) speaks to the staff member who used the hold and signs the record. Within 5 days, they speak to the child about it and add that to the record (Regulation 35(3)).');
      } else {
        add(record, 'Why the restriction was necessary and proportionate, and how it fits the person\'s support plan and best interests (Mental Capacity Act 2005).');
        add(after, 'If the restraint was not planned, review the person\'s positive behaviour support plan, and consider whether a safeguarding referral is needed.');
      }
      add(after, 'Debrief the staff involved, and the person when they are ready.');
    }

    if (has('exploit')) {
      raise(RED, 'A concern about exploitation.');
      notifiable = true;
      add(tell, 'Police', 'Without delay (999 if they are in danger now)');
      add(tell, a.kids ? 'The child\'s social worker, and the local exploitation team if there is one' : 'The local authority adult safeguarding team', 'Today');
      add(now, 'Keep any evidence: don\'t delete messages, and note phone numbers, car registrations, names and places mentioned.');
      if (!a.kids) add(after, 'For financial abuse, contact the person\'s bank as well, with their consent or in their best interests.');
    }

    if (has('peer')) {
      if (a.peerLevel === 'serious') { raise(RED, 'Serious harm caused by another child or resident.'); notifiable = true; }
      else raise(AMBER, 'Harm caused by another child or resident.');
      add(now, 'Separate the people involved and make sure each has a member of staff with them.');
      add(tell, a.kids ? 'The social workers of both children' : 'The local authority adult safeguarding team, if someone was harmed or is at risk', 'Today');
      if (a.peerLevel === 'serious') add(tell, 'Police, if a crime may have been committed', 'Without delay');
      add(after, 'Review the risk assessments and plans of everyone involved, including how they share the space.');
    }

    if (has('police')) {
      raise(AMBER, a.policeType === 'arrest' ? 'The person we support was arrested, interviewed or charged.' : 'The police were involved.');
      // Children's homes: Reg 40(4)(b). Adult services: any incident reported to or investigated by the police, Reg 18(2)(f).
      notifiable = true;
      if (a.policeType === 'arrest') {
        add(now, a.kids ? 'Make sure the child has an appropriate adult and access to a solicitor.' : 'Check whether the person needs an appropriate adult because of their needs, and that they can get legal advice.');
        add(tell, a.kids ? 'The child\'s social worker (emergency duty team out of hours)' : 'Family or next of kin, if the person agrees', 'Without delay');
      } else if (a.policeType === 'victim') {
        add(now, 'Support the person to give their account to the police, and keep any evidence safe.');
        add(tell, a.kids ? 'The child\'s social worker' : 'The local authority adult safeguarding team, if they were harmed or are at risk', 'Today');
      }
      add(record, 'The police incident or crime reference number and the officers\' collar numbers.');
    }

    if (has('meds')) {
      if (a.medsHarm === 'harm') { raise(RED, 'A medication error that caused harm or needs treatment.'); notifiable = true; }
      else raise(AMBER, a.medsHarm === 'unknown' ? 'A medication error where no medical advice has been taken yet.' : 'A medication error with no harm expected.');
      if (a.medsHarm !== 'noharm') add(tell, a.kids ? 'The child\'s social worker, and parents or those with parental responsibility as agreed in the placement plan' : 'The person\'s GP, and family or next of kin if the person agrees or it is in their best interests', a.medsHarm === 'harm' ? 'Today' : 'Once you have medical advice');
      if (a.medsHarm === 'unknown') add(now, 'Get advice now from the GP, the pharmacist or NHS 111. Tell them exactly what was given, how much and when.');
      add(now, 'Watch the person closely for any change, and follow the advice you are given.');
      add(record, 'The medication, dose and time involved, the advice given and by whom, and the entry on the MAR chart.');
      if (!a.kids && a.medsHarm === 'harm') add(after, 'Duty of candour: if the person suffered moderate harm or worse, tell them (or their representative), apologise and explain in writing (CQC Regulation 20).');
      add(after, 'Check the medication competency of the staff involved before they give medication again.');
    }

    if (has('online')) {
      raise(AMBER, 'Online harm.');
      add(now, 'Don\'t copy, forward, save or screenshot any sexual images of anyone under 18, even to report them: that is a crime. Keep the device safe instead.');
      add(tell, a.kids ? 'The child\'s social worker, and the police if there was grooming, threats or sexual images' : 'Police, if there were threats, scams or sexual images; the adult safeguarding team if the person is at risk', 'Today');
      if (a.kids) add(after, 'A young person can use the Childline and IWF "Report Remove" service to get sexual images of themselves taken down. Reports of online grooming can also go to CEOP.');
    }

    if (has('aggression')) {
      raise(GREEN, 'Aggression or damage, with no injury.');
      add(after, 'Debrief with staff, and with the person when they are calm. Look for what led up to it.');
      add(after, 'Check whether the behaviour support plan or risk assessment needs updating.');
    }

    if (has('service')) {
      if (a.svcLevel === 'yes') { raise(RED, 'The service had to be evacuated, or is not safe to run right now.'); notifiable = true; }
      else raise(AMBER, 'A fire, flood, power cut or staffing problem.');
      add(now, 'Follow the fire procedure or the business continuity plan. Account for everyone.');
      add(tell, 'On-call manager', 'Straight away');
    }

    if (a.repeat) {
      if (level === GREEN) raise(AMBER, 'It is part of a pattern, which raises the rating.');
      else reasons.push([level, 'It is part of a pattern.']);
      add(after, 'Look at the pattern with your manager: when, where, who with, and what came before. Update the plan.');
    }

    // Always-on items.
    tell.unshift({ text: 'Your manager or on-call manager', when: level === RED ? 'Straight away, by phone' : level === AMBER ? 'Today, before the end of your shift' : 'At handover' });
    if (notifiable) add(tell, (a.kids ? 'Ofsted' : 'CQC') + ': this may need a formal notification. Use the Notification Decision Tool to check.', 'Without delay, if it is notifiable');
    add(record, 'Date, time and place, and who was there. Use roles or initials in free-text records.');
    add(record, 'What happened, in order: facts you saw and heard, with people\'s words in quotation marks. Keep opinion out, or label it clearly.');
    add(record, 'What you did, how the person responded, and how they are now.');
    add(record, 'Who you told, when, and what they said to do.');
    add(record, 'Your name, role, signature and the time you wrote it. Write it before the end of your shift.');
    add(after, 'Hand over to the next shift, so they know what has happened and what to look out for.');
    if (level > GREEN) add(after, 'Make sure the manager reviews the incident, and that any plans and risk assessments are updated.');

    var labels = TYPES.filter(function (t) { return has(t.id); }).map(function (t) { return t.label; });
    return { labels: labels, level: level, reasons: reasons, now: now, tell: tell, record: record, after: after, kids: a.kids, notifiable: notifiable };
  }

  function list(items, withWhen) {
    return '<ul class="ia-list">' + items.map(function (i) {
      return '<li>' + esc(i.text) + (withWhen && i.when ? ' <span class="ia-when">' + esc(i.when) + '</span>' : '') + '</li>';
    }).join('') + '</ul>';
  }

  function render(r) {
    var rt = RATING[r.level];
    var reasons = r.reasons.filter(function (x) { return x[0] === r.level; }).map(function (x) { return x[1]; });
    var others = r.reasons.filter(function (x) { return x[0] !== r.level; }).map(function (x) { return x[1]; });
    var d = new Date();
    var stamp = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + ' at ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    resultEl.innerHTML =
      '<h2 class="print-only">Incident assessment</h2>'
      + '<p class="print-only"><strong>Service:</strong> ' + (r.kids ? 'Children\'s service (Ofsted)' : 'Adult social care (CQC)') + '. <strong>What happened:</strong> ' + esc(r.labels.join('; ')) + '.</p>'
      + '<div class="tool-result ia-rating ' + (r.level === RED ? 'fail' : r.level === AMBER ? 'warn' : 'pass') + '">'
      + '<p class="ia-rating-label"><span class="rag rag-' + rt.cls + '"><span class="rag-dot"></span>' + esc(rt.name) + '</span></p>'
      + '<p>' + esc(rt.line) + '</p>'
      + '<p><strong>Why:</strong> ' + esc(reasons.join(' ')) + (others.length ? ' <span class="ia-also">Also: ' + esc(others.join(' ')) + '</span>' : '') + '</p>'
      + '</div>'
      + '<div class="ia-cols">'
      + '<section class="ia-box"><h3>Do now</h3>' + list(r.now) + '</section>'
      + '<section class="ia-box"><h3>Who to tell</h3>' + list(r.tell, true)
      + (r.notifiable ? '<p class="no-print"><a class="btn btn-outline btn-sm" href="/tools/notification-decision-tool/">Check the ' + (r.kids ? 'Ofsted' : 'CQC') + ' notification →</a></p>' : '')
      + '</section>'
      + '<section class="ia-box"><h3>What to record</h3>' + list(r.record) + '</section>'
      + '<section class="ia-box"><h3>Afterwards</h3>' + list(r.after) + '</section>'
      + '</div>'
      + '<div class="ia-sign print-only"><p>Assessed on ' + esc(stamp) + '</p>'
      + '<p>Incident reference: ______________________ &nbsp; Completed by (name and role): ______________________</p>'
      + '<p>Manager or on-call told at (time): __________ &nbsp; Manager\'s signature: ______________________</p></div>'
      + '<p class="ia-disclaimer">This is a prompt to help you think, not a decision. Your service\'s policies and your local safeguarding procedures come first. If you are unsure, choose the higher rating and ask your manager.</p>'
      + '<div class="tool-actions no-print"><button type="button" class="btn btn-primary" id="ia-print">Print this assessment</button>'
      + '<a class="btn btn-outline" href="/templates/incident-accident-form/">Incident/accident form template</a></div>';
    resultEl.hidden = false;
    document.getElementById('ia-print').addEventListener('click', function () { window.print(); });
    resultEl.focus();
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!ticked().length) {
      errorEl.hidden = false;
      typesEl.querySelector('input').focus();
      return;
    }
    render(assess());
  });
  form.addEventListener('reset', function () {
    setTimeout(function () { syncFollow(); resultEl.hidden = true; resultEl.innerHTML = ''; errorEl.hidden = true; }, 0);
  });

  window.SCKIncidentAssess = { assess: assess }; // for tests
})();
