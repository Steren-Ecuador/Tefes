#!/usr/bin/env python3
"""ci1 (21-dic-2026, Diego): consejo del día por asesor y resumen por tienda en todas las pantallas.
Idempotente: revisa todas las anclas antes de escribir y guarda respaldo fuera de la carpeta.
Uso:  python3 aplicar_ci1.py <proyecto_clasp>                      (Index.html, Panel.html, PortalApi.gs, Consejos.gs)
      python3 aplicar_ci1.py --sitio <carpeta del sitio>           (tienda.html, panel.html, asesor.html)
      python3 aplicar_ci1.py --admin <index.html del admin>"""
import sys, os, shutil
MARCA = '/* ci1 */'
CSS = """<style>/* ci1 */
.ci{background:var(--surface,var(--card,#fff));border:1px solid var(--line,#e3e7eb);border-radius:14px;padding:14px 16px;margin:0 0 12px;color:inherit;font-size:14.5px;line-height:1.45}
.ci-h{font-weight:700;color:var(--brand,#0078be);font-size:13.5px;margin-bottom:6px}
.ci p{margin:0 0 8px}
.ci ul{list-style:none;margin:0;padding:0}.ci li{border-top:1px solid var(--line,#e3e7eb);padding:8px 0}.ci li b{display:block}
.ci-pie{border-top:1px solid var(--line,#e3e7eb);padding-top:8px;font-size:12px;opacity:.7}
.ci summary{cursor:pointer;padding:8px 0;font-weight:600}.ci>details>summary{padding:0;color:var(--brand,#0078be);font-weight:700}
.ci details details{border-top:1px solid var(--line,#e3e7eb)}.ci>details[open]>summary{margin-bottom:8px}
.ci-t{float:right;font-size:12.5px;font-weight:600}.ci-ok{color:var(--ok,#1a8f5a)}.ci-ba{color:var(--warn,#b4650a)}
.tk-d .ci-l{margin:6px 0 0;padding:0;list-style:none}.tk-d .ci-l li{padding:5px 0;border-top:1px solid rgba(255,255,255,.2)}
.tk-s.tk-apr2 .ci-l li{padding:3px 0;font-size:12.5px;line-height:1.3}
</style>
"""
FN = """/* ci1 */ const ciB = s => esc(s).replace(/\\*\\*(.+?)\\*\\*/g, '<b>$1</b>');
const ciLista = (c, k) => '<ul class="' + (k || '') + '">' + (c.p || []).map(a => '<li><b>' + esc(a[0]) + '</b> ' + ciB(a[1] || '') + '</li>').join('') + '</ul>';
"""
FN_ASE = FN + """function ciAsesorHtml(c){ return !c || !c.r ? '' : '<div class="ci"><div class="ci-h">✨ Tu consejo de hoy</div><p>' + ciB(c.r) + '</p>' + ciLista(c) + (c.pie ? '<div class="ci-pie">' + esc(c.pie) + '</div>' : '') + '</div>'; }
"""
FN_PAN = FN + """function ciPanelHtml(L){ if (!L || !L.length) return '';
  const lento = c => /subir el ritmo/.test(c.r), n = L.filter(lento).length;
  return '<div class="ci"><details><summary>✨ Cómo van las tiendas hoy' + (n ? ' · ' + n + (n === 1 ? ' debe' : ' deben') + ' subir el ritmo' : '') + '</summary>' +
    L.map(c => '<details><summary>' + esc(c.tienda) + '<span class="ci-t ' + (lento(c) ? 'ci-ba' : 'ci-ok') + '">' + esc((c.r.match(/\\*\\*([\\d,]+ %)\\*\\*/) || ['', '✓'])[1]) + (lento(c) ? ' · subir el ritmo' : ' · buen ritmo') + '</span></summary><p>' + ciB(c.r) + '</p>' + ciLista(c) + '</details>').join('') +
    (L[0].pie ? '<div class="ci-pie">' + esc(L[0].pie) + '</div>' : '') + '</details></div>'; }
const CI = {dato: '', tiendas: ''};
function ciPintar(k, h){ CI[k] = h; const el = document.getElementById('datoDia'); if (el) el.innerHTML = CI.dato + CI.tiendas; }
"""
FN_ADM = FN_PAN + """function ciDeFilas(v){ const F = (v || []).slice(1).map(r => { let f = String(r[0] || '').trim(); const k = f.match(/^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})/); if (k) f = k[3] + '-' + k[2].padStart(2, '0') + '-' + k[1].padStart(2, '0'); return [f.slice(0, 10)].concat(r.slice(1)); });
  const hoy = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Guayaquil'}).format(new Date()), H = F.filter(r => r[0] === hoy), pie = H.find(r => r[1] === 'Pie' && r[3] === 'Tienda');
  return H.filter(r => r[1] === 'Tienda' && r[4]).map(r => ({tienda: r[2], r: r[4], p: String(r[5] || '').split('\\n').map(l => l.split(' :: ')).filter(a => a[0]), pie: pie ? pie[4] : ''})); }
"""
A_CSS = '<style>.dato-dia{display:flex'
A_FN = 'function datoHtml(x){ /* dd1 */'
TIENDA = [(A_CSS, CSS + A_CSS), (A_FN, FN + A_FN),
  ("    /* 2. Anuncios sin confirmar: uno por pantalla */\n",
   """    /* ci1: qué hacer hoy en la tienda */
    const ci = S.ci; if (ci && ci.r) out.push(sl(5, '<div class="tk-pic">✨</div>', 'Consejo del día', 'Qué hacer hoy', ciB(ci.r.split('. ').pop()) + ciLista(ci, 'ci-l')));
    /* 2. Anuncios sin confirmar: uno por pantalla */
"""),
  ("  if (S.data && S.vista === 'inicio') renderInicio();\n})();\n/* /tk1 */",
   """  if (S.data && S.vista === 'inicio') renderInicio();
  /* ci1: el consejo llega aparte; si falla o no hay, el Inicio queda como siempre */
  Promise.resolve().then(() => api('apiConsejoTienda')).then(c => { S.ci = c; const f = document.getElementById('tkFeed'); if (c && S.data && S.vista === 'inicio' && f && f.scrollTop < 40 && $('#tkVentas').hidden) renderInicio(); }).catch(() => {});
})();
/* /tk1 */""")]
PANEL = [(A_CSS, CSS + A_CSS), (A_FN, FN_PAN + A_FN),
  ("    api('apiDatoPanel').then(x => { const el = $('#datoDia'); if (el) el.innerHTML = datoHtml(x); }).catch(() => {});   // dd1c\n",
   "    api('apiDatoPanel').then(x => ciPintar('dato', datoHtml(x))).catch(() => {});   // dd1c\n    Promise.resolve().then(() => api('apiConsejosPanel')).then(x => ciPintar('tiendas', ciPanelHtml(x))).catch(() => {});   // ci1\n")]
ADMIN = [(A_CSS, CSS + A_CSS), (A_FN, FN_ADM + A_FN),
  ("then(v => { const el = $('#datoDia'); if (el) el.innerHTML = datoHtml(datoDeFilas(v)); }).catch(() => {});   // dd1c\n",
   "then(v => ciPintar('dato', datoHtml(datoDeFilas(v)))).catch(() => {});   // dd1c\n  g(\"'Consejos IA'!A1:F\", CLAVES).then(v => ciPintar('tiendas', ciPanelHtml(ciDeFilas(v)))).catch(() => {});   // ci1\n")]
ASESOR = [(A_CSS, CSS + A_CSS), (A_FN, FN_ASE + A_FN),
  ("    $('#main').insertAdjacentHTML('afterbegin', datoHtml(d.dato));   // dd1\n",
   """    $('#main').insertAdjacentHTML('afterbegin', '<div id="ciBox"></div>'); ciCargar(yo);   // ci1
    $('#main').insertAdjacentHTML('afterbegin', datoHtml(d.dato));   // dd1
"""),
  ("function pintarAs(d, yo){\n",
   """/* ci1: el consejo llega aparte; si falla o no hay, no se muestra nada */
let ciDe = null;
function ciCargar(yo){
  const pon = () => { const el = $('#ciBox'); if (el && ciDe && ciDe.yo === yo) el.innerHTML = ciAsesorHtml(ciDe.c); };
  if (ciDe && ciDe.yo === yo) return pon();
  ciDe = {yo: yo, c: null};
  Promise.resolve().then(() => llamar('apiConsejoAsesor', TOKEN, yo)).then(c => { if (ciDe && ciDe.yo === yo) { ciDe.c = c; pon(); } }).catch(() => { ciDe = null; });
}
function pintarAs(d, yo){
""")]
PORTAL = [("  apiPanel: (a) => apiPanel(...a),\n",
  "  apiPanel: (a) => apiPanel(...a),\n  apiConsejoAsesor: (a) => apiConsejoAsesor(...a),   /* ci1 */\n  apiConsejoTienda: (a) => apiConsejoTienda(...a),\n  apiConsejosPanel: (a) => apiConsejosPanel(...a),\n")]

def preparar(ruta, cambios):
    s = open(ruta, encoding='utf-8').read()
    if MARCA in s: print(os.path.basename(ruta), 'ya tenía ci1'); return None
    for a, b in cambios:
        n = s.count(a)
        if n != 1: sys.exit('ERROR %s: el ancla "%s" está %d veces. No se cambió nada.' % (os.path.basename(ruta), a.strip()[:60], n))
        s = s.replace(a, b, 1)
    return s

def aplicar(lista, extra=(), respaldo=None):
    listos = [(r, preparar(r, c)) for r, c in lista]
    if respaldo and any(s for _, s in listos):
        os.makedirs(respaldo, exist_ok=True)
        for r, s in listos:
            d = os.path.join(respaldo, os.path.basename(r))
            if s and not os.path.exists(d): shutil.copy2(r, d)
    for r, s in listos:
        if s: open(r, 'w', encoding='utf-8').write(s); print(os.path.basename(r), 'OK ci1')
    for r, t in extra: open(r, 'w', encoding='utf-8').write(t); print(os.path.basename(r), 'OK ci1')

if __name__ == '__main__':
    if sys.argv[1] == '--sitio':
        R = sys.argv[2]; aplicar([(os.path.join(R, f), c) for f, c in (('tienda.html', TIENDA), ('panel.html', PANEL), ('asesor.html', ASESOR))])
    elif sys.argv[1] == '--admin': aplicar([(sys.argv[2], ADMIN)])
    else:
        P = os.path.abspath(sys.argv[1]); local = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Consejos.gs')
        gs = open(local, encoding='utf-8').read()
        if 'function apiConsejosPanel' not in gs: sys.exit('ERROR: Consejos.gs incompleto. No se cambió nada.')
        aplicar([(os.path.join(P, 'Index.html'), TIENDA), (os.path.join(P, 'Panel.html'), PANEL), (os.path.join(P, 'PortalApi.gs'), PORTAL)],
                [(os.path.join(P, 'Consejos.gs'), gs)], os.path.join(os.path.dirname(P), 'respaldo_antes_ci1'))
