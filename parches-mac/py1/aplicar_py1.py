#!/usr/bin/env python3
"""py1 (23-dic-2026, Diego: "actualizar la fórmula de la proyección para todos los elementos de las apps").
Proyección al cierre, igual en admin, supervisores, tiendas y Ventas Steren:
  venta de los días CERRADOS del Reporte Steren ÷ % que la curva da para ese día.
  1. El día en curso (Flash del ERP) ya no cuenta como día completo.
  2. La curva es la del mismo mes calendario si existe en CLAVES 'Curva' (p. ej. diciembre, base 2025-12);
     si no, la general (la ÚLTIMA fila de la tienda: las filas por mes van arriba).
Idempotente. Uso: aplicar_py1.py gs <proyecto_clasp>  |  aplicar_py1.py admin <index.html>"""
import os, sys
MARCA = 'py1'
GS = [
("  leer('Curva').forEach(r => { const v = r.slice(2, 32).map(Number); if (v.length >= 30 && v.every(x => x >= 0 && x <= 1)) curva[String(r[0]).trim()] = {base: mes(r[1]), v: v}; });\n",
 "  leer('Curva').forEach(r => { const v = r.slice(2, 32).map(Number), t = String(r[0]).trim(); if (v.length >= 30 && v.every(x => x >= 0 && x <= 1)) (curva[t] = curva[t] || []).push({base: mes(r[1]), v: v}); });\n"),
("    const lineal = diasTrans ? v.venta / diasTrans * diasMes : 0;\n"
 "    const cu = curva[v.tienda], av = cu ? avanceCurva_(cu.v, diasTrans, diasMes) : 0;\n"
 "    const proy = av > 0.02 ? v.venta / av : lineal;\n",
 "    // py1: se proyecta con los días cerrados del Reporte Steren (hoy va a medias) y con la curva del mismo mes si existe\n"
 "    const cerr = v.ventaRep > 0 && v.ultRep, vP = cerr ? v.ventaRep : v.venta, dP = cerr ? Number(v.ultRep.slice(8, 10)) : diasTrans;\n"
 "    const lineal = dP ? vP / dP * diasMes : 0;\n"
 "    const cs = curva[v.tienda] || [], cu = cs.find(c => c.base.slice(5) === out.mes.slice(5)) || cs[cs.length - 1], av = cu ? avanceCurva_(cu.v, dP, diasMes) : 0;\n"
 "    const proy = av > 0.02 ? vP / av : lineal;\n"),
("  ve.forEach(v => { v.ventaRep = v.venta; v.fuente = 'Reporte Steren'; });\n",
 "  ve.forEach(v => { v.ventaRep = v.venta; v.ultRep = v.ultimo; v.fuente = 'Reporte Steren'; });\n"),
("ventas_v3", "ventas_v4"),
]
ADMIN = [
("  ve.forEach(v => { v.ventaRep = v.venta; v.fuente = 'Reporte Steren'; });\n",
 "  ve.forEach(v => { v.ventaRep = v.venta; v.ultRep = v.ultimo; v.fuente = 'Reporte Steren'; });\n"),
("if (r[0] && c.length >= 30 && c.every(x => x != null)) curva[r[0]] = {base: String(r[1]).slice(0,7), c}; });\n",
 "if (r[0] && c.length >= 30 && c.every(x => x != null)) (curva[r[0]] = curva[r[0]] || []).push({base: String(r[1]).slice(0,7), c}); });\n"),
("    const cu = curva[v.tienda], av = cu ? avanceCurva(cu.c, dia, diasMes) : 0, lineal = v.venta / dia * diasMes, proy = av > 0.02 ? v.venta / av : lineal;\n",
 "    // py1: se proyecta con los días cerrados del Reporte Steren (hoy va a medias) y con la curva del mismo mes si existe\n"
 "    const cerr = v.ventaRep > 0 && v.ultRep, vP = cerr ? v.ventaRep : v.venta, dP = cerr ? Number(v.ultRep.slice(8, 10)) : dia;\n"
 "    const cs = curva[v.tienda] || [], cu = cs.find(c => c.base.slice(5) === mes.slice(5)) || cs[cs.length - 1], av = cu ? avanceCurva(cu.c, dP, diasMes) : 0, lineal = vP / dP * diasMes, proy = av > 0.02 ? vP / av : lineal;\n"),
]
def editar(f, pares, veces):
    s = open(f, encoding='utf-8', newline='').read()
    if '// py1:' in s: print(os.path.basename(f), 'ya tenía py1'); return
    for a, b in pares:
        n = s.count(a)
        if n != veces.get(a, 1): sys.exit('ERROR %s: ancla %d veces: %s' % (f, n, a[:70]))
        s = s.replace(a, b)
    open(f, 'w', encoding='utf-8', newline='').write(s); print(os.path.basename(f), 'OK py1')
if sys.argv[1] == 'gs': editar(os.path.join(sys.argv[2], 'Ventas.gs'), GS, {'ventas_v3': 3})
else: editar(sys.argv[2], ADMIN, {})
