# sr4 (Diego 27-dic-2026: "aca nos falta el costo aparte del PVP"): columna "Valor a costo" en el
# "Resumen de todas las tiendas" del panel de supervisores (Panel.html / panel.html de Tefes).
# El costo NO viaja en data.enc.js ni en el HTML: se pide a apiStockCosto (StockCosto.gs), que exige sesión y perfil.
# Si el servidor no lo entrega (sin permiso o sin publicar), la tabla sale como siempre, sin la columna.
# Uso: python3 aplicar_sr4.py <archivo.html> [...]   (idempotente; necesita sr1 y sr3)
import sys
def una(s, a, b, f):
    assert s.count(a) == 1, f + ': no encontré una sola vez: ' + a[:70]
    return s.replace(a, b)
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8', newline='').read()
    if 'sr4 costo' in s: print('ya estaba:', f); continue
    i = s.index('  function srResumen(box){'); j = s.index('  function aplicar(v){', i); b = s[i:j]
    b = una(b, "    afCatalogo().then(c => {\n",
      "    Promise.all([afCatalogo(), api('apiStockCosto', st.yo ? st.yo.nombre : '').catch(() => null)]).then(([c, K]) => {   // sr4 costo: solo si el servidor lo entrega\n"
      "      const C = K && Array.isArray(K.c) && K.c.length === 12 ? K.c : null, cc = x => C ? '<td class=\"num\">' + d0(x) + '</td>' : '';\n", f)
    b = una(b, "      const T = R.slice(0, 10).reduce((a, r) => ({u: a.u + r.u, v: a.v + r.v}), {u: 0, v: 0});\n",
      "      R.forEach((r, i) => { r.c = C ? Number(C[i]) || 0 : 0; });\n"
      "      const T = R.slice(0, 10).reduce((a, r) => ({u: a.u + r.u, v: a.v + r.v, c: a.c + r.c}), {u: 0, v: 0, c: 0});\n", f)
    b = una(b, "d0(r.v) + '</td><td class=\"num\">' + n0(r.k)", "d0(r.v) + '</td>' + cc(r.c) + '<td class=\"num\">' + n0(r.k)", f)
    b = una(b, "<th class=\"num\">Valor a PVP</th><th class=\"num\">Códigos", "<th class=\"num\">Valor a PVP</th>' + (C ? '<th class=\"num\">Valor a costo</th>' : '') + '<th class=\"num\">Códigos", f)
    b = una(b, "d0(T.v) + '</td><td></td><td></td></tr>'", "d0(T.v) + '</td>' + cc(T.c) + '<td></td><td></td></tr>'", f)
    b = una(b, "d0(NA.v) + '</td>' + '<td", "d0(NA.v) + '</td>' + cc(NA.c) + '<td", f)
    b = una(b, "esc(c.fecha || '') + '</span></div>'", "esc(c.fecha || '') + (C ? ' · Costo al ' + esc(K.f || '') : '') + '</span></div>'", f)
    open(f, 'w', encoding='utf-8', newline='').write(s[:i] + b + s[j:]); print('sr4 aplicado:', f)
