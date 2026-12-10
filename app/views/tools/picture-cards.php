<div class="section pc-page">
  <div class="container">
    <h1>Picture Cards &amp; Visual Supports</h1>
    <?= view('partials/tool-privacy') ?>
    <p style="max-width:720px">Search hundreds of free picture cards, add the ones you need to <strong>your board</strong>, then print them as cut-out cards, a visual timetable, a Now/Next board or a choice board. You can change the words under any picture, for example to a person's name or the name of a place.</p>

    <div class="pc-layout">
      <section class="pc-library" aria-labelledby="pc-lib-h">
        <h2 id="pc-lib-h" class="visually-hidden">Card library</h2>
        <div class="form-row pc-search-row">
          <label for="pc-q">Search cards</label>
          <input type="search" id="pc-q" placeholder="e.g. drink, school, worried, bath" autocomplete="off" spellcheck="false">
        </div>
        <div class="pc-cats" id="pc-cats" role="group" aria-label="Card categories"></div>
        <p class="pc-count" id="pc-count" aria-live="polite"></p>
        <div class="pc-grid" id="pc-grid"></div>
        <noscript><p class="notice notice-warn">The picture cards need JavaScript turned on.</p></noscript>
      </section>

      <aside class="pc-board tool-panel" aria-labelledby="pc-board-h">
        <div class="pc-board-head">
          <h2 id="pc-board-h">Your board <span id="pc-board-n" class="pc-badge">0</span></h2>
          <button type="button" class="btn btn-outline btn-small" id="pc-clear">Clear</button>
        </div>
        <p class="pc-hint" id="pc-empty">Tap a card to add it here. The order here is the order cards print in.</p>
        <ol class="pc-board-list" id="pc-board"></ol>

        <div class="pc-print-opts">
          <div class="form-row">
            <label for="pc-layout">Print as</label>
            <select id="pc-layout">
              <option value="cards">Cut-out cards</option>
              <option value="timetable">Visual timetable</option>
              <option value="nownext">Now / Next board</option>
              <option value="choice">Choice board</option>
            </select>
          </div>
          <div class="form-row" id="pc-size-row">
            <label for="pc-size">Card size</label>
            <select id="pc-size">
              <option value="large">Large: 6 per page</option>
              <option value="medium" selected>Medium: 12 per page</option>
              <option value="small">Small: 20 per page</option>
            </select>
          </div>
          <div class="form-row" id="pc-orient-row" hidden>
            <label for="pc-orient">Timetable direction</label>
            <select id="pc-orient">
              <option value="down">Top to bottom</option>
              <option value="across">Left to right</option>
            </select>
          </div>
          <div class="form-row" id="pc-title-row" hidden>
            <label for="pc-title">Title (optional)</label>
            <input type="text" id="pc-title" maxlength="60" placeholder="e.g. My morning, I would like…" autocomplete="off">
          </div>
          <label class="check-row"><input type="checkbox" id="pc-words" checked> Show words under pictures</label>
          <label class="check-row"><input type="checkbox" id="pc-cutlines" checked> Show cutting lines</label>
          <div class="tool-actions">
            <button type="button" class="btn btn-primary" id="pc-print">Print</button>
            <button type="button" class="btn btn-outline" id="pc-preview">Preview</button>
          </div>
        </div>
      </aside>
    </div>

    <a href="#pc-board-h" class="pc-jump no-print" id="pc-jump" hidden>Your board: <span id="pc-jump-n">0</span> cards ↓</a>

    <div id="pc-print-area" class="pc-print-area" aria-hidden="true"></div>

    <dialog id="pc-preview-dlg" class="pc-dialog" aria-labelledby="pc-prev-h">
      <div class="pc-dialog-head">
        <h2 id="pc-prev-h">Print preview</h2>
        <button type="button" class="btn btn-outline btn-small" id="pc-prev-close">Close</button>
      </div>
      <div id="pc-preview-body" class="pc-preview-body"></div>
    </dialog>

    <div class="how-it-works">
      <h2>Using picture cards well</h2>
      <ul>
        <li><strong>Keep it consistent.</strong> Use the same picture for the same thing every time, across the whole team and in school if you can.</li>
        <li><strong>Pair the picture with words.</strong> Say the word as you show the card, and keep spoken language short and clear.</li>
        <li><strong>Go at the person's pace.</strong> Start with a few cards that matter to them (favourite drink, toilet, finished) and add more slowly.</li>
        <li><strong>Laminate and use Velcro</strong> for timetables and choice boards so cards can be moved, removed when done, and reused.</li>
        <li><strong>Follow the plan.</strong> If the person has a speech and language therapist or a communication plan, use cards the way that plan sets out.</li>
      </ul>
      <p class="small">These symbols are original artwork made for SocialCareKit. You are free to print and use them in care, education and family settings. SocialCareKit is not affiliated with PECS (the Picture Exchange Communication System), which is a trademark of Pyramid Educational Consultants. This tool provides printable visual supports only; it does not teach the PECS protocol.</p>
    </div>

    <?= view('partials/tool-footer', ['toolSlug' => 'picture-cards', 'lastReviewed' => '2026-12-10', 'related' => [
        ['title' => 'Visual Timer & Now/Next Board', 'url' => '/tools/visual-timer/', 'kind' => 'Tool'],
        ['title' => 'Body Map Recorder', 'url' => '/tools/body-map/', 'kind' => 'Tool'],
    ]]) ?>
  </div>
</div>
<script src="/assets/js/tools/picture-cards-data.js" defer></script>
<script src="/assets/js/tools/picture-cards.js" defer></script>
