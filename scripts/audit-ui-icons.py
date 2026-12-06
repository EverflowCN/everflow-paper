#!/usr/bin/env python3
"""Audit checked-in site controls; never rewrite educational figures or brands."""
from pathlib import Path
import json,re,sys

root=Path(__file__).resolve().parents[1]
site=root/'site'
runtime=(site/'assets/js/site-runtime-v2.js').read_text(encoding='utf-8')
registry=re.search(r'const ICONS=(\{[^\n]*\});',runtime)
if not registry:raise SystemExit('Missing public icon registry')
icons={m[1]:json.loads(m[2]) for m in re.finditer(r'(\w+):("(?:\\.|[^"\\])*")',registry[1])}
if len(icons)<20:raise SystemExit('Public icon registry incomplete')
official=set(icons.values())
pages=sorted(site.rglob('*.html'))
unmapped=[];other=[];count=0
for path in pages:
    text=path.read_text(encoding='utf-8')
    for m in re.finditer(r'<svg\b([^>]*?)>([\s\S]*?)</svg>',text):
        attrs,body=m.groups()
        loc=f'{path.relative_to(root)}:{text.count(chr(10),0,m.start())+1}'
        if re.search(r'\bclass=["\']ui-icon["\']',attrs):
            count+=1
            if body not in official and 'data-lucide=' not in attrs:unmapped.append(loc)
        elif 'data-lucide=' not in attrs:
            other.append(loc)
print(f'Checked {len(pages)} HTML files; {count} shared UI icons')
print(f'Unclassified SVGs (may be teaching diagrams or independent controls): {len(other)}')
for loc in other:print('REVIEW',loc)
if unmapped:
    for loc in unmapped:print('UNMAPPED SHARED ICON',loc,file=sys.stderr)
    raise SystemExit(1)
if not (site/'assets/icons/LUCIDE-LICENSE.txt').is_file():raise SystemExit('Missing upstream icon license')
print('Shared static icon registry check passed')
