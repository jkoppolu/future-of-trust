"""Dependency-free checks for navigation, semantic labels and static deployment."""
from html.parser import HTMLParser
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids = []; self.anchors = []; self.assets = []; self.controls = []; self.labels = []; self.headings = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a: self.ids.append(a['id'])
        if tag == 'a' and a.get('href', '').startswith('#'): self.anchors.append(a['href'][1:])
        if tag in ('script', 'link'):
            url = a.get('src', a.get('href', ''))
            if url.startswith('./'): self.assets.append(url)
        if tag in ('input', 'select'): self.controls.append(a)
        if tag == 'label' and 'for' in a: self.labels.append(a['for'])
        if tag == 'h1': self.headings.append(tag)
page = Page(); page.feed((ROOT / 'index.html').read_text())
assert len(page.headings) == 1
assert not [i for i, n in Counter(page.ids).items() if n > 1], 'Duplicate IDs'
assert not set(page.anchors) - set(page.ids), 'Broken internal anchors'
assert all((ROOT / asset).is_file() for asset in page.assets), 'Missing assets'
assert all(c.get('id') in page.labels or c.get('type') == 'checkbox' for c in page.controls), 'Unlabelled input'
assert (ROOT / '.nojekyll').is_file()
assert 'prefers-reduced-motion' in (ROOT / 'style.css').read_text()
assert 'aria-live="polite"' in (ROOT / 'index.html').read_text()
print(f'PASS: {len(page.ids)} unique IDs, {len(page.anchors)} internal links, {len(page.controls)} labelled controls, {len(page.assets)} assets')
