#!/usr/bin/env python3
"""va1 (28-dic-2026, registro de errores S52-5): en "Explorar ventas" la venta por asesor usa la misma fuente que
"Presupuesto por persona" (hoja 'Ventas asesores': ERP + POS los días que el ERP deja una tienda sin vendedor).
Los datos ya traen líneas de ajuste con código '·' (flash-ventas/dashboard/va_detalle.py); esto solo enseña a la pantalla a:
 - nombrar '·' "Sin detalle de producto" y '=' "Diferencia ERP/POS",
 - mostrar facturas por persona de la hoja y calcular artículos por factura con las facturas del ERP,
 - esconder filas en cero de los ajustes.
Uso: python3 aplicar_va1.py <archivo.html> [...]   (admin, panel.html y tienda.html de Tefes; Panel.html e Index.html de proyecto_clasp)
Idempotente."""
import sys
PARES = [
("const famN = f => f === 'EXTGAR' ? 'Garantía extendida' : f;",
 "const famN = f => f === 'EXTGAR' ? 'Garantía extendida' : f === '·' ? 'Sin detalle de producto' : f;   // va1"),
("  if (l === '-' || !l) return 'Sin vendedor';\n",
 "  if (l === '-' || !l) return 'Sin vendedor';\n  if (l === '=') return 'Diferencia ERP/POS';\n"),
("    const R = [], fac = {}, fav = {};\n", "    const R = [], fac = {}, fav = {}, favI = {};\n"),
("      if (fa) for (const x of fa.split('~')) { const [v, n] = x.split('|'); fav[f + '|' + loc + '|' + v] = +n || 0; }",
 "      if (fa) for (const x of fa.split('~')) { const [v, n, i] = x.split('|'), k = f + '|' + loc + '|' + v; fav[k] = +n || 0; if (i !== undefined) favI[k] = +i || 0; }"),
("    return {R, fac, fav, dias:", "    return {R, fac, fav, favI, dias:"),
("function facturas(D, R){   // facturas de lo filtrado; sin sentido si hay filtro de familia o producto\n  if (FD.f.fam || FD.f.cod) return null;\n  const k = new Set(R.map(x => x.f + '|' + x.loc + (FD.f.ven ? '|' + x.ven : '')));\n  let n = 0; k.forEach(c => n += (FD.f.ven ? D.fav[c] : D.fac[c]) || 0); return n;",
 "function facturas(D, R, art){   // facturas de lo filtrado; sin sentido si hay filtro de familia o producto. art: las del ERP (para artículos por factura)\n  if (FD.f.fam || FD.f.cod) return null;\n  const k = new Set(R.map(x => x.f + '|' + x.loc + (FD.f.ven ? '|' + x.ven : '')));\n  let n = 0; k.forEach(c => n += (FD.f.ven ? (art && c in D.favI ? D.favI[c] : D.fav[c]) : D.fac[c]) || 0); return n;"),
("a.n.add(x.f + '|' + x.loc + (dim === 'ven' || FD.f.ven ? '|' + x.ven : '')); }\n  return Object.values(g);",
 "a.n.add(x.f + '|' + x.loc + (dim === 'ven' || FD.f.ven ? '|' + x.ven : '')); }\n  return Object.values(g).filter(a => !(['·', '-', '='].includes(a.k) && Math.abs(a.s) < 0.005));   // va1: ajustes en cero"),
("lin = R.reduce((a, x) => a + x.l, 0), nf = facturas(D, R);", "lin = R.reduce((a, x) => a + x.l, 0), nf = facturas(D, R), nfA = facturas(D, R, 1);"),
("<div class=\"kpi acc\"><b>${nf ? apf(lin / nf) : '–'}</b><span>artículos por factura</span></div>",
 "<div class=\"kpi acc\"><b>${nfA ? apf(lin / nfA) : '–'}</b><span>artículos por factura</span></div>"),
("const nFac = x => { let n = 0; x.n.forEach(c => n += ((c.split('|').length > 2 ? D.fav : D.fac)[c]) || 0); return n; };",
 "const nFac = (x, art) => { let n = 0; x.n.forEach(c => n += (c.split('|').length > 2 ? (art && c in D.favI ? D.favI[c] : D.fav[c]) : D.fac[c]) || 0); return n; };"),
("ver === 'ven' && k !== '-' ? 'usuario ' + k : ''", "ver === 'ven' && k !== '-' && k !== '=' ? 'usuario ' + k : ''"),
("<b>${k > 0 ? apf(x.l / k) : '–'}</b>", "<b>${(ka => ka > 0 ? apf(x.l / ka) : '–')(nFac(x, 1))}</b>"),
("Facturas del ERP, sin IVA ni clientes; facturas y artículos netos de notas de crédito, como el POS ·",
 "Facturas del ERP, sin IVA ni clientes; facturas y artículos netos de notas de crédito, como el POS. La venta por asesor sale de la hoja Ventas asesores, igual que Presupuesto por persona (los días que el ERP no asignó vendedor, del POS) ·"),
]
if __name__ == '__main__':
    for f in sys.argv[1:]:
        s = open(f, encoding='utf-8', newline='').read()
        if '// va1' in s: print(f, 'ya tenía va1'); continue
        for a, b in PARES:
            if s.count(a) != 1: sys.exit(f'ERROR {f}: {s.count(a)} veces: {a[:70]}')
            s = s.replace(a, b)
        open(f, 'w', encoding='utf-8', newline='').write(s); print(f, 'OK va1')
