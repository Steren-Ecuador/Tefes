#!/usr/bin/env python3
"""fdv1 (Diego 3-dic-2026, caso Urdesa FP00368/FP00370):
1) La factura afectada (devuelta) de una NC tiene que ser ANTERIOR a la factura nueva: la tienda no puede registrarla al revés,
   y el servidor ignora una devuelta posterior (antes borraba del cruce una factura real y salia 'No encuentro la factura').
2) El aviso 'No encuentro la factura ... avisa a Financiero' ahora dice 'avisa a Diego Revelo'.
Uso: python3 aplicar_fdv1.py Index.html FormasPago.gs   (tambien sirve con tienda.html del repo)"""
import sys
HTML = [
 ("' y avisa a Financiero.');", "' y avisa a Diego Revelo.');", 2),
 ("      if (NCM) { if (sri(D.banco) === facNorm()) return 'La factura nueva es otra, no la devuelta (' + sri(D.banco) + ').';   // fnc1\n",
  "      if (NCM) { if (sri(D.banco) === facNorm()) return 'La factura nueva es otra, no la devuelta (' + sri(D.banco) + ').';   // fnc1\n"
  "        if (sri(D.banco).slice(0, 8) === facNorm().slice(0, 8) && sri(D.banco) > facNorm()) return 'La factura afectada (' + sri(D.banco) + ') tiene que ser anterior a la factura nueva (' + facNorm() + '). Revisa el PDF de la nota de crédito.';   // fdv1\n", 1),
]
GS = [
 ("if (o.forma === 'Nota de crédito' && o.estado !== 'Anulada') { const n = fpgSec_(o.banco); if (o.tienda && n) fpgAnuladas_.nc.add(",
  "if (o.forma === 'Nota de crédito' && o.estado !== 'Anulada') { const n = fpgSec_(o.banco); if (o.tienda && n && !(String(o.banco).slice(0, 8) === String(o.factura).slice(0, 8) && n >= fpgSec_(o.factura))) fpgAnuladas_.nc.add(", 1),   # fdv1: devuelta posterior = mal escrita, no se toma como anulada
]
for fn in sys.argv[1:]:
    s = open(fn, encoding='utf-8').read()
    if 'fdv1' in s or 'avisa a Diego Revelo' in s or 'n >= fpgSec_(o.factura)' in s: print(fn, 'ya tiene fdv1'); continue
    R = GS if fn.endswith('.gs') else HTML
    for a, b, k in R:
        n = s.count(a)
        if n != k: sys.exit(f'{fn}: {n} coincidencias (esperaba {k}) para: {a[:70]!r}')
        s = s.replace(a, b)
    open(fn, 'w', encoding='utf-8').write(s); print(fn, 'OK fdv1')
