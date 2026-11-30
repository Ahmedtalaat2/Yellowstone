"""Turns the running Next.js site into a static copy for GitHub Pages.

Usage: python3 scripts/static/export.py <out-dir>   (site must be running on SITE_SERVER, default http://localhost:3000)

Every page from the sitemap becomes one flat .html file (projects.html, project-<slug>.html, en-...).
Images are copied to media/, styles to assets/site.css, and assets/site.js replaces the server parts
(filters, dropdowns, and forms that send the request to WhatsApp).
"""
import os, re, sys, shutil, urllib.parse, urllib.request, urllib.error

B = os.environ.get('SITE_SERVER', 'http://localhost:3000')
# public address of the static copy, used for share previews (WhatsApp, Facebook, X)
PUBLIC = os.environ.get('PUBLIC_URL', 'https://ahmedtalaat2.github.io/Yellowstone').rstrip('/')
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out-static'
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(OUT, 'media'), exist_ok=True)
os.makedirs(os.path.join(OUT, 'assets'), exist_ok=True)


def get(p, ok404=False):
    try:
        return urllib.request.urlopen(B + p).read().decode()
    except urllib.error.HTTPError as e:
        if ok404 and e.code == 404:
            return e.read().decode()
        raise


PLURAL = {'projects': 'project', 'blog': 'post', 'areas': 'area', 'developers': 'developer', 'properties': 'property'}


def fname(path):
    path = urllib.parse.unquote(path.split('?')[0].split('#')[0])
    if path in ('', '/'):
        return 'index.html'
    parts = [p for p in path.split('/') if p]
    if parts and parts[0] == 'en':
        rest = '/' + '/'.join(parts[1:])
        return 'en.html' if rest == '/' else 'en-' + fname(rest)
    if len(parts) == 1:
        return parts[0] + '.html'
    return PLURAL.get(parts[0], parts[0]) + '-' + parts[1] + '.html'


sm = get('/sitemap.xml')
paths = [urllib.parse.unquote(urllib.parse.urlparse(u).path) or '/' for u in re.findall(r'<loc>(.*?)</loc>', sm)]
paths = list(dict.fromkeys(['/', '/en'] + paths))

# styles: Next's CSS in one file, fonts from Google Fonts
home = get('/')
css = ''
for href in re.findall(r'href="(/_next/static/[^"]+\.css)"', home):
    css += get(href) + '\n'
css = re.sub(r'@font-face\s*{[^}]*}', '', css)
css += "\n:root,html{--font-ar:'IBM Plex Sans Arabic',system-ui,sans-serif!important;--font-latin:'Cormorant Garamond',Georgia,serif!important}\n.form-ok{padding:16px;border-radius:12px;background:#F6F3EE;line-height:1.7}\n"
open(os.path.join(OUT, 'assets', 'site.css'), 'w').write(css)
shutil.copy(os.path.join(HERE, 'site.js'), os.path.join(OUT, 'assets', 'site.js'))
HEAD = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
        '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">'
        '<link rel="stylesheet" href="assets/site.css">')

imgs = set()
try:  # default share image: the home page photo from the site settings
    import json
    _hero = json.load(open(os.path.join(HERE, '..', '..', 'content', 'settings.json'))).get('heroImage')
except Exception:
    _hero = None
DEFAULT_IMG = PUBLIC + '/media/' + urllib.parse.quote(_hero) if _hero else ''
if _hero:
    imgs.add('/api/media/file/' + urllib.parse.quote(_hero))


def share_tags(html, f):
    """Point share-preview images at the static copy and make sure every page has one."""
    def meta(m):
        name = m.group(2)
        imgs.add('/api/media/file/' + name)
        return m.group(1) + PUBLIC + '/media/' + name + '"'
    html = re.sub(r'(<meta (?:property|name)="(?:og|twitter):image" content=")[^"]*?/api/media/file/([^"]+)"', meta, html)
    extra = '<meta property="og:url" content="' + PUBLIC + '/' + urllib.parse.quote(f) + '"/>'
    if 'og:image' not in html and DEFAULT_IMG:
        extra += '<meta property="og:image" content="' + DEFAULT_IMG + '"/><meta name="twitter:image" content="' + DEFAULT_IMG + '"/>'
    if 'og:title' not in html:
        t = re.search(r'<title>(.*?)</title>', html, re.S)
        if t:
            extra += '<meta property="og:title" content="' + t.group(1) + '"/>'
    return html.replace('</head>', extra + '</head>', 1)


def fix(html, f='index.html'):
    html = share_tags(html, f)
    html = re.sub(r'<script\b(?![^>]*application/ld\+json)[^>]*>.*?</script>', '', html, flags=re.S)
    html = re.sub(r'<link[^>]*rel="(stylesheet|preload|modulepreload|icon|canonical|alternate)"[^>]*/?>', '', html)
    html = re.sub(r'https?://[^"\'\s]*?/api/media/file/', '/api/media/file/', html)
    for u in re.findall(r'/api/media/file/[^"\')\s&]+', html):
        imgs.add(u)
    html = re.sub(r'(?<!' + re.escape(PUBLIC) + r')/api/media/file/', 'media/', html)

    def link(m):
        h = m.group(1)
        if h.startswith('/admin'):
            return 'href="admin/"'
        if h.startswith('/') and not h.startswith('//') and not h.startswith('/api'):
            q = ''
            if '?' in h:
                q = '?' + h.split('?', 1)[1].split('#')[0]
            frag = '#' + h.split('#', 1)[1] if '#' in h else ''
            return 'href="' + fname(h) + q + frag + '"'
        return m.group(0)

    html = re.sub(r'href="([^"]*)"', link, html)
    html = re.sub(r'action="/[^"]*"', 'action=""', html)
    html = html.replace('</head>', HEAD + '</head>', 1)
    html = html.replace('</body>', '<script src="assets/site.js" defer></script></body>', 1)
    return html


done = []
failed = []
for p in paths:
    try:
        h = get(urllib.parse.quote(p))
    except Exception as e:  # one broken page should not stop the whole site
        print('page failed', p, e)
        failed.append(p)
        continue
    f = fname(p)
    open(os.path.join(OUT, f), 'w').write(fix(h, f))
    done.append(f)
open(os.path.join(OUT, '404.html'), 'w').write(fix(get('/page-not-found-404', ok404=True)))

for u in imgs:
    n = urllib.parse.unquote(u.split('/')[-1])
    dst = os.path.join(OUT, 'media', n)
    if not os.path.exists(dst):
        try:
            urllib.request.urlretrieve(B + u, dst)
        except Exception as e:  # a missing image should not stop the whole site
            print('image failed', u, e)
open(os.path.join(OUT, '.nojekyll'), 'w').write('')
print(f'{len(done)} pages, {len(imgs)} images -> {OUT}')
if failed:
    print('failed pages:', failed)
if len(failed) > len(done) // 4:  # most of the site broken: stop and keep the old copy online
    sys.exit(1)
