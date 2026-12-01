#!/usr/bin/env python3
"""pch3 (Diego 1-dic): Fotos de perchas SUSPENDIDO para tiendas y supervisores hasta que se converse.
El código queda listo; solo se oculta. Para volver a prenderlo: python3 apagar_pch3.py prender ARCHIVO.
Uso: python3 apagar_pch3.py apagar|prender ARCHIVO"""
import sys
modo, r = sys.argv[1], sys.argv[2]; s = open(r, encoding='utf-8').read()
PARES = [
  ('<button data-v="per">Fotos de perchas</button>', '<button data-v="per" hidden>Fotos de perchas</button>'),
  ('actToca(linea) + perToca(linea) + vfToca(linea)', 'actToca(linea) + /* pch3 apagado: perToca(linea) + */ vfToca(linea)'),
  ('    if (window.pchSlide) out.push(pchSlide(sl, bt));   // pch1', '    /* pch3 apagado: if (window.pchSlide) out.push(pchSlide(sl, bt)); */'),
  ('<button data-v="perfotos" title="Fotos de góndolas y perchas que sube cada tienda">', '<button data-v="perfotos" hidden title="Fotos de góndolas y perchas que sube cada tienda">'),
]
n = 0
for on, off in PARES:
    a, b = (on, off) if modo == 'apagar' else (off, on)
    if s.count(a) == 1: s = s.replace(a, b); n += 1
open(r, 'w', encoding='utf-8').write(s); print(modo, n, 'cambios:', r)
