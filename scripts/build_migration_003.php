<?php
/**
 * Build database/migrations/003-content-quizzes.sql from database/seed-content/.
 * Run locally: php scripts/build_migration_003.php
 *
 * The migration, run once on an existing installation:
 *  - adds the articles.quiz column;
 *  - adds quizzes to existing published guides, without touching any quiz already edited in the admin panel;
 *  - imports new articles (seed files marked "status": "draft") as DRAFTS, skipping any slug that already exists.
 */
declare(strict_types=1);

$root = dirname(__DIR__);

function q(?string $s): string
{
    if ($s === null) {
        return 'NULL';
    }
    return "'" . str_replace(["\\", "'"], ["\\\\", "\\'"], $s) . "'";
}

$out = [];
$out[] = '-- Migration 003: guide quizzes and new draft articles (generated ' . date('Y-m-d') . ' by scripts/build_migration_003.php)';
$out[] = '-- Run once on existing installations, after 002. New installs get the column from schema.sql and the content from seed.sql.';
$out[] = '-- New articles are imported as drafts: review and publish them in Admin > Content.';
$out[] = '';
$out[] = 'SET NAMES utf8mb4;';
$out[] = '';
$out[] = 'ALTER TABLE articles ADD COLUMN quiz TEXT DEFAULT NULL AFTER body_html;';
$out[] = '';

$reviewDue = date('Y-m-d', strtotime('+12 months'));
$drafts = 0;
$quizzes = 0;
foreach (['guides', 'rights'] as $section) {
    foreach (glob("$root/database/seed-content/$section/*.json") ?: [] as $file) {
        $a = json_decode((string) file_get_contents($file), true);
        if (!$a) {
            fwrite(STDERR, "Skipping unparsable $file\n");
            continue;
        }
        $quiz = isset($a['quiz']) && trim((string) $a['quiz']) !== '' ? (string) $a['quiz'] : null;
        if (($a['status'] ?? 'published') === 'draft') {
            $out[] = sprintf(
                "INSERT IGNORE INTO articles (slug, section, title, meta_description, summary, key_legislation, body_html, quiz, status, review_due, published_at) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'draft', %s, NULL);",
                q($a['slug']),
                q($section),
                q($a['title']),
                q($a['meta_description']),
                q($a['summary']),
                q(json_encode($a['key_legislation'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)),
                q($a['body_html']),
                $quiz === null ? 'NULL' : q($quiz),
                q($reviewDue)
            );
            $drafts++;
        } elseif ($quiz !== null) {
            $out[] = sprintf(
                "UPDATE articles SET quiz = %s WHERE section = %s AND slug = %s AND (quiz IS NULL OR quiz = '');",
                q($quiz),
                q($section),
                q($a['slug'])
            );
            $quizzes++;
        }
    }
}
$out[] = '';

file_put_contents("$root/database/migrations/003-content-quizzes.sql", implode("\n", $out));
echo "Wrote database/migrations/003-content-quizzes.sql ($drafts draft articles, $quizzes quiz updates)\n";
