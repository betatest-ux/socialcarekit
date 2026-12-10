<?php
declare(strict_types=1);

/** HTML-escape. */
function e(?string $s): string
{
    return htmlspecialchars($s ?? '', ENT_QUOTES, 'UTF-8');
}

function config(string $key, mixed $default = null): mixed
{
    $parts = explode('.', $key);
    $val = APP_CONFIG;
    foreach ($parts as $p) {
        if (!is_array($val) || !array_key_exists($p, $val)) {
            return $default;
        }
        $val = $val[$p];
    }
    return $val;
}

function base_url(string $path = ''): string
{
    return rtrim(config('base_url', ''), '/') . '/' . ltrim($path, '/');
}

/** Current request path, normalised with a trailing slash for directories. */
function request_path(): string
{
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    return rawurldecode($path);
}

function redirect(string $to, int $code = 302): never
{
    header('Location: ' . $to, true, $code);
    exit;
}

function is_post(): bool
{
    return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
}

/** Render a view file into a string. */
function view(string $template, array $data = []): string
{
    extract($data, EXTR_SKIP);
    ob_start();
    require APP_ROOT . '/app/views/' . $template . '.php';
    return (string) ob_get_clean();
}

/**
 * Render a page inside the public layout and echo it.
 * $meta: title, description, canonical, robots, schema (array of JSON-LD),
 *        breadcrumbs (array of [label, url]), body_class, extra_head, section
 */
function render(string $template, array $data = [], array $meta = []): void
{
    $meta = App\Core\Seo::merge($meta);
    $content = view($template, $data + ['meta' => $meta]);
    echo view('layouts/base', ['content' => $content, 'meta' => $meta]);
}

function render_admin(string $template, array $data = [], array $meta = []): void
{
    $content = view($template, $data + ['meta' => $meta]);
    echo view('layouts/admin', ['content' => $content, 'meta' => $meta]);
}

/** Format a date for display, e.g. 14 July 2026. */
function format_date(?string $date): string
{
    if (!$date) {
        return '';
    }
    $ts = strtotime($date);
    return $ts ? date('j F Y', $ts) : '';
}

/** Small numbers as words for running text, e.g. 10 → "ten". */
function number_word(int $n): string
{
    $words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
        'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
    return $words[$n] ?? (string) $n;
}

function slugify(string $text): string
{
    $text = strtolower(trim($text));
    $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
    return trim($text, '-');
}

/** Constant-time HMAC token for signed links (unsubscribe etc.). */
function sign_token(string $data): string
{
    return hash_hmac('sha256', $data, config('app_key', 'insecure'));
}

function verify_token(string $data, string $token): bool
{
    return hash_equals(sign_token($data), $token);
}

function client_ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}

/** Session flash messages (admin panel). */
function flash_set(string $type, string $message): void
{
    App\Core\Auth::start();
    $_SESSION['flash'][] = ['type' => $type, 'message' => $message];
}

/** @return array<int, array{type: string, message: string}> */
function flash_pull(): array
{
    App\Core\Auth::start();
    $msgs = $_SESSION['flash'] ?? [];
    unset($_SESSION['flash']);
    return $msgs;
}

/**
 * Parse a guide quiz written in plain text:
 *
 *   Q: Question text
 *   - A wrong answer
 *   * The right answer
 *   > Optional explanation shown after answering
 *
 * Blank lines are ignored. Each question needs two to six answers and exactly one marked "*".
 *
 * @return array{questions: list<array{q:string, options:list<array{text:string, correct:bool}>, why:string}>, errors: list<string>}
 */
function quiz_parse(?string $text): array
{
    $questions = [];
    $errors = [];
    $cur = null;
    $finish = function () use (&$cur, &$questions, &$errors): void {
        if ($cur === null) {
            return;
        }
        $right = count(array_filter($cur['options'], fn ($o) => $o['correct']));
        if (count($cur['options']) < 2 || count($cur['options']) > 6) {
            $errors[] = "Question “{$cur['q']}” needs between 2 and 6 answers.";
        } elseif ($right !== 1) {
            $errors[] = "Question “{$cur['q']}” must have exactly one right answer marked with *.";
        } else {
            $questions[] = $cur;
        }
        $cur = null;
    };
    foreach (preg_split('/\R/u', (string) $text) ?: [] as $lineNo => $line) {
        $line = trim($line);
        if ($line === '') {
            continue;
        }
        if (preg_match('/^Q[:.]\s*(.+)$/iu', $line, $m)) {
            $finish();
            $cur = ['q' => $m[1], 'options' => [], 'why' => ''];
        } elseif ($cur !== null && preg_match('/^([*-])\s*(.+)$/u', $line, $m)) {
            $cur['options'][] = ['text' => $m[2], 'correct' => $m[1] === '*'];
        } elseif ($cur !== null && preg_match('/^>\s*(.+)$/u', $line, $m)) {
            $cur['why'] = trim($cur['why'] . ' ' . $m[1]);
        } else {
            $errors[] = 'Line ' . ($lineNo + 1) . ' was not understood: “' . mb_strimwidth($line, 0, 60, '…') . '”. Start lines with Q:, -, * or >.';
        }
    }
    $finish();
    return ['questions' => $questions, 'errors' => $errors];
}
