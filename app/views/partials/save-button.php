<?php
/**
 * A "Save" toggle. Saved items live in the visitor's browser only (saved.js).
 * @var string $type  guide|rights|template|tool|document
 * @var string $id
 * @var string $title
 * @var string $url   site-relative URL
 */
?>
<button type="button" class="btn btn-outline btn-small save-btn no-print" data-save
  data-save-type="<?= e($type) ?>" data-save-id="<?= e($id) ?>"
  data-save-title="<?= e($title) ?>" data-save-url="<?= e($url) ?>" aria-pressed="false">
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
  <span class="save-label">Save</span>
</button>
