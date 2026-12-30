#!/usr/bin/env python3
"""Reconstruit l'index de la recherche du site. À lancer à la racine du dépôt après tout ajout ou
modification de page :  python3 outils/index_recherche.py
Le nom du fichier contient une empreinte ; le script met à jour toutes les pages qui l'utilisent."""
import glob, hashlib, html, json, os, re
from html.parser import HTMLParser

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SKIP = {'script', 'style', 'nav', 'annotation', 'annotation-xml', 'button', 'pre'}
BLOCK = {'p', 'li', 'h1', 'h2', 'h3', 'h4', 'dt', 'dd', 'td', 'th', 'br', 'div', 'section', 'figcaption', 'math'}

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.main = False; self.skip = 0; self.h = None
        self.title = ''; self.heads = []; self.text = []; self.pdf = []
    def handle_starttag(self, t, a):
        a = dict(a)
        if t == 'main': self.main = True
        if not self.main: return
        if t in SKIP: self.skip += 1
        if t in BLOCK: self.text.append(' ')
        if t in ('h1', 'h2', 'h3'): self.h = t; self.buf = ''
        if t == 'a' and (a.get('href') or '').startswith('/') and a['href'].endswith('.pdf'): self.pdf.append(a['href'])
    def handle_endtag(self, t):
        if t == 'main': self.main = False
        if not self.main: return
        if t in SKIP: self.skip -= 1
        if t in BLOCK: self.text.append(' ')
        if t == self.h:
            b = ' '.join(self.buf.split())
            if t == 'h1': self.title = b
            else: self.heads.append(b)
            self.h = None
    def handle_data(self, d):
        if not self.main or self.skip: return
        if self.h: self.buf += d
        else: self.text.append(d)

def kind(u):
    if '/talk-' in u or '/expose-' in u: return ['Exposé', 'Talk']
    if re.match(r'/publications/.', u): return ['Article', 'Paper']
    if re.match(r'/enseignement/.', u): return ['Cours', 'Course (in French)']
    return ['Page', 'Page']

files = [f for f in sorted(glob.glob('**/*.html', recursive=True)) if f.endswith('index.html')]
# Titres anglais des cours, repris de la page Teaching
teach = open('en/teaching/index.html', encoding='utf8').read()
en_title = {u: html.unescape(re.sub('<[^>]+>', '', t)) for u, t in re.findall(r'<p class="t"><a href="(/enseignement/[^"]+/)"[^>]*>(.*?)</a>', teach)}

out = []
for f in files:
    src = open(f, encoding='utf8').read()
    u = '/' + f[:-len('index.html')]
    p = Page(); p.feed(src)
    lang = re.search(r'<html lang="(\w+)"', src).group(1)
    other = {'fr': 'en', 'en': 'fr'}[lang]
    alt = re.search(r'<link rel="alternate" hreflang="%s" href="https://abhanine.github.io([^"]*)"' % other, src)
    e = {'u': u, 'l': lang, 't': p.title, 'k': kind(u), 'h': ' · '.join(p.heads),
         'd': html.unescape(re.search(r'<meta name="description" content="([^"]*)"', src).group(1)),
         'x': ' '.join(''.join(p.text).split())}
    if alt and alt.group(1) != u: e['alt'] = 1
    own = [x for x in dict.fromkeys(p.pdf) if x.startswith(u) and u.startswith('/enseignement/') and u != '/enseignement/']
    if own: e['pdf'] = own[0]
    if u in en_title: e['te'] = en_title[u]
    out.append(e)

data = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
name = 'js/recherche.%s.json' % hashlib.sha256(data.encode()).hexdigest()[:10]
for old in glob.glob('js/recherche.*.json'): os.remove(old)
open(name, 'w', encoding='utf8').write(data)
for f in glob.glob('**/*.html', recursive=True):
    s = open(f, encoding='utf8').read()
    n = re.sub(r'data-index="[^"]*"', 'data-index="/%s"' % name, s)
    if n != s: open(f, 'w', encoding='utf8', newline='').write(n)
print(name, len(data) // 1024, 'Ko,', len(out), 'pages')
