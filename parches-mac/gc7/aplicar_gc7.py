#!/usr/bin/env python3
"""gc7 (Diego 9-dic-2026): C07 (garantía extendida) se califica SOLO con el % de garantías del mes a la fecha
(solo POS: pestaña 'Garantías POS diario' de CLAVES; servidor GarantiasC07.gs > apiGarC07).
2 = 35 % o más · 1 = 25 a 34,9 % · 0 = menos de 25 %. Vale en supervisión y autosupervisión; la nota no se cambia a mano
(si no hay dato, se califica a mano como antes). Con 0 o 1 deja observación, acción, responsable y compromiso listos.
Uso: python3 aplicar_gc7.py <tienda.html|Index.html>. Idempotente."""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if '/* gc7 */' in s: print('ya aplicado', p); sys.exit(0)

MOD = r"""/* gc7 */ /* ---------- punto C07: % de garantías extendidas del mes (GarantiasC07.gs, solo POS) ---------- */
const GC7 = {d: null, cargando: false, error: ''};
const GC7_REGLA = '2: 35 % o más · 1: 25 a 34,9 % · 0: menos de 25 %';
function gc7Calif(v){ return v >= 35 ? '2' : v >= 25 ? '1' : '0'; }
function gc7Fijo(){ return !!(GC7.d && GC7.d.pct != null); }
function gc7Fecha(t){ const m = String(t || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + '-' + MESES_S[+m[2] - 1] : String(t || ''); }
function gc7Pct(v){ return String(v).replace('.', ',') + ' %'; }
function gc7Dato(){ const d = GC7.d; return 'Garantías del ' + gc7Fecha(d.desde) + ' al ' + gc7Fecha(d.hasta) + ': ' + d.gar + ' de ' + d.piezas + ' piezas = ' + gc7Pct(d.pct) + ' (meta 35 %)'; }
function gc7Html(p){
  if (p.id !== 'C07' || !S.form) return '';
  if (GC7.d && gc7Auto(p)) setTimeout(() => pintarPunto(p), 0);
  if (!GC7.d) {
    if (!GC7.cargando && !GC7.error) gc7Cargar(p);
    return '<div class="vbox"><div class="ttl">% de garantías del mes</div><div class="tiny muted">' + (GC7.error ? esc(GC7.error) + ' Califica a mano.' : 'Cargando…') + '</div>' +
      (GC7.error ? '<button class="link" data-gretry>Reintentar</button>' : '') + '</div>';
  }
  const d = GC7.d;
  if (d.pct == null) return '<div class="vbox"><div class="ttl">% de garantías del mes</div><div class="tiny muted">Todavía no hay piezas del mes en el reporte. Califica a mano.</div></div>';
  return '<div class="vbox' + (d.pct < 35 ? ' mal' : '') + '"><div class="ttl">% de garantías del mes: ' + gc7Pct(d.pct) + '</div>' +
    '<div>' + d.gar + ' garantías de ' + d.piezas + ' piezas que la llevan, del ' + esc(gc7Fecha(d.desde)) + ' al ' + esc(gc7Fecha(d.hasta)) + '. Calificado solo con ' + gc7Calif(d.pct) + '.</div>' +
    '<div class="tiny muted" style="margin-top:6px">' + esc(GC7_REGLA) + '. Fuente: POS Steren, ventas y garantías' + (d.tomado ? ' del ' + esc(gc7Fecha(d.tomado) + ' ' + ((String(d.tomado).match(/\d{1,2}:\d{2}/) || [''])[0])).trim() : '') + '.</div></div>';
}
async function gc7Cargar(p){
  GC7.cargando = true;
  try { GC7.d = await api('apiGarC07'); if (!GC7.d) GC7.error = 'No hay datos de garantías de esta tienda.'; } catch (e) { GC7.error = 'No se pudo leer el % de garantías: ' + e.message + '.'; }
  GC7.cargando = false; gc7Auto(p); pintarPunto(p);
}
function gc7Auto(p){
  const F = S.form; if (!F || !gc7Fijo()) return false;
  const d = GC7.d, c = gc7Calif(d.pct), x = F.items[p.id] = F.items[p.id] || {};
  if (x.calif === c && x.auto === c) return false;
  const antes = x.calif; x.calif = c; x.auto = c; x.dato = gc7Dato(); x.verDato = true; delete x.abierto;
  if (antes == null) anotarTiempo(F, p.sec);
  if (c === '2') { delete x.accion; delete x.responsable; delete x.fechaCompromiso; delete x.prioridad; if (/^Garantías del mes/.test(x.obs || '')) delete x.obs; }
  else {
    x.obs = 'Garantías del mes: ' + gc7Pct(d.pct) + ' (' + d.gar + ' de ' + d.piezas + ' piezas), bajo la meta de 35 %.';
    x.accion = x.accion || 'Ofrecer la garantía extendida en cada venta de producto que la lleva y revisar cada día el avance por asesor hasta llegar a 35 % o más.';
    x.fechaCompromiso = x.fechaCompromiso || sumarDias(S.data.hoy, S.data.diasCompromiso);
    x.responsable = x.responsable || F.gerente || ''; x.prioridad = c === '0' ? 'Alta' : 'Media';
  }
  guardarBorrador(); actualizarFooter(); return true;
}
"""
a1 = "/* ---------- punto E04: transferencias de la tienda en el ERP (TransferenciasE04.gs) ---------- */"
a2 = "idcD04Html(p) + trfE04Html(p) +"
a3 = "  const tr = el.querySelector('[data-tretry]');"
a4 = "  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {\n"
for a in (a1, a2, a3, a4): assert s.count(a) == 1, 'ancla: ' + a
s = s.replace(a1, MOD + a1)
s = s.replace(a2, "idcD04Html(p) + gc7Html(p) + trfE04Html(p) +")
s = s.replace(a3, "  const gr = el.querySelector('[data-gretry]'); if (gr) gr.onclick = () => { GC7.error = ''; pintarPunto(p); };\n" + a3)
s = s.replace(a4, a4 + "    if (p.id === 'C07' && gc7Fijo() && b.dataset.c !== gc7Calif(GC7.d.pct)) { toast('C07 se califica solo con el % de garantías del mes (' + gc7Pct(GC7.d.pct) + ').', 3500); return; }\n")
open(p, 'w', encoding='utf-8').write(s); print('ok', p)
