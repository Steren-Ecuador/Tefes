#!/usr/bin/env python3
"""vu1: agrega el registro de uso de Ventas Steren al Apps Script. Uso: aplicar_vu1.py <carpeta proyecto_clasp> <VentasUso.gs>
Crea VentasUso y agrega una línea en la lista MUE_API de MuestreoApi. Si ya está, no cambia nada."""
import os, sys
d, fuente = sys.argv[1], sys.argv[2]
ext = next((e for e in ('.gs', '.js') if os.path.exists(os.path.join(d, 'MuestreoApi' + e))), None)
if not ext: sys.exit('ERROR: no encuentro MuestreoApi en ' + d)
p = os.path.join(d, 'MuestreoApi' + ext)
s = open(p, encoding='utf-8').read()
if 'apiVentasUso' in s: print('MuestreoApi: ya estaba')
else:
    a = 'const MUE_API = {'
    if s.count(a) != 1: sys.exit('ERROR: MuestreoApi cambió; no se tocó nada')
    s = s.replace(a, a + '\n  apiVentasUso: (a) => apiVentasUso(a[0], a[1], a[2], a[3], a[4]), // vu1')
    open(p, 'w', encoding='utf-8').write(s); print('MuestreoApi: listo')
nuevo = open(fuente, encoding='utf-8').read()
if 'function apiVentasUso(' not in nuevo: sys.exit('ERROR: VentasUso.gs incompleto')
open(os.path.join(d, 'VentasUso' + ext), 'w', encoding='utf-8').write(nuevo); print('VentasUso: listo')
