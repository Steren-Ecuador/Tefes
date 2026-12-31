#!/usr/bin/env python3
"""rp1 (31-dic-2026): el gerente reparte la meta del mes entre su personal.
Uso: python3 aplicar_rp1.py <archivo> [...]  — Index.html/tienda.html, Panel.html/panel.html, PortalApi.gs, Asesores.gs. Idempotente."""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
lee = lambda n: open(os.path.join(AQUI, n), encoding='utf-8').read()
TXT = [("Solo consulta. Lo reparte la gerencia; la venta", "Lo reparte el gerente de cada tienda; la venta"),
       ("Lo reparte Diego en su panel (pestaña privada 'Presupuesto personas')", "Lo reparte el gerente en su página o Diego en su panel (pestaña privada 'Presupuesto personas', rp1)")]
def tienda():
    return TXT + [
    ("/* ---------- ACTIVIDADES DEL MES (actividades-mes)", lee('tienda.js') + "/* ---------- ACTIVIDADES DEL MES (actividades-mes)"),
    ("function fdsMontar(){\n", "function fdsMontar(){\n  rpRevisar();   // rp1\n"),
    ("</summary><div id=\"ppBody\"></div></details>'", "</summary><div id=\"rpLin\"></div><div id=\"ppBody\"></div></details>'"),
    ("function fdsPP(){\n", "function fdsPP(){\n  rpCargar().then(d => { const x = document.getElementById('rpLin'); if (x) x.innerHTML = d.editable ? '<button class=\"btn primary\" data-rp style=\"margin:8px 0\">' + (d.completo ? 'Cambiar el reparto de ' : 'Repartir la meta de ') + rpMesTxt(d.mes) + '</button>' : ''; }, () => {});   // rp1\n"),
    ("      '<button class=\"btn primary\" data-actv=\"' + esc(a.id + '|' + a.periodo) + '\">Ya entregué</button>');",
     "      a.id === 'PP' ? '<button class=\"btn primary\" data-rp>Repartir</button>' : '<button class=\"btn primary\" data-actv=\"' + esc(a.id + '|' + a.periodo) + '\">Ya entregué</button>');"),
    ("    actToca(linea) + ", "    rpToca(linea) + actToca(linea) + "),
    ("        bt('Ya entregué', 'data-actv=\"' + esc(a.id + '|' + a.periodo) + '\"'))); });",
     "        a.id === 'PP' ? bt('Repartir la meta', 'data-rp') : bt('Ya entregué', 'data-actv=\"' + esc(a.id + '|' + a.periodo) + '\"'))); });"),
    ("    /* 5. Actividades del mes (caja chica y otras) */\n",
     "    /* rp1: meta del equipo por repartir o persona nueva sin meta */\n    const rp = rpAviso(); if (rp) out.push(sl(3, '<div class=\"tk-pic\">' + rp.ic + '</div>', esc(rp.k), esc(rp.t), esc(rp.d), bt(rp.b, 'data-rp')));\n    /* 5. Actividades del mes (caja chica y otras) */\n"),
    ("</style>", lee('tienda.css') + "</style>"),
    ]
def pares(f, s):
    b = os.path.basename(f).lower()
    if b.startswith('portalapi'): return [("  // Panel de supervisores (Panel.html)\n", "  apiRepartoTienda: (a) => apiRepartoTienda(...a),   // rp1 (PresupuestoReparto.gs)\n  apiRepartoGuardar: (a) => apiRepartoGuardar(...a),   // rp1\n  apiMetaAsesores: (a) => apiMetaAsesores(...a),   // rp1\n  // Panel de supervisores (Panel.html)\n")]
    if b.startswith('asesores'): return [("P[n].meta = pres ? asPct_(r[4]) * pres : asNum_(r[5]);", "P[n].meta = pres ? asNum_(String(r[4]).replace('%', '')) / 100 * pres : asNum_(r[5]);   /* rp1: siempre viene en %, también 1 o menos */")]
    return TXT if 'panel' in b else tienda()
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8', newline='').read()
    if 'rp1' in s: print(f, 'ya tenía rp1'); continue
    for a, b in pares(f, s):
        n = s.count(a)
        if n != 1 and a != '</style>': sys.exit(f'ERROR {f}: {n} veces: {a[:80]}')
        s = s.replace(a, b, 1)
    open(f, 'w', encoding='utf-8', newline='').write(s); print(f, 'OK rp1')
