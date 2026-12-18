# Lägger in nya texter på alla språk på en gång (rapportens förslag 18 dec).
#   python tools/i18n-lagg.py nya.json
# nya.json: { "Svensk text": { "en": "...", "de": "...", ... alla 14 }, ... }
# Engelskan läggs sist i EN i js/i18n-en.js, övriga i js/i18n/<id>.js. En nyckel som redan finns skrivs över.
import json, sys, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
IDS = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs']
nya = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf8'))
fel = [k for k, v in nya.items() if set(v) != set(IDS + ['en'])]
if fel: sys.exit('saknar språk: ' + ', '.join(fel))
def js(s): return json.dumps(s, ensure_ascii=False)
def sq(s): return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"
# engelskan
p = ROOT / 'js/i18n-en.js'; s = p.read_text(encoding='utf8')
for k, v in nya.items():
  pat = re.compile(re.escape(sq(k)) + r":\s*'(?:[^'\\]|\\.)*',?\s*")
  s = pat.sub('', s)
i = s.rstrip().rfind('};')
s = s[:i].rstrip() + '\n  ' + ', '.join(f"{sq(k)}: {sq(v['en'])}" for k, v in nya.items()) + ',\n};\n'
p.write_text(s, encoding='utf8')
for id in IDS:
  p = ROOT / f'js/i18n/{id}.js'; s = p.read_text(encoding='utf8')
  for k in nya:
    s = re.sub(r'\n\s*' + re.escape(js(k)) + r':\s*"(?:[^"\\]|\\.)*",?', '', s)
  i = s.rstrip().rfind('}'); j = s[:i].rstrip().rfind('}')   # slutet på t: { … }
  body = s[:j].rstrip()
  if not body.endswith(','): body += ','
  s = body + '\n' + ',\n'.join(f'    {js(k)}: {js(v[id])}' for k, v in nya.items()) + '\n  }\n};\n'
  p.write_text(s, encoding='utf8')
print('lagt in', len(nya), 'texter på', len(IDS) + 1, 'språk')
