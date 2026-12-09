#!/usr/bin/env python3
"""ac5 (9-dic-2026, Diego): las entregas de las tiendas (Actividades del mes: caja chica, horario) salen en
Supervisión › Calendario, en su día límite, con cuántas tiendas entregaron (y las de los próximos meses, en gris).
Idempotente. Uso: python3 aplicar_ac5.py <proyecto_clasp>  |  --panel <panel.html>  |  --admin <index.html del admin>"""
import sys, os
MARCA = '/* ac5: entregas en el calendario */'

CSS = '<style>/* ac5 */.cal-chip.act{border-left:0;border-radius:999px;background:color-mix(in srgb,var(--c) 16%,var(--surface,#fff));color:var(--c);font-weight:700}</style>'

FUN = MARCA + r'''
  const ACT_M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const sigP = p => { let y = +p.slice(0, 4), m = +p.slice(5, 7) + 1; if (m > 12) { m = 1; y++; } return y + '-' + p2(m); };
  const venceP = (p, dia) => { const d = new Date(+p.slice(0, 4), +p.slice(5, 7), Math.min(dia, 28), 12); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1); return isoD(d); };
  const txtP = (s, p) => String(s).replace(/\{mes\}/g, ACT_M[+p.slice(5, 7) - 1]).replace(/\{mes_sig\}/g, ACT_M[+p.slice(5, 7) % 12]);
  function actTodas() {
    const L = window.ACT_CAL || [], out = L.slice(), ya = new Set(L.map(a => a.id + '|' + a.periodo)), defs = {};
    L.forEach(a => { if (a.id && a.periodo && a.plantilla && a.dia) defs[a.id] = a; });
    Object.values(defs).forEach(a => { let p = a.periodo; for (let i = 0; i < 4; i++) { p = sigP(p); if (!ya.has(a.id + '|' + p)) out.push({id: a.id, periodo: p, titulo: txtP(a.plantilla, p), vence: venceP(p, a.dia), tiendas: null}); } });
    return out;
  }
  function actDia(d) {
    return actTodas().filter(a => a.vence === d).map(a => {
      const corto = String(a.titulo).replace(/^(Reporte de |Planificar el )/i, '').replace(/ de \w+$/, ''), nom = corto.charAt(0).toUpperCase() + corto.slice(1);
      if (!a.tiendas) return {a, col: '#868e96', ch: nom, txt: 'Se abre el 25 de ' + ACT_M[+a.periodo.slice(5, 7) - 1] + '.', pill: ''};
      const ok = a.tiendas.filter(t => t.hecho).length, n = a.tiendas.length, falta = a.tiendas.filter(t => !t.hecho).map(t => t.tienda);
      const col = ok === n ? '#2b8a3e' : d < hoy() ? '#e03131' : '#f08c00';
      return {a, col, ch: (ok === n ? '✓ ' : '') + nom + ' ' + ok + '/' + n, txt: falta.length ? 'Falta: ' + falta.join(', ') : 'Entregaron todas las tiendas.', pill: ok + ' de ' + n};
    });
  }
  const actFila = x => `<div class="cal-fila"><span class="av" style="background:${x.col};color:#fff">📋</span><span class="cal-fi-t"><b>${e(x.a.titulo)}</b><small>Entrega de las tiendas · ${e(x.txt)}</small></span>${x.pill ? `<span class="pill" style="background:${x.col};color:#fff">${e(x.pill)}</span>` : ''}</div>`;
'''

def parche(f, admin):
    s = open(f, encoding='utf-8').read()
    if MARCA in s: print(os.path.basename(f), 'ya tenía ac5'); return
    def rep(viejo, nuevo):
        nonlocal s
        if s.count(viejo) != 1: sys.exit('ERROR %s: ancla %d veces: %r' % (f, s.count(viejo), viejo[:90]))
        s = s.replace(viejo, nuevo, 1)
    rep("      if (FER[d]) items.push(chip(FER[d], 'fer', '#9c36b5'));\n",
        "      if (FER[d]) items.push(chip(FER[d], 'fer', '#9c36b5'));\n      actDia(d).forEach(x => items.push(chip(x.ch, 'act', x.col, x.a.titulo + ' · ' + x.txt)));   // ac5\n")
    rep("      ${L.map(fila).join('')}${S.map(", "      ${actDia(d).map(actFila).join('')}${L.map(fila).join('')}${S.map(")
    rep("${!L.length && !S.length ? '<div class=\"empty\">Nada este día.</div>' : ''}", "${!L.length && !S.length && !actDia(d).length ? '<div class=\"empty\">Nada este día.</div>' : ''}")
    rep('<span><i class="cal-dot" style="background:#9c36b5"></i>Feriado</span>', '<span><i class="cal-dot" style="background:#9c36b5"></i>Feriado</span><span><i class="cal-dot" style="background:#f08c00"></i>Entrega de tiendas</span>')
    rep('  function fila(v) {\n', FUN + '  function fila(v) {\n')
    # los datos de Actividades del mes quedan para el calendario
    rep('/* ac4: actividades solo pendientes */\n', '/* ac4: actividades solo pendientes */\n  window.ACT_CAL = L;   // ac5\n')
    if admin: rep('L.push({titulo: a.titulo.replace(', 'L.push({id: a.id, periodo: p, dia: a.dia, plantilla: a.titulo, titulo: a.titulo.replace(')
    rep('</head>', CSS + '\n</head>')
    open(f, 'w', encoding='utf-8').write(s); print(os.path.basename(f), 'OK ac5')

def gs(P):
    p = os.path.join(P, 'Actividades.gs'); s = open(p, encoding='utf-8').read()
    if 'plantilla: a.titulo' in s: print('Actividades.gs ya tenía ac5'); return
    a = 'vence: actVence_(p, a.dia), tiendas: filas});'
    if s.count(a) != 1: print('AVISO: Actividades.gs sin ancla; el calendario no mostrará los meses que vienen'); return
    open(p, 'w', encoding='utf-8').write(s.replace(a, 'vence: actVence_(p, a.dia), dia: a.dia, plantilla: a.titulo, tiendas: filas});')); print('Actividades.gs OK ac5')

if sys.argv[1] == '--panel': parche(sys.argv[2], False)
elif sys.argv[1] == '--admin': parche(sys.argv[2], True)
else: parche(os.path.join(sys.argv[1], 'Panel.html'), False); gs(sys.argv[1])
