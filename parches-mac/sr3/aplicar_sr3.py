# sr3 (Diego 8-dic-2026): fila "Total nacional" (10 tiendas + Bodega Quito + Bodega Guayaquil) al final del
# "Resumen de todas las tiendas" (Mercadería > Consultar stock). Códigos con stock = códigos DISTINTOS con stock en
# cualquiera de los 12 puntos (no suma). Valor a costo solo donde ya está sr2 (admin privado).
# Uso: python3 aplicar_sr3.py <archivo.html> [...]   (idempotente; necesita sr1)
import sys
A_FILA = "      const fila = (r, i) => '<tr' + (i === 10 ? ' class=\"sr-bod\"' : '')"
NA = ("      const B = R.slice(10), NA = {u: T.u + B[0].u + B[1].u, v: T.v + B[0].v + B[1].v, c: (T.c || 0) + (B[0].c || 0) + (B[1].c || 0),   // sr3 total nacional\n"
      "        k: c.d.filter(p => { for (let i = 0; i < 12; i++) if ((Number(p[12 + i]) || 0) > 0) return true; return false; }).length};\n")
A_FIN = "R.slice(10).map((r, j) => fila(r, 10 + j)).join('') + '</tbody>"
def fin(costo):
    return ("R.slice(10).map((r, j) => fila(r, 10 + j)).join('') + '<tr class=\"sr-nac\"><td class=\"store\">Total nacional</td><td class=\"num\">' + n0(NA.u) + '</td><td class=\"num\">' + d0(NA.v) + '</td>' + "
            + ("(C ? '<td class=\"num\">' + d0(NA.c) + '</td>' : '') + " if costo else "")
            + "'<td class=\"num\">' + n0(NA.k) + '</td><td></td></tr></tbody>")
CSS_A = "#srBox .sr-bod td{border-top:2px solid var(--line)}\n"
CSS_N = CSS_A + "#srBox .sr-nac td{font-weight:800;border-top:2px solid var(--ink,#111);background:rgba(0,120,190,.06)}   /* sr3 */\n"
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if 'sr3 total nacional' in s: print('ya estaba:', f); continue
    for k in (A_FILA, A_FIN, CSS_A): assert s.count(k) == 1, f + ': no encontré ' + k[:50]
    costo = 'sr2: costo SOLO en el admin' in s
    s = s.replace(A_FILA, NA + A_FILA).replace(A_FIN, fin(costo)).replace(CSS_A, CSS_N)
    open(f, 'w', encoding='utf-8').write(s); print('sr3 aplicado' + (' (con costo)' if costo else '') + ':', f)
