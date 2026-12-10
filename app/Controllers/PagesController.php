<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Analytics;
use App\Core\DB;
use App\Core\Seo;
use App\Core\Settings;

final class PagesController
{
    public static function home(): void
    {
        $hero = Settings::json('hero_copy', [
            'heading' => 'Practical tools for people who do the real work of care',
            'lead'    => 'Free calculators, templates and plain-English guidance for the UK social care workforce — children\'s homes and adult services, Ofsted and CQC.',
        ]);
        $featured = Settings::json('featured_tools', [
            'sleep-in-pay-checker', 'holiday-accrual-calculator', 'notification-decision-tool',
            'acronym-decoder', 'training-matrix', 'body-map',
        ]);
        $tools = ToolsController::catalogue();
        $featuredTools = [];
        foreach ($featured as $slug) {
            if (isset($tools[$slug])) {
                $featuredTools[$slug] = $tools[$slug];
            }
        }

        $guides = DB::all("SELECT slug, title, summary FROM articles WHERE section = 'guides' AND status = 'published' ORDER BY published_at DESC LIMIT 3");
        $templateCount = (int) DB::val("SELECT COUNT(*) FROM templates WHERE status = 'published'");

        render('pages/home', [
            'hero' => $hero,
            'featuredTools' => $featuredTools,
            'guides' => $guides,
            'templateCount' => $templateCount,
        ], [
            'title' => 'SocialCareKit — free tools & templates for the UK social care workforce',
            'description' => 'Free interactive tools, downloadable templates and plain-English guides for children\'s homes and adult social care staff. Sleep-in pay checker, training matrix, body maps and more.',
            'schema' => [
                [
                    '@context' => 'https://schema.org',
                    '@type' => 'Organization',
                    'name' => 'SocialCareKit',
                    'url' => base_url('/'),
                    'logo' => base_url('/assets/img/favicon.svg'),
                ],
                [
                    '@context' => 'https://schema.org',
                    '@type' => 'WebSite',
                    'name' => 'SocialCareKit',
                    'url' => base_url('/'),
                    'potentialAction' => [
                        '@type' => 'SearchAction',
                        'target' => base_url('/search/?q={search_term_string}'),
                        'query-input' => 'required name=search_term_string',
                    ],
                ],
            ],
        ]);
    }

    public static function about(): void
    {
        render('pages/about', [], [
            'title' => 'About SocialCareKit',
            'description' => 'Why SocialCareKit exists: free, practical, plain-English resources built for frontline social care staff and registered managers across the UK.',
            'breadcrumbs' => [['Home', '/'], ['About', null]],
        ]);
    }

    public static function contact(): void
    {
        render('pages/contact', ['sent' => isset($_GET['sent'])], [
            'title' => 'Contact & feedback',
            'description' => 'Contact SocialCareKit with questions, feedback or suggestions for new tools and templates for the social care workforce.',
            'breadcrumbs' => [['Home', '/'], ['Contact', null]],
            'robots' => isset($_GET['sent']) ? 'noindex' : null,
        ]);
    }

    public static function reportError(): void
    {
        render('pages/report-error', [
            'sent' => isset($_GET['sent']),
            'tool' => (string) ($_GET['tool'] ?? ''),
        ], [
            'title' => 'Report an error in a tool',
            'description' => 'Spotted something wrong in one of our tools or templates? Tell us so we can fix it — accuracy matters in compliance tooling.',
            'breadcrumbs' => [['Home', '/'], ['Report an error', null]],
        ]);
    }

    public static function privacy(): void
    {
        render('pages/privacy', [], [
            'title' => 'Privacy policy',
            'description' => 'How SocialCareKit handles data: our interactive tools run entirely in your browser and nothing you type is sent to or stored on our servers.',
            'breadcrumbs' => [['Home', '/'], ['Privacy', null]],
        ]);
    }

    public static function terms(): void
    {
        render('pages/terms', [], [
            'title' => 'Terms of use',
            'description' => 'Terms of use for SocialCareKit tools and templates: free for use within your organisation, no resale, guidance not legal advice.',
            'breadcrumbs' => [['Home', '/'], ['Terms', null]],
        ]);
    }

    public static function disclaimer(): void
    {
        render('pages/disclaimer', [], [
            'title' => 'Disclaimer',
            'description' => 'SocialCareKit provides general guidance, not legal or clinical advice. We are not affiliated with Ofsted, the CQC, or Carol Gray / Social Stories™.',
            'breadcrumbs' => [['Home', '/'], ['Disclaimer', null]],
        ]);
    }

    public static function storyBuilder(): void
    {
        render('pages/story-builder', ['subscribed' => isset($_GET['subscribed'])], [
            'title' => 'Visual Story Builder — coming soon from SocialCareKit',
            'description' => 'A visual story builder for care teams: a template library, variable substitution and print-ready pages. Join the launch list.',
            'breadcrumbs' => [['Home', '/'], ['Story Builder', null]],
            'schema' => [Seo::faq([
                ['q' => 'What is the Visual Story Builder?', 'a' => 'A web app for care teams to build personalised visual stories: pick a template, substitute names, photos and settings, and print a ready-to-use booklet.'],
                ['q' => 'Is this Social Stories™?', 'a' => 'No. The product is not affiliated with or endorsed by Carol Gray or Social Stories™. We use the general term “visual stories” throughout.'],
                ['q' => 'How much will it cost?', 'a' => 'Pricing has not been announced yet. Join the launch list and we will email you when it opens.'],
            ])],
        ]);
    }

    public static function search(): void
    {
        $q = trim((string) ($_GET['q'] ?? ''));
        $results = [];
        if ($q !== '' && mb_strlen($q) >= 2) {
            $results = self::lookup($q, ['articles' => 15, 'templates' => 10, 'documents' => 8, 'acronyms' => 8, 'tools' => 10, 'cards' => 12]);
            Analytics::countSearch($q, count($results));
        }
        render('pages/search', ['q' => $q, 'results' => $results], [
            'title' => $q !== '' ? 'Search: ' . $q : 'Search',
            'robots' => 'noindex',
            'breadcrumbs' => [['Home', '/'], ['Search', null]],
        ]);
    }

    /** JSON suggestions for the header search box (typed-ahead, max 8). */
    public static function suggest(): void
    {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: public, max-age=300');
        $q = trim((string) ($_GET['q'] ?? ''));
        if (mb_strlen($q) < 2 || mb_strlen($q) > 80) {
            echo '[]';
            return;
        }
        $results = self::lookup($q, ['tools' => 3, 'articles' => 4, 'templates' => 3, 'cards' => 2, 'acronyms' => 2, 'documents' => 2], true);
        $out = [];
        foreach (array_slice($results, 0, 8) as $r) {
            $out[] = ['kind' => $r['kind'], 'title' => $r['title'], 'url' => $r['url']];
        }
        echo json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    /**
     * One search across every kind of content.
     * @param array<string,int> $limits per kind; kinds not listed are skipped
     * @param bool $titlesOnly match on titles/labels only (suggestions)
     * @return list<array{kind:string,title:string,url:string,snippet:string}>
     */
    private static function lookup(string $q, array $limits, bool $titlesOnly = false): array
    {
        $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $q) . '%';
        $prefix = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $q) . '%';
        $results = [];
        foreach ($limits as $kind => $limit) {
            $limit = max(1, min(50, (int) $limit));
            switch ($kind) {
                case 'tools':
                    foreach (ToolsController::catalogue() as $slug => $tool) {
                        $hay = $titlesOnly ? $tool['title'] : $tool['title'] . ' ' . $tool['blurb'];
                        if (stripos($hay, $q) !== false && $limit-- > 0) {
                            $results[] = ['kind' => 'Tool', 'title' => $tool['title'], 'url' => "/tools/$slug/", 'snippet' => $tool['blurb']];
                        }
                    }
                    break;
                case 'articles':
                    $rows = $titlesOnly
                        ? DB::all("SELECT slug, section, title, summary FROM articles WHERE status = 'published' AND title LIKE ? ORDER BY (title LIKE ?) DESC, title LIMIT $limit", [$like, $prefix])
                        : DB::all("SELECT slug, section, title, summary FROM articles
                             WHERE status = 'published' AND (MATCH(title, summary, body_html) AGAINST (?) OR title LIKE ?)
                             ORDER BY (title LIKE ?) DESC, MATCH(title, summary, body_html) AGAINST (?) DESC LIMIT $limit", [$q, $like, $like, $q]);
                    foreach ($rows as $a) {
                        $results[] = [
                            'kind' => $a['section'] === 'guides' ? 'Guide' : 'Your rights',
                            'title' => $a['title'],
                            'url' => '/' . $a['section'] . '/' . $a['slug'] . '/',
                            'snippet' => (string) $a['summary'],
                        ];
                    }
                    break;
                case 'templates':
                    $rows = $titlesOnly
                        ? DB::all("SELECT slug, title, description FROM templates WHERE status = 'published' AND title LIKE ? ORDER BY title LIMIT $limit", [$like])
                        : DB::all("SELECT slug, title, description FROM templates
                             WHERE status = 'published' AND (MATCH(title, description) AGAINST (?) OR title LIKE ?)
                             ORDER BY (title LIKE ?) DESC, MATCH(title, description) AGAINST (?) DESC LIMIT $limit", [$q, $like, $like, $q]);
                    foreach ($rows as $t) {
                        $results[] = ['kind' => 'Template', 'title' => $t['title'], 'url' => '/templates/' . $t['slug'] . '/', 'snippet' => (string) $t['description']];
                    }
                    break;
                case 'documents':
                    try {
                        $rows = DB::all("SELECT slug, title, description FROM documents WHERE status = 'published' AND (title LIKE ?"
                            . ($titlesOnly ? '' : ' OR description LIKE ?') . ") ORDER BY title LIMIT $limit",
                            $titlesOnly ? [$like] : [$like, $like]);
                    } catch (\Throwable) {
                        $rows = []; // documents table not migrated yet
                    }
                    foreach ($rows as $d) {
                        $results[] = ['kind' => 'Document', 'title' => $d['title'], 'url' => '/files/' . $d['slug'] . '/', 'snippet' => (string) $d['description']];
                    }
                    break;
                case 'acronyms':
                    foreach (DB::all(
                        "SELECT acronym, full_term, meaning FROM acronyms WHERE acronym LIKE ? OR full_term LIKE ? ORDER BY (acronym LIKE ?) DESC, acronym LIMIT $limit",
                        [$titlesOnly ? $prefix : $like, $like, $prefix]
                    ) as $ac) {
                        $results[] = [
                            'kind' => 'Acronym',
                            'title' => $ac['acronym'] . ' — ' . $ac['full_term'],
                            'url' => '/tools/acronym-decoder/?q=' . rawurlencode($ac['acronym']),
                            'snippet' => $ac['meaning'],
                        ];
                    }
                    break;
                case 'cards':
                    foreach (self::pictureCards() as $c) {
                        $hay = $c['label'] . ' ' . implode(' ', $c['tags'] ?? []);
                        if (stripos($titlesOnly ? $c['label'] : $hay, $q) !== false && $limit-- > 0) {
                            $results[] = [
                                'kind' => 'Picture card',
                                'title' => $c['label'],
                                'url' => '/tools/picture-cards/?q=' . rawurlencode($c['label']),
                                'snippet' => 'Printable picture card.',
                            ];
                        }
                    }
                    break;
            }
        }
        return $results;
    }

    /** Picture card labels and tags, read from the generated JS data file. */
    private static function pictureCards(): array
    {
        static $cards = null;
        if ($cards === null) {
            $raw = @file_get_contents(APP_ROOT . '/public/assets/js/tools/picture-cards-data.js') ?: '';
            $start = strpos($raw, '{');
            $end = strrpos($raw, '}');
            $data = ($start !== false && $end !== false) ? json_decode(substr($raw, $start, $end - $start + 1), true) : null;
            $cards = is_array($data['cards'] ?? null) ? $data['cards'] : [];
        }
        return $cards;
    }

    public static function saved(): void
    {
        render('pages/saved', [], [
            'title' => 'Saved',
            'description' => 'Guides, templates, tools and picture cards you have saved on this device.',
            'robots' => 'noindex',
            'breadcrumbs' => [['Home', '/'], ['Saved', null]],
        ]);
    }

    public static function health(): void
    {
        header('Content-Type: text/plain');
        try {
            DB::val('SELECT 1');
            echo 'ok';
        } catch (\Throwable) {
            http_response_code(500);
            echo 'db-error';
        }
    }
}
