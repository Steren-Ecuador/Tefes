#!/usr/bin/env python3
"""vp1 (27-dic-2026): "Presupuesto por persona" toma la venta de datos/fd/pp.bin (CLAVES 'Ventas asesores': ERP + POS
en los días que el ERP deja sin vendedor). Si el mes no está ahí, sigue usando el detalle de Explorar ventas.
Uso: python3 aplicar_vp1.py <archivo.html> [...]   (panel.html y tienda.html de Tefes; Panel.html e Index.html de proyecto_clasp)
Idempotente."""
import sys
PARES = [
("window.fdMes = mes; window.fdVenN = venN;", "window.fdMes = mes; window.fdBin = bin; window.fdVenN = venN;"),
("Lo reparte la gerencia; la venta es de las facturas del ERP sin IVA, hasta ayer.</span>", "Lo reparte la gerencia; la venta es sin IVA y neta de notas de crédito.</span>"),
("   (facturas del ERP sin IVA, hasta ayer). window.ppLectura(", "   (vp1: hoja 'Ventas asesores', ERP más POS en los días sin vendedor). window.ppLectura("),
("const ppNum = v =>", "const ppK = p => String(p || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toUpperCase().split(/[^A-Z]+/).filter(Boolean).sort().join(' ');   // vp1: mismo nombre aunque cambien orden, tildes o guiones\nconst ppNum = v =>"),
("  let V = null, hasta = '';\n  try {\n    const F = await window.fdListo(), D = await window.fdMes(M);\n    if (D) {",
 "  let V = null, hasta = '', parcial = false;\n  try {\n    const F = await window.fdListo();\n"
 "    if (F.idx.pp) try {   // vp1\n"
 "      const P = await (F.ppV || (F.ppV = window.fdBin(F.idx.pp))), X = P.meses[M];\n"
 "      if (X) { const k = {}; Object.entries(X.v).forEach(([p, s]) => { k[ppK(p)] = (k[ppK(p)] || 0) + s; }); V = {}; G.forEach(x => V[x.p] = k[ppK(x.p)] || 0); hasta = X.hasta; parcial = P.parcial && P.act === X.hasta; }\n"
 "    } catch (err) { F.ppV = null; }\n"
 "    const D = V ? null : await window.fdMes(M);\n    if (D) {"),
("La venta de cada persona es la que factura con su usuario del ERP; las ventas sin vendedor no se reparten.</p>",
 "${parcial ? 'Hoy va hasta la última lectura del POS. ' : ''}La venta es la de cada persona, sin importar en qué tienda la hizo; no incluye call center.</p>"),
]
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8', newline='').read()
    if '// vp1' in s: print(f, 'ya tenía vp1'); continue
    for a, b in PARES:
        if s.count(a) != 1: sys.exit(f'ERROR {f}: {s.count(a)} veces: {a[:70]}')
        s = s.replace(a, b)
    open(f, 'w', encoding='utf-8', newline='').write(s); print(f, 'OK vp1')
