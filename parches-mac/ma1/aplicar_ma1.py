#!/usr/bin/env python3
"""ma1 (Diego 31-dic-2026): punto C10, meta de cada asesor contra su avance; se califica solo (2 = 100 % o más, 1 = 90 a 99, 0 = menos de 90).
Uso: python3 aplicar_ma1.py Index.html|tienda.html [...]. Va después de rp1. Idempotente. El servidor es apiMetaAsesores (PresupuestoReparto.gs)."""
import os, sys
MOD = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ma1.js'), encoding='utf-8').read()
a1 = "/* ---------- punto E04: transferencias de la tienda en el ERP (TransferenciasE04.gs) ---------- */"
a3 = "  const tr = el.querySelector('[data-tretry]');"
a4 = "    if (p.id === 'C07' && gc7Fijo()"
P = [(a1, MOD + a1), ("gc7Html(p) + trfE04Html(p) +", "gc7Html(p) + maHtml(p) + trfE04Html(p) +"),
     (a3, "  const mr = el.querySelector('[data-maretry]'); if (mr) mr.onclick = () => { MA.error = ''; pintarPunto(p); };\n" + a3),
     (a4, "    if (p.id === 'C10' && maFijo() && b.dataset.c !== MA.d.calif) { toast('C10 se califica solo con el avance de cada asesor contra su meta.', 3500); return; }\n" + a4)]
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8', newline='').read()
    if '/* ma1 */' in s: print(f, 'ya tenía ma1'); continue
    for a, b in P:
        if s.count(a) != 1: sys.exit(f'ERROR {f}: {s.count(a)} veces: {a[:80]}')
        s = s.replace(a, b)
    open(f, 'w', encoding='utf-8', newline='').write(s); print(f, 'OK ma1')
