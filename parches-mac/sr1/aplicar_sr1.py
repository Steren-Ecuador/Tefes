# sr1 (Diego 7-dic-2026): en Mercadería > Consultar stock, debajo del botón, un resumen general por tienda y bodega
# (unidades, valor a PVP, códigos con stock, Top 150 en cero) con los mismos datos cifrados de Consultar stock (afCatalogo).
# Sin costo: sirve igual en admin, supervisores (Panel.html) y el espejo de GitHub (panel.html).
# Uso: python3 aplicar_sr1.py <archivo.html> [...]   (idempotente)
import sys
OLD = "    if (w.innerHTML !== h) w.innerHTML = h;\n    if (!u) setTimeout(() => { if (MN_SUB.inventario === 'stock' && !el.hidden) mrcStock(el); }, 1500);\n  }\n"
NEW = """    let b = w.querySelector(':scope > .mrc-b'); if (!b) { w.innerHTML = '<div class="mrc-b"></div><div id="srBox"></div>'; b = w.firstChild; }   // sr1
    if (b.innerHTML !== h) b.innerHTML = h;
    srResumen(w.querySelector('#srBox'));   // sr1
    if (!u) setTimeout(() => { if (MN_SUB.inventario === 'stock' && !el.hidden) mrcStock(el); }, 1500);
  }
  /* sr1 (Diego 7-dic-2026): resumen general de stock por tienda y bodega, del mismo dato de Consultar stock */
  function srResumen(box){
    if (!box || box.dataset.c === '1' || (box.dataset.t && Date.now() - box.dataset.t < 15 * 60e3)) return;
    if (box.dataset.t && typeof st !== 'undefined') st.afCat = null;   // más de 15 min: vuelve a leer el stock
    box.dataset.c = '1'; if (!box.innerHTML) box.innerHTML = '<div class="skeleton">Cargando el resumen de stock…</div>';
    const N = ['Mall Sol', 'Urdesa', 'Samborondón', 'Condado', 'Mall Jardín', 'Portal', 'Scala', 'Megakywi', 'Megamaxi', 'Tumbaco', 'Bodega Quito', 'Bodega Guayaquil'];
    const n0 = x => Math.round(x).toLocaleString('es-EC'), d0 = x => '$' + Math.round(x).toLocaleString('es-EC');
    afCatalogo().then(c => {
      const R = N.map(() => ({u: 0, v: 0, k: 0, z: []}));
      c.d.forEach(p => { for (let i = 0; i < 12; i++) { const s = Number(p[12 + i]) || 0, r = R[i];
        if (s > 0) { r.u += s; r.v += s * (Number(p[3]) || 0); r.k++; } else if (p[6] === 1 && i < 10) r.z.push(p); } });
      const T = R.slice(0, 10).reduce((a, r) => ({u: a.u + r.u, v: a.v + r.v}), {u: 0, v: 0});
      const fila = (r, i) => '<tr' + (i === 10 ? ' class="sr-bod"' : '') + '><td class="store">' + esc(N[i]) + '</td><td class="num">' + n0(r.u) + '</td><td class="num">' + d0(r.v) + '</td><td class="num">' + n0(r.k) + '</td><td class="num">' +
        (i > 9 ? '' : r.z.length ? '<details><summary>' + r.z.length + '</summary><div class="small">' + r.z.slice().sort((a, b) => a[0].localeCompare(b[0])).map(p => '<div><b>' + esc(p[0]) + '</b> ' + esc(p[1]) + '</div>').join('') + '</div></details>' : '<span class="zero">0</span>') + '</td></tr>';
      box.innerHTML = '<div class="sr-h"><b>Resumen de todas las tiendas</b><span class="small faint">Stock del ERP al ' + esc(c.fecha || '') + '</span></div>' +
        '<div class="scroll"><table class="sr-t"><thead><tr><th>Tienda</th><th class="num">Unidades</th><th class="num">Valor a PVP</th><th class="num">Códigos con stock</th><th class="num">Top 150 en cero</th></tr></thead><tbody>' +
        R.slice(0, 10).map(fila).join('') + '<tr class="sr-tot"><td class="store">Total tiendas</td><td class="num">' + n0(T.u) + '</td><td class="num">' + d0(T.v) + '</td><td></td><td></td></tr>' +
        R.slice(10).map((r, j) => fila(r, 10 + j)).join('') + '</tbody></table></div>' +
        '<p class="small faint" style="margin:6px 0 0">Top 150 = los más vendidos. Toca el número para ver cuáles están en cero.</p>';
      box.dataset.t = Date.now(); box.dataset.c = '';
    }).catch(e => { box.dataset.c = ''; box.dataset.t = ''; box.innerHTML = '<p class="small faint">No se pudo cargar el resumen de stock (' + esc(e.message || e) + ').</p>'; });
  }
"""
CSS_OLD = "#stockBtn{display:none!important}\n"
CSS_NEW = CSS_OLD + """/* sr1: resumen de stock */
#srBox{margin-top:14px}
#srBox .sr-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 6px}
#srBox .sr-t td,#srBox .sr-t th{white-space:nowrap}
#srBox .sr-tot td{font-weight:700;border-top:2px solid var(--line)}
#srBox .sr-bod td{border-top:2px solid var(--line)}
#srBox details summary{cursor:pointer;color:#c0392b;font-weight:700}
#srBox .sr-t td{vertical-align:top}
#srBox details div.small{text-align:left;white-space:normal;max-width:340px;max-height:240px;overflow:auto;margin-top:4px}
"""
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if 'sr1 (Diego 7-dic-2026)' in s: print('ya estaba:', f); continue
    assert s.count(OLD) == 1, f + ': no encontré mrcStock'
    assert s.count(CSS_OLD) == 1, f + ': no encontré el CSS de mrc1'
    s = s.replace(OLD, NEW).replace(CSS_OLD, CSS_NEW)
    open(f, 'w', encoding='utf-8').write(s); print('sr1 aplicado:', f)
