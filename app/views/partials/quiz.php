<?php
/**
 * Self-check quiz at the end of a guide. Marked in the browser; nothing is sent or stored.
 * @var array $article
 */
$questions = quiz_parse($article['quiz'] ?? null)['questions'];
if (!$questions) {
    return;
}
?>
<section class="quiz" id="quiz" data-quiz data-title="<?= e($article['title']) ?>" aria-labelledby="quiz-h">
  <h2 id="quiz-h">Check your understanding</h2>
  <p class="quiz-intro"><?= count($questions) ?> quick questions on this guide. Your answers are marked on your device and nothing is sent anywhere. You can print your result to take to supervision.</p>
  <form class="quiz-form" novalidate>
    <?php foreach ($questions as $i => $q):
        // Stable shuffle, so the right answer isn't always in the same place.
        usort($q['options'], fn ($x, $y) => crc32($q['q'] . $x['text']) <=> crc32($q['q'] . $y['text']));
        $right = array_search(true, array_column($q['options'], 'correct'), true); ?>
    <fieldset class="quiz-q" data-answer="<?= (int) $right ?>">
      <legend><span class="quiz-n"><?= $i + 1 ?>.</span> <?= e($q['q']) ?></legend>
      <?php foreach ($q['options'] as $j => $o): ?>
      <label class="radio-row quiz-opt"><input type="radio" name="q<?= $i ?>" value="<?= $j ?>"> <span><?= e($o['text']) ?></span></label>
      <?php endforeach; ?>
      <p class="quiz-feedback" hidden></p>
      <?php if ($q['why'] !== ''): ?><p class="quiz-why" hidden><?= e($q['why']) ?></p><?php endif; ?>
    </fieldset>
    <?php endforeach; ?>
    <div class="tool-actions no-print">
      <button type="submit" class="btn btn-primary">Check my answers</button>
    </div>
  </form>
  <div class="quiz-result" hidden tabindex="-1" aria-live="polite"></div>
  <noscript><p class="notice notice-warn">The quiz needs JavaScript turned on to mark your answers.</p></noscript>
</section>
<script src="/assets/js/quiz.js" defer></script>
