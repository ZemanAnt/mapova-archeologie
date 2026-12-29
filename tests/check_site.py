"""Static regression gate; run with Python 3 and Node.js 24 from any directory."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import subprocess
import tempfile
import collections
import sys
ROOT=Path(__file__).resolve().parents[1]
SKIP={'.git','node_modules'}
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids=[];self.links=[];self.scripts=[];self.script=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        for key in ('href','src','poster'):
            if a.get(key):self.links.append((key,a[key]))
        if tag=='script' and not a.get('src') and a.get('type','').lower() in ('','module','application/javascript','text/javascript'):
            self.script=(a.get('type')=='module',[])
    def handle_data(self,data):
        if self.script is not None:self.script[1].append(data)
    def handle_endtag(self,tag):
        if tag=='script' and self.script is not None:
            self.scripts.append((self.script[0],''.join(self.script[1])));self.script=None
def parse(text):
    p=Page();p.feed(text);p.close();return p
def file(p):return p.relative_to(ROOT).as_posix()
errors=[];count=0
files=[p for p in ROOT.rglob('*') if p.is_file() and not SKIP.intersection(p.relative_to(ROOT).parts)]
pages={p:parse(p.read_text(encoding='utf-8')) for p in files if p.suffix=='.html'}
def check_js(source,name,module):
    global count
    count+=1
    with tempfile.NamedTemporaryFile(suffix='.mjs' if module else '.js') as tmp:
        tmp.write(source.encode('utf-8'));tmp.flush()
        result=subprocess.run(['node','--check',tmp.name],capture_output=True,text=True)
        if result.returncode:errors.append(f'{name}: {result.stderr[:300]}')
for p,page in pages.items():
    for value,n in collections.Counter(page.ids).items():
        if n>1:errors.append(f'{file(p)}: duplicate ID {value}')
    for attr,url in page.links:
        u=urlsplit(url)
        if u.scheme or u.netloc:continue
        if u.path.startswith('/'):target=ROOT/unquote(u.path[1:])
        elif u.path:target=p.parent/unquote(u.path)
        else:target=p
        target=target.resolve()
        if target.is_dir():target=target/'index.html'
        if not target.is_file():errors.append(f'{file(p)}: missing {attr} {url}')
        elif u.fragment and '=' not in u.fragment and target in pages and unquote(u.fragment) not in pages[target].ids:
            errors.append(f'{file(p)}: missing anchor {url}')
    for i,(module,script) in enumerate(page.scripts,1):check_js(script,f'{file(p)} script {i}',module)
for p in files:
    if p.suffix in ('.js','.mjs'):
        check_js(p.read_text(encoding='utf-8'),file(p),p.suffix=='.mjs' or file(p).startswith('functions/'))
# Split offline exports must be assembled in byte order before checking their scripts.
for site in ('divoka-sarka','stara-kourim','marin','levy-hradec','osek-sekerice'):
    raw=b''.join(p.read_bytes() for p in sorted((ROOT/'assets'/site).glob('part-*.txt')))
    for i,(module,script) in enumerate(parse(raw.decode('utf-8')).scripts,1):
        check_js(script,f'{site} assembled script {i}',module)
print(f'HTML: {len(pages)}, JavaScript blocks/files: {count}, failures: {len(errors)}')
for error in errors:print(error,file=sys.stderr)
sys.exit(bool(errors))
