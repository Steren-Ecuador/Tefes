#!/usr/bin/env python3
"""imp1 (11-dic-2026, Diego): en la supervisión, los puntos B06 y C08 muestran lo vendido por la tienda
de cada producto de impulso del mes contra su meta (pestaña 'Impulso vendido' de CLAVES).
Idempotente. Uso: python3 aplicar_imp1.py <proyecto_clasp>  |  --tienda <tienda.html>"""
import sys, os
MARCA = '/* imp1 */'

VIEJO_JS = "  if ((p.id === 'B06' || p.id === 'C08') && v.impulso && v.impulso.length) return {filas: v.impulso.map(i => [i.producto + ' ($' + i.pvp + ')', 'Meta ' + i.meta + ' u.']), titulo:'Productos de impulso del mes', dato: null};\n"
NUEVO_JS = MARCA + r"""
  if ((p.id === 'B06' || p.id === 'C08') && v.impulso && v.impulso.length) {
    if (!v.impulso.some(i => i.vendido != null)) return {filas: v.impulso.map(i => [i.producto + ' ($' + i.pvp + ')', 'Meta ' + i.meta + ' u.']), titulo:'Productos de impulso del mes', dato: null};
    const al = v.impulsoAl ? ' al ' + v.impulsoAl.slice(8,10) + '/' + v.impulsoAl.slice(5,7) : cierre;
    const dia = v.impulsoAl ? Number(v.impulsoAl.slice(8,10)) : v.diasTrans, ritmo = v.diasMes ? Math.min(1, dia / v.diasMes) : 1;
    const ven = v.impulso.reduce((s, i) => s + (i.vendido || 0), 0), met = v.impulso.reduce((s, i) => s + i.meta, 0), deb = Math.round(met * ritmo);
    const filas = v.impulso.map(i => [i.producto + ' ($' + i.pvp + ')', (i.vendido || 0) + ' de ' + i.meta + ' u.' + (i.meta ? ' · ' + Math.round((i.vendido || 0) / i.meta * 100) + ' %' : '')]);
    filas.push(['Total', ven + ' de ' + met + ' u.' + (met ? ' · ' + Math.round(ven / met * 100) + ' %' : '')]);
    filas.push(['A esta altura del mes deberían llevar', deb + ' u.']);
    return {filas, titulo:'Impulso: vendido por la tienda' + al, mal: ven < deb * 0.8,
      dato:'Impulso' + al + ': ' + v.impulso.map(i => i.producto + ' ' + (i.vendido || 0) + '/' + i.meta).join(', ') + '; total ' + ven + ' de ' + met + ' u. (' + (met ? Math.round(ven / met * 100) : 0) + ' %)'};
  }
"""

def tienda(f):
    s = open(f, encoding='utf-8').read()
    if MARCA in s: print(os.path.basename(f), 'ya tenía imp1'); return
    if s.count(VIEJO_JS) != 1: sys.exit('ERROR %s: ancla de B06/C08 %d veces' % (f, s.count(VIEJO_JS)))
    open(f, 'w', encoding='utf-8').write(s.replace(VIEJO_JS, NUEVO_JS, 1)); print(os.path.basename(f), 'OK imp1')

def ventas(P):
    p = os.path.join(P, 'Ventas.gs'); s = open(p, encoding='utf-8').read()
    if 'Impulso vendido' in s: print('Ventas.gs ya tenía imp1'); return
    a = "  const impulso = im.filter(i => i.mes === out.mes).map(i => ({producto: i.producto, meta: i.meta, pvp: i.pvp}));\n"
    b = "      impulso: impulso\n"
    if s.count(a) != 1 or s.count(b) != 1: sys.exit('ERROR Ventas.gs: anclas %d/%d' % (s.count(a), s.count(b)))
    s = s.replace(a, a + "  const ivend = {}; let ivAl = '';   // imp1: Mes, Tienda, Producto, Unidades, Al día\n"
        "  leer('Impulso vendido').forEach(r => { if (mes(r[0]) !== out.mes) return; ivend[String(r[1]).trim() + '|' + String(r[2]).trim()] = Number(r[3]) || 0; const d = dia(r[4]); if (d > ivAl) ivAl = d; });\n", 1)
    s = s.replace(b, "      impulso: impulso.map(i => { const k = v.tienda + '|' + i.producto; return Object.assign({}, i, {vendido: k in ivend ? ivend[k] : null}); }), impulsoAl: ivAl || null\n", 1)
    s = s.replace("c = cache.get('ventas_v2')", "c = cache.get('ventas_v3')").replace("cache.put('ventas_v2'", "cache.put('ventas_v3'").replace("remove('ventas_v2')", "remove('ventas_v3')")
    open(p, 'w', encoding='utf-8').write(s); print('Ventas.gs OK imp1')

if sys.argv[1] == '--tienda': tienda(sys.argv[2])
else: tienda(os.path.join(sys.argv[1], 'Index.html')); ventas(sys.argv[1])
