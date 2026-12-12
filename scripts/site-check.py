#!/usr/bin/env python3
"""Validate the complete shipped tree without network access or printing matches."""
import argparse
import gzip
import html.parser
import json
import pathlib
import re
import sys
import urllib.parse

PATTERNS = {
    'private source URL': rb'github\.com[/:]k8s-autocode/k8s-autocode(?:[/.#?"\s]|$)',
    'local path': rb'(?:/Users/|/home/(?!(?:runner|user)(?:/|\b))|file:///(?!\$\{encodeURIComponent\())',
    'private host': rb'(?:https?://[^\s"<>]*(?:\.internal|\.local|\.svc(?:\.cluster\.local)?)(?:[/:"\s<>]|$))',
    'private key': rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
    'credential': rb'(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9]{32,})',
    'authenticated URL': rb'https?://[^\s/<>"@]+:[^\s/<>"@]+@',
    'assigned secret': rb'(?i)(?:password|client_secret|api_key|access_token)["\x27 ]*[:=]["\x27 ]*[A-Za-z0-9+/=_-]{24,}',
}


def scan(root):
    errors = []
    for path in sorted(root.rglob('*')):
        if path.is_symlink():
            errors.append(f'{path.relative_to(root)}: symlink not permitted')
            continue
        if not path.is_file():
            continue
        data = path.read_bytes()
        if path.suffix == '.gz':
            try:
                data = gzip.decompress(data)
            except OSError:
                errors.append(f'{path.relative_to(root)}: invalid gzip')
        # Scan bytes even for fonts/images: strings and metadata can disclose secrets.
        normalized = data.replace(b'\\/', b'/')
        for label, pattern in PATTERNS.items():
            for match in re.finditer(pattern, normalized):
                if label == 'private host':
                    # Public installation examples intentionally address these product services.
                    host = match.group().split(b'://', 1)[1].split(b':', 1)[0].strip().rstrip(b'/" <>')
                    if host in (b'k8s-autocode-interaction.autocode-system.svc',
                                b'autocode-credential-broker.autocode-system.svc',
                                b'k8s-autocode-completion-helper.autocode-system.svc'):
                        continue
                errors.append(f'{path.relative_to(root)}: {label}')
                break
        if path.suffix == '.map':
            errors.append(f'{path.relative_to(root)}: shipped source map')
        if path.suffix in ('.br', '.zip', '.tar', '.7z'):
            errors.append(f'{path.relative_to(root)}: opaque archive requires unpacked review; do not ship')
    return errors


class Page(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.add(attrs['id'])
        for key in ('href', 'src', 'poster'):
            if key in attrs:
                self.links.append(attrs[key])
        if 'srcset' in attrs:
            self.links.extend(item.strip().split()[0] for item in attrs['srcset'].split(',') if item.strip() and not item.strip().startswith('data:'))


def check(root):
    errors = scan(root)
    pages = {}
    for path in root.rglob('*.html'):
        page = Page()
        page.feed(path.read_text())
        pages[path.resolve()] = page
    for name in ('index.html', '404.html', 'llms.txt', 'llms-full.txt', 'sitemap.xml', 'search-index.json', 'v1.6/index.html', 'v1.7/index.html'):
        if not (root / name).is_file() or not (root / name).stat().st_size:
            errors.append(f'{name}: missing required artifact')
    if not any((root / '_next').rglob('*.js')):
        errors.append('_next: missing client assets')
    for path, page in pages.items():
        for link in page.links:
            url = urllib.parse.urlsplit(link)
            if url.scheme or url.netloc or not url.path and not url.fragment:
                continue
            target = ((root / urllib.parse.unquote(url.path).lstrip('/')) if url.path.startswith('/') else path.parent / urllib.parse.unquote(url.path)).resolve()
            if not target.is_relative_to(root):
                errors.append(f'{path.relative_to(root)}: link escapes artifact')
                continue
            if target.is_dir():
                target /= 'index.html'
            if not target.is_file():
                errors.append(f'{path.relative_to(root)}: missing link target {url.path}')
            elif url.fragment and target in pages and urllib.parse.unquote(url.fragment) not in pages[target].ids:
                errors.append(f'{path.relative_to(root)}: missing fragment #{url.fragment} in {target.relative_to(root)}')
    for path in root.glob('v*/**/index.html'):
        if len(path.relative_to(root).parts) > 2 and not (path.parent / 'index.md').is_file():
            errors.append(f'{path.relative_to(root)}: missing machine-readable page')
    try:
        index = json.loads((root / 'search-index.json').read_text())
        versions = set()
        for entry in index:
            version, url = entry['version'], entry['url']
            versions.add(version)
            if not url.startswith('/' + version + '/') or not (root / url.lstrip('/') / 'index.html').is_file():
                errors.append('search-index.json: unversioned or missing search target')
        if not {'v1.6', 'v1.7'} <= versions:
            errors.append('search-index.json: historical release missing')
    except (OSError, ValueError, KeyError, TypeError):
        errors.append('search-index.json: invalid search data')
    return errors


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=pathlib.Path)
    parser.add_argument('--scan-only', action='store_true')
    args = parser.parse_args()
    root = args.root.resolve()
    if not root.is_dir():
        sys.exit('Artifact directory does not exist')
    errors = scan(root) if args.scan_only else check(root)
    if errors:
        sys.exit('\n'.join(errors))
    print('Public artifact checks passed')
