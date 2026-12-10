<div class="section">
  <div class="container">
    <h1>Incident Assessor</h1>
    <?= view('partials/tool-privacy') ?>
    <p class="no-print" style="max-width:720px">Answer a few questions about something that has just happened. You'll get a <strong>severity rating</strong>, what to do now, <strong>who to tell</strong> and by when, and <strong>what to record</strong>. Don't type names or other details that could identify anyone: you don't need them.</p>

    <div class="notice notice-danger no-print" role="note">
      <p><strong>If anyone is in danger right now, or needs urgent medical help, call 999 first.</strong> Come back to this tool once everyone is safe.</p>
    </div>

    <form class="tool-panel ia-form no-print" id="ia-form" novalidate>
      <fieldset class="ia-q">
        <legend>1. What kind of service is this?</legend>
        <label class="radio-row"><input type="radio" name="setting" value="children" checked> Children's home or other Ofsted-registered children's service</label>
        <label class="radio-row"><input type="radio" name="setting" value="adults"> Adult social care (CQC-registered: care home, supported living, home care)</label>
      </fieldset>

      <fieldset class="ia-q">
        <legend>2. Is anyone still at risk of serious harm right now?</legend>
        <label class="radio-row"><input type="radio" name="danger" value="no" checked> No, everyone is safe for now</label>
        <label class="radio-row"><input type="radio" name="danger" value="yes"> Yes, or I'm not sure</label>
      </fieldset>

      <fieldset class="ia-q">
        <legend>3. What happened? Tick everything that applies.</legend>
        <div class="ia-checks" id="ia-types"></div>
      </fieldset>

      <div id="ia-follow"></div>

      <fieldset class="ia-q">
        <legend>Has something similar happened before with the same person?</legend>
        <label class="radio-row"><input type="radio" name="repeat" value="no" checked> No, or not that I know of</label>
        <label class="radio-row"><input type="radio" name="repeat" value="yes"> Yes, it's part of a pattern</label>
      </fieldset>

      <div class="tool-actions">
        <button type="submit" class="btn btn-primary">Assess this incident</button>
        <button type="reset" class="btn btn-ghost btn-sm" id="ia-reset">Start again</button>
      </div>
      <p class="ia-error notice notice-warn" id="ia-error" hidden>Tick at least one thing that happened in question 3.</p>
    </form>

    <div id="ia-result" class="ia-result" hidden tabindex="-1" aria-live="polite"></div>

    <section class="how-it-works">
      <h2>How the rating works</h2>
      <ul>
        <li><span class="rag rag-red"><span class="rag-dot"></span>Red</span> means act now: someone has been seriously harmed or is still at risk, there is an allegation of abuse, or the law expects you to tell someone outside the service without delay.</li>
        <li><span class="rag rag-amber"><span class="rag-dot"></span>Amber</span> means a manager needs to know today and others may need telling. The incident needs a proper review and probably a plan update.</li>
        <li><span class="rag rag-green"><span class="rag-dot"></span>Green</span> means low harm. Record it, share it at handover and watch for patterns.</li>
      </ul>
      <p>The highest rating triggered by any answer wins. A repeated pattern moves a green incident up to amber. If you're unsure between two ratings, use the higher one.</p>
      <p><strong>This tool is a prompt, not a decision-maker.</strong> It follows the general shape of the Children's Homes (England) Regulations 2015, Working Together to Safeguard Children, the Care Act 2014 and the CQC registration regulations, but your service's own safeguarding, missing-person and incident policies, and your local safeguarding partnership's procedures, come first. Always tell your manager or on-call.</p>
    </section>

    <?= view('partials/tool-footer', [
        'toolSlug' => 'incident-assessor',
        'lastReviewed' => '2026-12-10',
        'related' => [
            ['title' => 'Notification Decision Tool', 'url' => '/tools/notification-decision-tool/', 'kind' => 'Tool'],
            ['title' => 'Body Map', 'url' => '/tools/body-map/', 'kind' => 'Tool'],
            ['title' => 'Incident/Accident Form', 'url' => '/templates/incident-accident-form/', 'kind' => 'Template'],
        ],
    ]) ?>
  </div>
</div>
<script src="/assets/js/tools/incident-assessor.js" defer></script>
