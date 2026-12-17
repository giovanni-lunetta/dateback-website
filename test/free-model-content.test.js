const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const htmlFiles = [
    'index.html',
    'install.html',
    'privacy-policy.html',
    'terms-of-service.html',
    'changelog.html'
];
const allHtmlFiles = [
    ...htmlFiles,
    'licenses.html'
];
const freeDownloadUrl = 'https://github.com/giovanni-lunetta/dateback-releases/releases/latest';
const donationUrl = 'https://www.buymeacoffee.com/giovannilunetta';
const primaryPages = [
    'index.html',
    'install.html',
    'changelog.html'
];
const appPackageJsonPath = path.resolve(root, '..', 'DateBack_App_Source', 'package.json');
const appPackageJson = fs.existsSync(appPackageJsonPath)
    ? JSON.parse(fs.readFileSync(appPackageJsonPath, 'utf8'))
    : null;
const currentAppVersion = appPackageJson?.version || '1.5.4';
const appProductionDependencies = appPackageJson?.dependencies
    ? Object.entries(appPackageJson.dependencies)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, range]) => [name, String(range).replace(/^\^/, '')])
    : [
        ['adm-zip', '0.5.17'],
        ['check-disk-space', '3.4.0'],
        ['electron-updater', '6.8.9'],
        ['glob', '13.0.6']
    ];

function read(file) {
    return fs.readFileSync(path.join(root, file), 'utf8');
}

function readBuffer(file) {
    return fs.readFileSync(path.join(root, file));
}

test('public pages use GitHub Releases for the free Mac download', () => {
    for (const file of htmlFiles) {
        const source = read(file);
        assert.equal(source.includes('buy.polar.sh'), false, `${file} must not link to Polar checkout`);
        assert.equal(source.includes('Buy &amp; Download for Mac'), false, `${file} must not describe a paid download CTA`);
        assert.ok(source.includes(freeDownloadUrl), `${file} should link to latest GitHub Releases download`);
    }
});

test('home page presents optional donation instead of purchase activation', () => {
    const source = read('index.html');

    assert.ok(source.includes(`v${currentAppVersion}`), 'home page should present the current release version');
    assert.ok(source.includes(`v${currentAppVersion} release notes`), 'home page should link current release notes');
    assert.ok(source.includes(donationUrl), 'home page should include the Buy Me A Coffee support link');
    assert.equal(source.includes('cdn.buymeacoffee.com'), false, 'home page should not load external BMC button image');
    assert.equal(source.includes('$1.99'), false);
    assert.equal(source.includes('license key'), false);
    assert.equal(source.includes('Activate License'), false);
    assert.equal(source.includes('Secure payment via Polar.sh'), false);
});

test('public pages preserve the no-tracking promise', () => {
    for (const file of htmlFiles) {
        const source = read(file);
        assert.equal(source.includes('googletagmanager.com'), false, `${file} must not load Google Tag Manager`);
        assert.equal(source.includes('google-analytics.com'), false, `${file} must not load Google Analytics`);
        assert.equal(source.includes('gtag('), false, `${file} must not include Google Analytics gtag calls`);
    }
});

test('public pages rely on normal Buy Me A Coffee links instead of the widget script', () => {
    for (const file of htmlFiles) {
        const source = read(file);
        assert.equal(source.includes('cdnjs.buymeacoffee.com'), false, `${file} must not load the Buy Me A Coffee widget`);
        assert.equal(source.includes('data-name="BMC-Widget"'), false, `${file} must not include the Buy Me A Coffee widget markup`);
    }
});

test('legal pages describe free app and optional external donations', () => {
    const terms = read('terms-of-service.html');
    const privacy = read('privacy-policy.html');

    assert.equal(terms.includes('Polar.sh'), false);
    assert.equal(privacy.includes('Polar.sh'), false);
    assert.ok(terms.includes('Last Updated:</strong> May 14, 2026'));
    assert.ok(privacy.includes('Last Updated:</strong> May 14, 2026'));
    assert.ok(terms.includes('DateBack is provided as a free download'));
    assert.ok(terms.includes('Optional donations'));
    assert.ok(privacy.includes('does not require a license key, account, purchase, or in-app activation'));
    assert.ok(privacy.includes('Buy Me A Coffee'));
    assert.ok(privacy.includes('European Economic Area'));
});

test('install page reflects current multi-platform release guidance', () => {
    const source = read('install.html');

    assert.ok(source.includes('-arm64.dmg'));
    assert.ok(source.includes('-x64.dmg'));
    assert.ok(source.includes('-x64-win.exe'));
    assert.equal(source.includes('about 80 MB'), false);
});

test('public changelog uses neutral copy for retired paid-model details', () => {
    const source = read('changelog.html');

    assert.equal(source.includes('14-day money-back guarantee'), false);
    assert.equal(source.includes('licensing QA mode'), false);
});

test('Netlify launch headers include HSTS while preserving documented CSP', () => {
    const source = read('netlify.toml');

    assert.match(source, /Strict-Transport-Security\s*=\s*"max-age=31536000; includeSubDomains; preload"/);
    assert.match(source, /Cross-Origin-Opener-Policy\s*=\s*"same-origin"/);
    assert.match(source, /Cross-Origin-Resource-Policy\s*=\s*"same-origin"/);
    assert.ok(source.includes('Content-Security-Policy = """'));
    assert.ok(source.includes("# Content Security Policy (CSP)"));
    assert.ok(source.includes("object-src 'none';"));
    assert.ok(source.includes("upgrade-insecure-requests;"));
    assert.ok(source.includes("img-src 'self' data:;"));
    assert.equal(source.includes('cdn.buymeacoffee.com'), false);
    assert.equal(source.includes("img-src 'self' data: https:;"), false);
});

test('redirects canonicalize www dateback domain to apex HTTPS', () => {
    const source = read('_redirects');

    assert.ok(
        source.includes('https://www.dateback.app/* https://dateback.app/:splat 301!'),
        'www DateBack HTTPS requests should permanently redirect to the apex domain'
    );
    assert.ok(
        source.includes('http://savemymemories.app/* https://dateback.app/:splat 301!'),
        'savemymemories.app HTTP requests should permanently redirect to dateback.app HTTPS'
    );
    assert.ok(
        source.includes('http://www.savemymemories.app/* https://dateback.app/:splat 301!'),
        'www.savemymemories.app HTTP requests should permanently redirect to dateback.app HTTPS'
    );
});

test('CSS exposes legacy variable aliases used by website components', () => {
    const source = read('dateback.css');

    for (const variable of [
        '--text-primary',
        '--text-secondary',
        '--accent-blue',
        '--accent-green',
        '--bg-section'
    ]) {
        assert.match(source, new RegExp(`${variable}:\\s*var\\(--`), `${variable} should map to an existing design token`);
    }
});

test('contact form fields have a visible scoped focus treatment', () => {
    const source = read('dateback.css');

    assert.match(source, /\.contact-modal\s+\.form-group\s+(?:input|textarea):focus-visible/);
    assert.match(source, /box-shadow:\s*0 0 0 3px rgba\(136,\s*189,\s*242,\s*0\.28\)/);
});

test('non-submit buttons declare explicit button type', () => {
    for (const file of allHtmlFiles) {
        const source = read(file);
        const matches = source.match(/<button\b(?![^>]*type=)[^>]*>/g) || [];

        assert.deepEqual(matches, [], `${file} should not include buttons without explicit type`);
    }
});

test('public pages load the current website CSS and JS assets', () => {
    for (const file of allHtmlFiles) {
        const source = read(file);
        assert.ok(source.includes('<link rel="stylesheet" href="dateback.css">'), `${file} should load dateback.css`);
        assert.ok(source.includes('<script src="dateback.js" defer></script>'), `${file} should load dateback.js`);
        assert.equal(source.includes('styles.css'), false, `${file} should not load old styles.css`);
        assert.equal(source.includes('script.js'), false, `${file} should not load old script.js`);
    }
});

test('all referenced redesign assets are present for deploy', () => {
    const required = [
        'dateback.css',
        'dateback.js',
        'images/app_home.webp',
        'images/app_opening.webp',
        'images/app_processing_complete.webp',
        'images/overlay.webp'
    ];

    for (const file of required) {
        const absolute = path.join(root, file);
        assert.ok(fs.existsSync(absolute), `${file} should exist for Netlify deploy`);
        assert.equal(fs.statSync(absolute).size > 0, true, `${file} should not be empty`);
    }

    assert.equal(fs.existsSync(path.join(root, 'images/overlay.png')), false, 'overlay.png should be renamed to overlay.webp');

    const index = read('index.html');
    for (const file of required) {
        assert.ok(index.includes(file), `index.html should reference ${file}`);
    }
});

test('strict CSP pages do not rely on inline styles', () => {
    for (const file of allHtmlFiles) {
        const source = read(file);
        assert.equal(/<style[\s>]/i.test(source), false, `${file} should not include inline <style> blocks`);
        assert.equal(/\sstyle="/i.test(source), false, `${file} should not include inline style attributes`);
    }
});

test('public copy does not overstate offline behavior', () => {
    for (const file of htmlFiles) {
        const source = read(file);
        assert.equal(source.includes('No Internet Required'), false, `${file} should not make absolute offline claims`);
        assert.equal(source.includes('No data collection. Ever.'), false, `${file} should not make absolute no-data-collection claims`);
    }
    assert.ok(read('privacy-policy.html').includes('Some Snapchat exports include media links'));
});

test('primary pages expose a main content landmark target', () => {
    for (const file of primaryPages) {
        const source = read(file);

        assert.match(source, /<main\b[^>]*id="main-content"/, `${file} should include <main id="main-content">`);
        assert.match(source, /<\/main>/, `${file} should close the main landmark before footer content`);
    }
});

test('website license references DateBack rather than stale app names', () => {
    const source = read('LICENSE');

    assert.ok(source.includes('The DateBack application'));
    assert.equal(source.includes('MemSavr'), false);
});

test('README points public app distribution copy at the public GitHub repo', () => {
    const source = read('README.md');

    assert.equal(source.includes('App Repository:** Private'), false);
    assert.equal(source.includes('App Repository: Private'), false);
    assert.ok(source.includes('https://github.com/giovanni-lunetta/dateback-releases'));
    assert.ok(source.includes('Latest desktop release'));
});

test('public hygiene ignores generated and local-only files while keeping bundled source archives', () => {
    const source = read('.gitignore');

    for (const pattern of [
        '*.zip',
        '!licenses/ffmpeg-source.zip',
        '*.dmg',
        '*.pkg',
        '*.sqlite',
        '*.csv',
        '*.har',
        '*.webarchive',
        '*.tmp',
        '*.bak',
        '*.orig',
        'coverage/',
        '.env*',
        'docs/archive/',
        '*.private.md'
    ]) {
        assert.match(source, new RegExp(`^${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
    }
});

test('repo-local website docs avoid personal local filesystem paths', () => {
    const source = read('docs/MOBILE_TESTING_LOCAL_WEBSITE.md');

    assert.equal(source.includes('/Users/'), false);
    assert.equal(source.includes('DateBack_Business'), false);
    assert.equal(source.includes('Business Ideas'), false);
});

test('public example image does not expose obvious EXIF device metadata', () => {
    const bytes = readBuffer('images/example-lexi-2025.jpg');
    const latin1 = bytes.toString('latin1');

    for (const marker of [
        'Exif',
        'Apple',
        'iPhone',
        '18.6.2',
        '2025:08:30 11:20:05'
    ]) {
        assert.equal(latin1.includes(marker), false, `example-lexi-2025.jpg should not include ${marker}`);
    }
});

test('website open source license page matches current app production dependencies', () => {
    const source = read('licenses.html');

    for (const [name, version] of appProductionDependencies) {
        assert.match(source, new RegExp(`<td>${name}</td>\\s*<td>${version}</td>`));
    }

    assert.equal(source.includes('<td>dotenv</td>'), false, 'dotenv is dev-only and should not be listed as production');
    assert.equal(source.includes('<td>0.5.16</td>'), false, 'adm-zip version should not be stale');
    assert.equal(source.includes('<td>13.0.0</td>'), false, 'glob version should not be stale');
    assert.match(source, /<td>Pillow<\/td>\s*<td>12\.3\.0<\/td>/);
    assert.match(source, /<td>piexif<\/td>\s*<td>1\.1\.3<\/td>/);
    assert.ok(fs.existsSync(path.join(root, 'licenses', 'LGPL-2.1.txt')));
    assert.ok(fs.existsSync(path.join(root, 'licenses', 'GPL-2.0.txt')));
    assert.ok(fs.existsSync(path.join(root, 'licenses', 'APACHE-2.0.txt')));
    assert.ok(fs.existsSync(path.join(root, 'licenses', 'PYTHON-PSF-LICENSE.txt')));
    assert.ok(fs.existsSync(path.join(root, 'licenses', 'PILLOW-HPND-LICENSE.txt')));
    assert.ok(source.includes('LGPL-2.1.txt'));
    assert.ok(source.includes('APACHE-2.0.txt'));
    assert.ok(source.includes('PYTHON-PSF-LICENSE.txt'));
    assert.ok(source.includes('PILLOW-HPND-LICENSE.txt'));
});

test('all public HTML pages declare 1200 by 630 social image metadata', () => {
    for (const file of allHtmlFiles) {
        const source = read(file);

        assert.match(source, /<meta property="og:image" content="https:\/\/dateback\.app\/images\/og-image\.jpg">/);
        assert.match(source, /<meta property="og:image:width" content="1200">/, `${file} should declare OG width`);
        assert.match(source, /<meta property="og:image:height" content="630">/, `${file} should declare OG height`);
        assert.match(source, /<meta property="og:image:alt" content="[^"]+">/, `${file} should declare og:image:alt`);
        assert.match(source, /<meta name="twitter:card" content="summary_large_image">/, `${file} should declare twitter:card`);
        assert.match(source, /<meta name="twitter:title" content="[^"]+">/, `${file} should declare twitter:title`);
        assert.match(source, /<meta name="twitter:description" content="[^"]+">/, `${file} should declare twitter:description`);
        assert.match(source, /<meta name="twitter:image" content="https:\/\/dateback\.app\/images\/og-image\.jpg">/, `${file} should declare twitter:image`);
    }
});

test('sitemap includes current public pages and release freshness', () => {
    const source = read('sitemap.xml');
    assert.ok(source.includes('<loc>https://dateback.app/licenses.html</loc>'));
    assert.ok(source.includes('<lastmod>2026-12-16</lastmod>'));
});

test('sitemap orders higher-priority pages before lower-priority pages', () => {
    const source = read('sitemap.xml');
    const priorities = [...source.matchAll(/<url>[\s\S]*?<priority>([0-9.]+)<\/priority>[\s\S]*?<\/url>/g)]
        .map((match) => Number(match[1]));

    assert.ok(priorities.length > 0, 'sitemap should include priority values');
    for (let index = 1; index < priorities.length; index += 1) {
        assert.ok(
            priorities[index - 1] >= priorities[index],
            `priority ${priorities[index - 1]} should be >= following priority ${priorities[index]}`
        );
    }
});

test('legacy public assets with private-path screenshots are not tracked', () => {
    const tracked = require('node:child_process')
        .execFileSync('git', ['ls-files', 'styles.css', 'script.js', 'images/archive/legacy_app_screenshots'], { cwd: root, encoding: 'utf8' })
        .trim()
        .split('\n')
        .filter(Boolean);

    assert.deepEqual(tracked, []);
});

test('dead tweaks editor code and unused font families are removed', () => {
    const js = read('dateback.js');
    const css = read('dateback.css');

    assert.equal(js.includes('EDITMODE'), false, 'dateback.js should not contain EDITMODE editor hooks');
    assert.equal(js.includes('postMessage'), false, 'dateback.js should not contain postMessage editor hooks');
    assert.equal(css.includes('.tweaks-panel'), false, 'dateback.css should not contain dead tweaks styles');

    for (const file of allHtmlFiles) {
        const html = read(file);
        assert.equal(html.includes('Bricolage+Grotesque'), false, `${file} should not load unused Bricolage Grotesque`);
        assert.equal(html.includes('Plus+Jakarta+Sans'), false, `${file} should not load unused Plus Jakarta Sans`);
        assert.ok(html.includes('600'), `${file} should load DM Sans weight 600`);
    }
});

test('accessibility: mobile menus include Support, main targets focusable, carousel and contact modal hardened', () => {
    for (const file of allHtmlFiles) {
        const html = read(file);
        const mobileMenu = html.match(/<div class="nav-mobile-menu">[\s\S]*?<\/div>/)?.[0] || '';
        assert.ok(mobileMenu.includes('Support'), `${file} mobile menu should include Support link`);
        assert.match(html, /<main\b[^>]*id="main-content"[^>]*tabindex="-1"/, `${file} main landmark should be programmatically focusable`);
    }

    const index = read('index.html');
    assert.match(index, /<button type="button" class="ss-dot active"[^>]*aria-label=/, 'carousel dots should be labeled buttons');
    assert.match(index, /<button type="button" class="export-step-img-btn"/, 'lightbox triggers should be keyboard-accessible buttons');
    assert.match(index, /id="contact-name"[^>]*autocomplete="name"[^>]*maxlength="/);
    assert.match(index, /id="contact-email"[^>]*autocomplete="email"[^>]*maxlength="/);
    assert.match(index, /id="contact-message"[^>]*maxlength="/);
});
