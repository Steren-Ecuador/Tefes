#!/usr/bin/env python3
"""ac4 (7-dic-2026, Diego): "Actividades del mes" pasa de Inicio a Supervisión y muestra SOLO lo que falta entregar,
agrupado por tienda. Lo ya entregado no se muestra; abajo una línea con cuántas entregaron este mes.
Idempotente. Uso: python3 aplicar_ac4.py <proyecto_clasp>  |  --panel <panel.html>  |  --admin <index.html del admin>"""
import sys, os, re
MARCA = '/* ac4: actividades solo pendientes */'

CSS = r'''<style>/* ac4 */
.ac4-s{margin:2px 0 10px}.ac4-s b{font-size:22px;background:#ffd84a;color:#101418;padding:1px 8px;border-radius:4px;margin-right:6px}
.ac4-ok{font-weight:700;color:#1a7f4b;padding:6px 0 10px}
.ac4-t{display:grid;grid-template-columns:150px minmax(0,1fr);gap:8px;align-items:start;padding:9px 0;border-top:1px solid rgba(127,127,127,.2)}
.ac4-t>b{padding-top:3px}.ac4-t .act-chips{margin-top:0}.act-c.ac4-p{background:#fff4d6;color:#8a5a00;font-weight:600}
.ac4-f{margin-top:10px}
@media(max-width:600px){.ac4-t{grid-template-columns:1fr;gap:4px}}
</style>'''

RENDER = MARCA + r'''
  sec.hidden = false;
  const fdA = i => { const d = new Date(i + 'T12:00'); return DIAS_S[d.getDay()].toLowerCase() + ' ' + d.getDate() + ' ' + MESES_S[d.getMonth()]; };
  const mes0 = hoy.slice(0, 7) + '-01', P = {};
  L.forEach(a => a.tiendas.forEach(t => { if (!t.hecho) (P[t.tienda] = P[t.tienda] || []).push({titulo: a.titulo, vence: a.vence, tarde: hoy > a.vence, viejo: a.vence < mes0}); }));
  const T = Object.keys(P).sort((a, b) => P[b].length - P[a].length || a.localeCompare(b)), n = T.reduce((s, t) => s + P[t].length, 0);
  const cur = L.filter(a => a.vence >= mes0);
  el.innerHTML = (n ? '<div class="ac4-s"><b>' + n + '</b><span class="small muted">' + (n === 1 ? 'pendiente' : 'pendientes') + ' en ' + T.length + (T.length === 1 ? ' tienda' : ' tiendas') + '</span></div>' :
      '<div class="ac4-ok">✓ Todas las tiendas están al día.</div>') +
    T.map(t => '<div class="ac4-t"><b>' + esc(t) + '</b><div class="act-chips">' + P[t].map(x => '<span class="act-c ' + (x.tarde ? 'tarde' : 'ac4-p') + '">' + esc(x.titulo) +
      ' · ' + (x.viejo ? 'atrasado desde el ' : x.tarde ? 'venció el ' : 'hasta el ') + fdA(x.vence) + '</span>').join('') + '</div></div>').join('') +
    (cur.length ? '<div class="small faint ac4-f">Este mes entregaron: ' + cur.map(a => esc(a.titulo) + ' ' + a.tiendas.filter(t => t.hecho).length + ' de ' + a.tiendas.length).join(' · ') + '.</div>' : '');
}'''

SEC = ('    <section class="panel" id="actividades" hidden><!-- ac4 -->\n'
       '      <div class="panel-h"><h2>Actividades del mes</h2><span class="small faint">Solo lo que falta entregar. Lo entregado no se muestra.</span></div>\n'
       '      <div id="acBody"></div>\n    </section>\n')

def parche(f, admin):
    s = open(f, encoding='utf-8').read()
    if MARCA in s: print(os.path.basename(f), 'ya tenía ac4'); return
    def rep(viejo, nuevo):
        nonlocal s
        if s.count(viejo) != 1: sys.exit('ERROR %s: ancla %d veces: %r' % (f, s.count(viejo), viejo[:90]))
        s = s.replace(viejo, nuevo, 1)
    # 1) sacar la sección de Inicio
    s, k = re.subn(r'\n    <section class="panel" id="actividades" hidden>.*?</section>', '', s, count=1, flags=re.S)
    if k != 1: sys.exit('ERROR %s: no encontré la sección actividades' % f)
    # 2) vista nueva en Supervisión
    rep('    <button data-v="consultorias" title="Pendientes de las consultorías de Gerardo Rivero">Consultorías</button>\n',
        '    <button data-v="consultorias" title="Pendientes de las consultorías de Gerardo Rivero">Consultorías</button>\n    <button data-v="actividades" title="Lo que cada tienda debe entregar: caja chica, horario">Actividades del mes</button>\n')
    rep('  <div class="view" data-view="consultorias" hidden><!-- co1 -->\n',
        '  <div class="view" data-view="actividades" hidden><!-- ac4 -->\n' + SEC + '  </div>\n\n  <div class="view" data-view="consultorias" hidden><!-- co1 -->\n')
    # 3) menú: fuera de Inicio, dentro de Supervisión
    rep(', ["hoy", "act", "Actividades del mes"]]', ']')
    rep('["consultorias", "", "Consultorías"]', '["consultorias", "", "Consultorías"], ["actividades", "", "Actividades del mes"]')
    rep('"calendario", "consultorias"', '"calendario", "consultorias", "actividades"')
    # 4) permisos por perfil: misma clave de antes
    rep("'hoy|act': 'inicio/actividades',", "'hoy|act': 'inicio/actividades', 'actividades|': 'inicio/actividades',")
    # 5) vista registrada y se repinta al entrar
    if admin: rep("const VISTAS = ['supervision','hoy','calendario','consultorias',", "const VISTAS = ['supervision','hoy','calendario','consultorias','actividades',")
    else: rep("const VISTAS = ['hoy','calendario','consultorias',", "const VISTAS = ['hoy','calendario','consultorias','actividades',")
    rep("  if (v === 'consultorias') coCargar(true);   // co1\n",
        "  if (v === 'consultorias') coCargar(true);   // co1\n  if (v === 'actividades') renderActividades();   // ac4\n")
    # 6) dibujo: solo pendientes por tienda
    i = s.index('function renderActividades(){'); j = s.index('  sec.hidden = !L.length; if (!L.length) return;', i); k2 = s.index('\n}\n', j)
    s = s[:j] + RENDER + s[k2 + 2:]
    rep('</head>', CSS + '\n</head>')
    open(f, 'w', encoding='utf-8').write(s); print(os.path.basename(f), 'OK ac4')

if sys.argv[1] == '--panel': parche(sys.argv[2], False)
elif sys.argv[1] == '--admin': parche(sys.argv[2], True)
else: parche(os.path.join(sys.argv[1], 'Panel.html'), False)
