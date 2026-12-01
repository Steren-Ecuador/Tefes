#!/usr/bin/env python3
"""pch2: el bloque pch1 quedaba al final del script; con datos guardados, render() corre antes y perToca topaba con PCH sin iniciar
(ReferenceError) y cortaba el arranque. Lo mueve justo después de 'const S = {...}'. Idempotente. Uso: python3 arreglo_pch2.py ARCHIVO"""
import re, sys
r = sys.argv[1]; s = open(r, encoding='utf-8').read()
if 'pch2' in s: print('YA TIENE pch2:', r); sys.exit(0)
i = s.index('/* pch1: Fotos de perchas (Diego 30-nov-2026)'); j = s.index('\nwindow.__S = S;\n', i)
bloque = s[i:j + 1]; s = s[:i] + s[j + 1:]
m = re.search(r"\nconst S = \{data:null[^\n]*\n", s)
if not m: sys.exit('NO ENCONTRÉ const S en ' + r)
s = s[:m.end()] + '/* pch2: va aquí para que exista antes del primer render */\n' + bloque + s[m.end():]
open(r, 'w', encoding='utf-8').write(s); print('pch2 aplicado:', r)
