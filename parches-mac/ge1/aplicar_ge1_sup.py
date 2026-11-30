#!/usr/bin/env python3
"""ge1 para supervisores y tiendas (30-nov-2026, regla paneles iguales; en el admin ya está).
% efectividad = garantías del POS ÷ piezas oportunidad de Tableau (pestaña CLAVES 'Garantías oportunidad':
A Desde, B Hasta, C Tienda, D Piezas, E Garantías Tableau), mismo mes. 🟢 30 % o más, 🟡 20-29 %, 🔴 menos de 20 %.
Uso: python3 aplicar_ge1_sup.py <archivo>   (GarantiasTienda.gs, Panel.html/panel.html o Index.html/tienda.html)
Si el servidor todavía no manda las piezas, la pantalla queda igual que antes (sin columna)."""
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(a, b):
    global s
    assert s.count(a) == 1, ('no encontré (o hay más de uno)', a[:70], s.count(a))
    s = s.replace(a, b)

if 'function garantiasDatos_' in s:                       # ---------- servidor
    if 'ge1Op_' in s: print('ya estaba ge1 en', p); sys.exit(0)
    rep("lote7Cache_('gt1_' + hoy_()", "lote7Cache_('gt2_' + hoy_()")
    rep("    return {mesA, mesP, hasta, tomado, filas};",
        "    return {mesA, mesP, hasta, tomado, filas, op: ge1Op_(ss, meses)};   /* ge1 */")
    rep("  return {mesA: G.mesA, mesP: G.mesP, hasta: G.hasta, tomado: G.tomado, filas: G.filas.filter(r => r[2] === tienda || normSup_(r[2]) === k)};",
        "  return {mesA: G.mesA, mesP: G.mesP, hasta: G.hasta, tomado: G.tomado, filas: G.filas.filter(r => r[2] === tienda || normSup_(r[2]) === k),\n"
        "    op: (G.op || []).filter(r => r[2] === tienda || normSup_(r[2]) === k)};   /* ge1 */")
    s += """
/** ge1: piezas oportunidad de Tableau por tienda y mes (pestaña 'Garantías oportunidad'). Fila: [desde, hasta, tienda, piezas] */
function ge1Op_(ss, meses) {
  try {
    const sh = ss.getSheetByName('Garantías oportunidad'); if (!sh || sh.getLastRow() < 2) return [];
    const fe = x => { const s = String(x || '').trim(); let m = /^(\\d{4})-(\\d{2})-(\\d{2})/.exec(s); if (m) return m[0]; m = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})/.exec(s); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; };
    const n = x => { let s = String(x || '').replace(/[$\\s]/g, ''); if (s.indexOf(',') >= 0) s = s.replace(/\\./g, '').replace(',', '.'); const k = Number(s); return isNaN(k) ? 0 : k; };
    return sh.getRange(2, 1, sh.getLastRow() - 1, 4).getDisplayValues().map(r => [fe(r[0]), fe(r[1]), flashClave_(r[2]), n(r[3])])
      .filter(r => r[0] && r[2] && meses.indexOf(r[0].slice(0, 7)) >= 0);
  } catch (e) { return []; }
}
"""
elif 'function renderGar(){' in s:                         # ---------- panel de supervisores
    if '/* ge1' in s: print('ya estaba ge1 en', p); sys.exit(0)
    rep("  const L = Object.values(T).sort((a, b) => b.a.usd - a.a.usd);\n  const tot = L.reduce(",
        """  /* ge1: % efectividad = garantías POS ÷ piezas oportunidad Tableau del mismo mes */
  const OP = {}; let opH = ''; (G.op || []).forEach(r => { const m = String(r[0]).slice(0, 7), k = m === mA ? 'a' : m === mP ? 'p' : ''; if (!k) return;
    (OP[r[2]] = OP[r[2]] || {})[k] = +r[3] || 0; if (k === 'a' && String(r[1]) > opH) opH = String(r[1]); });
  const hayOp = Object.keys(OP).length > 0;
  Object.values(T).forEach(t => { const o = OP[t.tienda] || {}; ['a', 'p'].forEach(k => { t[k].pz = o[k] || 0; t[k].ef = t[k].pz ? t[k].q / t[k].pz : null; }); });
  const L = Object.values(T).sort((a, b) => hayOp ? (b.a.ef ?? -1) - (a.a.ef ?? -1) || b.a.usd - a.a.usd : b.a.usd - a.a.usd);
  const efC = v => v == null ? '<span class="zero">–</span>' : `<span class="ef ${v >= .3 ? 'g' : v >= .2 ? 'y' : 'r'}">${Math.round(v * 100)}%</span>`;
  const efCel = t => `${efC(t.a.ef)}${mP && t.p.ef != null ? `<span class="ef-p">${esc(nomMes(mP).slice(0, 3))} ${Math.round(t.p.ef * 100)}%</span>` : ''}`;
  const tot = L.reduce(""")
    rep("  const cel = v => v.q || v.usd ? `<span class=\"q\">",
        "  ['a', 'p'].forEach(k => { tot[k].pz = L.reduce((s, t) => s + (t[k].pz || 0), 0); tot[k].ef = tot[k].pz ? L.reduce((s, t) => s + (t[k].pz ? t[k].q : 0), 0) / tot[k].pz : null; });   /* ge1 */\n"
        "  const cel = v => v.q || v.usd ? `<span class=\"q\">")
    rep("<td class=\"num\">${cel(t.a)}</td>${completo ? '' : `<td class=\"num hide-sm\">${usd0.format(proy(t.a))}${flecha(t.a, t.p)}</td>`}</tr>` +",
        "<td class=\"num\">${cel(t.a)}</td>${hayOp ? `<td class=\"num\" title=\"${t.a.pz ? t.a.q + ' garantías de ' + t.a.pz + ' piezas Steren de 700 pesos MX o más' : 'Sin piezas de Tableau'}\">${efCel(t)}</td>` : ''}${completo ? '' : `<td class=\"num hide-sm\">${usd0.format(proy(t.a))}${flecha(t.a, t.p)}</td>`}</tr>` +")
    rep("<td class=\"num\">${cel(a.a)}</td>${completo ? '' : '<td class=\"hide-sm\"></td>'}</tr>`).join('')",
        "<td class=\"num\">${cel(a.a)}</td>${hayOp ? '<td></td>' : ''}${completo ? '' : '<td class=\"hide-sm\"></td>'}</tr>`).join('')")
    rep("<th class=\"num\">${esc(nomMes(mA))}${completo ? '' : ' al ' + fd(hasta)}</th>${completo ? '' : '<th class=\"num hide-sm\">Proyección</th>'}",
        "<th class=\"num\">${esc(nomMes(mA))}${completo ? '' : ' al ' + fd(hasta)}</th>${hayOp ? '<th class=\"num\">% efectividad</th>' : ''}${completo ? '' : '<th class=\"num hide-sm\">Proyección</th>'}")
    rep("<td>Total tiendas</td>${mP ? `<td class=\"num\">${cel(tot.p)}</td>` : ''}<td class=\"num\">${cel(tot.a)}</td>",
        "<td>Total tiendas</td>${mP ? `<td class=\"num\">${cel(tot.p)}</td>` : ''}<td class=\"num\">${cel(tot.a)}</td>${hayOp ? `<td class=\"num\">${efCel(tot)}</td>` : ''}")
    rep("      <div class=\"kpi\"><b>${usd.format(tot.a.usd)}</b><span>vendidos</span></div>",
        "      <div class=\"kpi\"><b>${usd.format(tot.a.usd)}</b><span>vendidos</span></div>\n      ${tot.a.ef != null ? `<div class=\"kpi\"><b>${Math.round(tot.a.ef * 100)}%</b><span>efectividad</span></div>` : ''}")
    rep("Toca una tienda para ver sus asesores.</span></div>",
        "Toca una tienda para ver sus asesores.${hayOp ? ` % efectividad = garantías del POS ÷ piezas Steren de 700 pesos MX o más (Tableau${opH ? ' al ' + fd(opH) : ''}); 🟢 30% o más, 🟡 20 a 29%, 🔴 menos de 20%.` : ''}</span></div>")
    rep("function renderGar(){",
        "/* ge1 */ (function(){ const x = document.createElement('style'); x.textContent = '.ef{display:inline-block;min-width:44px;text-align:center;font-weight:700;padding:1px 7px;border-radius:9px}.ef.g{background:#e3f4e8;color:#1d6b35}.ef.y{background:#fff1cc;color:#7a5200}.ef.r{background:#fdecec;color:#a12020}.ef-p{display:block;opacity:.7;font-size:12px;font-weight:400}'; document.head.appendChild(x); })();\nfunction renderGar(){")
elif 'function garHtml(){' in s:                            # ---------- página de la tienda
    if '/* ge1' in s: print('ya estaba ge1 en', p); sys.exit(0)
    rep("    '<div><span class=\"tiny muted\">Vendido</span><b>' + usd0.format(a.usd) + '</b></div>' +",
        "    '<div><span class=\"tiny muted\">Vendido</span><b>' + usd0.format(a.usd) + '</b></div>' +\n"
        "    (ef == null ? '' : '<div title=\"Garantías del POS ÷ piezas Steren de 700 pesos MX o más (Tableau)\"><span class=\"tiny muted\">Efectividad</span><b style=\"color:' + (ef >= .3 ? '#1d6b35' : ef >= .2 ? '#7a5200' : '#a12020') + '\">' + (ef >= .3 ? '🟢 ' : ef >= .2 ? '🟡 ' : '🔴 ') + Math.round(ef * 100) + '%</b></div>') +   /* ge1 */")
    rep("  const sube = G.mesP && p.usd ? proy >= p.usd : null;",
        "  const pzA = (G.op || []).filter(r => String(r[0]).slice(0, 7) === G.mesA).reduce((s, r) => s + (+r[3] || 0), 0), ef = pzA ? a.q / pzA : null;   /* ge1 */\n"
        "  const sube = G.mesP && p.usd ? proy >= p.usd : null;")
else:
    sys.exit('no reconozco el archivo ' + p)
open(p, 'w', encoding='utf-8').write(s)
print('ok ge1', p)
