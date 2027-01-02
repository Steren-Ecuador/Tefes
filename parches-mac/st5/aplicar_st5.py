#!/usr/bin/env python3
"""st5 (Diego 1-ene-2027): D05 se califica SOLO con las órdenes de servicio técnico trabadas de la tienda
(servidor ServicioTecnicoD05.gs > apiSTD05). 2 = ninguna · 1 = 1 o 2 · 0 = 3 o más. Sin dato o con datos de más de 3 días, a mano.
Uso: python3 aplicar_st5.py <tienda.html|Index.html|PortalApi.gs>. Idempotente."""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'apiSTD05' in s: print('ya aplicado', p); sys.exit(0)
def cambia(a, b):
    global s
    assert s.count(a) == 1, 'ancla: ' + a
    s = s.replace(a, b)
if p.endswith('.gs'):
    a = "  apiGarC07: (a) => apiGarC07(...a),\n"
    cambia(a, a + "  apiSTD05: (a) => apiSTD05(...a),   // st5 (ServicioTecnicoD05.gs)\n")
else:
    MOD = r"""/* st5 */ /* ---------- punto D05: órdenes de servicio técnico trabadas en la tienda (ServicioTecnicoD05.gs) ---------- */
const ST5 = {d: null, cargando: false, error: ''};
const ST5_REGLA = '2: ninguna · 1: una o dos · 0: tres o más';
function st5Fijo(){ return !!(ST5.d && !ST5.d.viejo); }
function st5Calif(){ const n = ST5.d.ordenes.length; return n === 0 ? '2' : n < 3 ? '1' : '0'; }
function st5Dias(n){ return n + (n === 1 ? ' día' : ' días'); }
function st5Cuantas(n){ return n === 1 ? '1 orden por gestionar' : n + ' órdenes por gestionar'; }
function st5Dato(){ const d = ST5.d, n = d.ordenes.length; return 'Servicio técnico, ERP al ' + gc7Fecha(d.tomado) + ': ' + (n ? st5Cuantas(n) : 'ninguna orden por gestionar'); }
function st5Html(p){
  if (p.id !== 'D05' || !S.form) return '';
  if (ST5.d && st5Auto(p)) setTimeout(() => pintarPunto(p), 0);
  const ttl = '<div class="ttl">Órdenes de servicio técnico en el ERP</div>';
  if (!ST5.d) {
    if (!ST5.cargando && !ST5.error) st5Cargar(p);
    return '<div class="vbox">' + ttl + '<div class="tiny muted">' + (ST5.error ? esc(ST5.error) + ' Califica a mano.' : 'Cargando…') + '</div>' + (ST5.error ? '<button class="link" data-st5retry>Reintentar</button>' : '') + '</div>';
  }
  const d = ST5.d, n = d.ordenes.length, g = {}, orden = [];
  d.ordenes.forEach(x => { const k = x.e + '|' + x.q; if (!g[k]) { g[k] = []; orden.push(k); } g[k].push(x); });
  const lista = orden.map(k => '<div style="margin-top:10px"><b>' + esc(g[k][0].e) + '</b><div class="tiny muted">' + esc(g[k][0].q) + '</div></div>' +
    g[k].map(x => '<div class="vrow"><span>' + esc(x.o + ' · ' + x.p + (x.de === 'Cliente' ? '' : ' · ' + x.de)) + '</span><b>' + st5Dias(x.dias) + '</b></div>').join('')).join('');
  return '<div class="vbox' + (n ? ' mal' : '') + '">' + ttl + '<div>' + (n ? st5Cuantas(n) : 'Ninguna orden trabada en la tienda') + '. ' +
    (d.viejo ? 'El dato es del ' + esc(gc7Fecha(d.tomado)) + '. Califica a mano.' : 'Calificado solo con ' + st5Calif() + '.') + '</div>' + lista +
    '<div class="tiny muted" style="margin-top:8px">' + esc(ST5_REGLA) + '. Fuente: ERP, ' + esc((gc7Fecha(d.tomado) + ' ' + ((String(d.tomado).match(/\d{1,2}:\d{2}/) || [''])[0])).trim()) + '.</div></div>';
}
async function st5Cargar(p){
  ST5.cargando = true;
  try { ST5.d = await api('apiSTD05'); if (!ST5.d) ST5.error = 'No hay datos de servicio técnico de esta tienda.'; } catch (e) { ST5.error = 'No se pudieron leer las órdenes de servicio técnico: ' + e.message + '.'; }
  ST5.cargando = false; st5Auto(p); pintarPunto(p);
}
function st5Auto(p){
  const F = S.form; if (!F || !st5Fijo()) return false;
  const d = ST5.d, c = st5Calif(), dato = st5Dato(), x = F.items[p.id] = F.items[p.id] || {};
  if (x.calif === c && x.auto === c && x.dato === dato) return false;
  const antes = x.calif; x.calif = c; x.auto = c; x.dato = dato; x.verDato = true; delete x.abierto;
  if (antes == null) anotarTiempo(F, p.sec);
  if (c === '2') { delete x.accion; delete x.responsable; delete x.fechaCompromiso; delete x.prioridad; if (/^Servicio técnico por gestionar/.test(x.obs || '')) delete x.obs; }
  else {
    const g = {}; d.ordenes.forEach(y => (g[y.e] = g[y.e] || []).push(y.o + ' (' + y.dias + ' d)'));
    x.obs = 'Servicio técnico por gestionar: ' + Object.keys(g).map(e => e + ': ' + g[e].join(', ')).join('. ') + '.';
    x.accion = x.accion || 'Gestionar cada orden de la lista y dejarla actualizada en el ERP: enviar al servicio técnico las ingresadas, llamar al cliente y entregar las listas, y completar las que no tienen estado.';
    x.fechaCompromiso = x.fechaCompromiso || sumarDias(S.data.hoy, S.data.diasCompromiso);
    x.responsable = x.responsable || F.gerente || ''; x.prioridad = c === '0' ? 'Alta' : 'Media';
  }
  guardarBorrador(); actualizarFooter(); return true;
}
"""
    a = "/* ---------- punto E04: transferencias de la tienda en el ERP (TransferenciasE04.gs) ---------- */"
    cambia(a, MOD + a)
    cambia("gc7Html(p) + maHtml(p) + trfE04Html(p) +", "gc7Html(p) + maHtml(p) + st5Html(p) + trfE04Html(p) +")
    a = "  const tr = el.querySelector('[data-tretry]');"
    cambia(a, "  const s5 = el.querySelector('[data-st5retry]'); if (s5) s5.onclick = () => { ST5.error = ''; pintarPunto(p); };\n" + a)
    a = "    if (p.id === 'C07' && gc7Fijo()"
    cambia(a, "    if (p.id === 'D05' && st5Fijo() && b.dataset.c !== st5Calif()) { toast('D05 se califica solo con las órdenes de servicio técnico del ERP.', 3500); return; }\n" + a)
open(p, 'w', encoding='utf-8').write(s); print('ok', p)
