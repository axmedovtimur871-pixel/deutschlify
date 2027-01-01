#!/usr/bin/env python3
# Deutsch Kompass · Telegram Mini App build.
# Assembles the Mini App sources (frontend/tg/*) plus the SHARED sync logic and the LEVELS lesson data
# (both taken from the web source, single source of truth) into one standalone public/tg/index.html.
#
#   python3 frontend/tg/build.py public/tg/index.html
#
# Verify reproducibility:
#   python3 frontend/tg/build.py /tmp/tg.html && cmp /tmp/tg.html public/tg/index.html && echo OK

import sys, os, base64

B = os.path.dirname(os.path.abspath(__file__)) + '/'
ROOT = os.path.abspath(B + '../../') + '/'
rd = lambda p: open(p, encoding='utf8').read()


def inline_favicon(html):
    """Make the page self-contained: replace the relative favicon link with an inlined data URI, so the
    Mini App works served from ANY path/host (Netlify /tg OR a Vercel subdomain root) with no extra files."""
    svg = rd(ROOT + 'public/assets/brand/dk-favicon.svg')
    data = 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode('utf8')).decode('ascii')
    return html.replace('href="../assets/brand/dk-favicon.svg"', 'href="' + data + '"')


def slice_levels():
    """Take the authored LEVELS object verbatim from the web source so lesson data never drifts."""
    src = rd(ROOT + 'frontend/t/index.html')
    i = src.index('const LEVELS={')
    j = src.index('\n};', i)
    return src[i:j + 3]  # include the closing '\n};'


def main(out_path):
    style = rd(B + 'app.css')
    levels = slice_levels()
    # script order matters: core -> srs -> (shared) syncmerge -> sync -> LEVELS -> tg -> auth -> views -> app
    scripts = [
        ('core.js', rd(B + 'core.js')),
        ('srs.js', rd(B + 'srs.js')),
        ('syncmerge.js (shared)', rd(ROOT + 'frontend/build/syncmerge.js')),
        ('sync.js (shared)', rd(ROOT + 'frontend/build/sync.js')),
        ('levels (from web source)', levels + '\n'),
        ('tg.js', rd(B + 'tg.js')),
        ('auth.js', rd(B + 'auth.js')),
        ('views.js', rd(B + 'views.js')),
        ('app.js', rd(B + 'app.js')),
    ]
    body = '\n'.join('/* ===== %s ===== */\n%s' % (name, code) for name, code in scripts)
    html = rd(B + 'index.html')
    html = html.replace('<!-- __STYLE__ -->', '<style>\n' + style + '\n</style>')
    html = html.replace('<!-- __SCRIPT__ -->', '<script>\n' + body + '\n</script>')
    html = inline_favicon(html)  # self-contained: no external asset files needed

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    open(out_path, 'w', encoding='utf8').write(html)
    print('ok', len(html), 'bytes ->', out_path)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print('usage: build.py <out.html>'); sys.exit(1)
    main(sys.argv[1])
