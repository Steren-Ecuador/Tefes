/* ma1 */ /* ---------- punto C10: meta de cada asesor contra su avance (apiMetaAsesores, PresupuestoReparto.gs) ---------- */
const MA = {d: null, cargando: false, error: ''};
const MA_REGLA = 'Cada persona: 2 con 100 % o más · 1 de 90 a 99 % · 0 con menos de 90 %. La nota es el promedio del equipo';
function maFijo(){ return !!(MA.d && MA.d.calif != null); }
function maPlata(v){ return '$' + String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function maBajos(){ return MA.d.equipo.filter(x => x.nota != null && x.nota < 2); }
function maDato(){ const d = MA.d;
  return d.repartido ? 'Avance contra la meta de cada uno al ' + gc7Fecha(d.hasta) + ': ' + d.equipo.filter(x => x.nota != null).map(x => x.n + ' ' + (x.va == null ? 'sin meta' : x.va + ' %')).join(', ') : 'La meta del mes no está repartida entre el equipo'; }
function maHtml(p){
  if (p.id !== 'C10' || !S.form) return '';
  if (MA.d && maAuto(p)) setTimeout(() => pintarPunto(p), 0);
  const caja = (t, h, mal) => '<div class="vbox' + (mal ? ' mal' : '') + '"><div class="ttl">' + t + '</div>' + h + '</div>', gris = t => '<div class="tiny muted">' + t + '</div>';
  if (!MA.d) {
    if (!MA.cargando && !MA.error) maCargar(p);
    return caja('Meta de cada asesor', gris(MA.error ? esc(MA.error) + ' Califica a mano.' : 'Cargando…') + (MA.error ? '<button class="link" data-maretry>Reintentar</button>' : ''));
  }
  const d = MA.d;
  if (!d.repartido) return caja('Meta de cada asesor', '<div>La meta del mes todavía no está repartida entre el equipo.' + (d.calif === '0' ? ' Calificado solo con 0.' : ' El gerente tiene hasta el día 5. Califica a mano.') + '</div>', true);
  if (!d.hasta) return caja('Meta de cada asesor', gris('Todavía no hay ventas del mes en el reporte. Califica a mano.'));
  const col = x => x.nota === 2 ? 'var(--ok,#1a7f4b)' : x.nota === 1 ? 'var(--warn,#b26a00)' : 'var(--bad,#c0352b)', td = 'padding:5px 0;text-align:right';
  const filas = d.equipo.filter(x => x.pct !== 0).map(x => '<tr><td style="padding:5px 0">' + esc(x.n) + '</td><td style="' + td + '">' + (x.pct == null ? '–' : maPlata(x.meta)) + '</td><td style="' + td + '">' + maPlata(x.venta) + '</td><td style="' + td + ';font-weight:700' + (x.nota == null ? '' : ';color:' + col(x)) + '">' +
    (x.nuevo ? 'Nuevo' : x.va == null ? 'Sin meta' : x.va + ' %') + '</td></tr>').join('');
  return caja('Meta de cada asesor al ' + esc(gc7Fecha(d.hasta)), '<table style="width:100%;border-collapse:collapse;font-size:13.5px"><tr class="tiny muted"><td>Persona</td><td style="' + td + '">Meta</td><td style="' + td + '">Lleva</td><td style="' + td + '">Avance</td></tr>' + filas + '</table>' +
    '<div class="tiny muted" style="margin-top:6px">' + (d.calif == null ? 'Califica a mano. ' : 'Calificado solo con ' + d.calif + ' (promedio ' + String(d.prom).replace('.', ',') + '). ') + esc(MA_REGLA) + '. El avance compara lo vendido con lo que debería llevar a esta fecha.</div>', d.calif !== '2');
}
async function maCargar(p){
  MA.cargando = true;
  try { MA.d = await api('apiMetaAsesores'); if (!MA.d) MA.error = 'No hay datos de esta tienda.'; } catch (e) { MA.error = 'No se pudo leer la meta por asesor: ' + e.message + '.'; }
  MA.cargando = false; maAuto(p); pintarPunto(p);
}
function maAuto(p){
  const F = S.form; if (!F || !maFijo()) return false;
  const d = MA.d, c = d.calif, x = F.items[p.id] = F.items[p.id] || {};
  if (x.calif === c && x.auto === c) return false;
  const antes = x.calif; x.calif = c; x.auto = c; x.dato = maDato(); x.verDato = true; delete x.abierto;
  if (antes == null) anotarTiempo(F, p.sec);
  if (c === '2') { delete x.accion; delete x.responsable; delete x.fechaCompromiso; delete x.prioridad; if (/^Meta por asesor/.test(x.obs || '')) delete x.obs; }
  else {
    x.obs = 'Meta por asesor: ' + (d.repartido ? 'por debajo de su ritmo ' + maBajos().map(y => y.n + (y.va == null ? ' (sin meta)' : ' (' + y.va + ' %)')).join(', ') + '.' : 'el mes no está repartido entre el equipo.');
    x.accion = x.accion || (d.repartido ? 'Revisar con cada persona atrasada su avance y acordar cuánto debe vender por día para llegar a su meta.' : 'Repartir la meta del mes entre el equipo en la página de la tienda.');
    x.fechaCompromiso = x.fechaCompromiso || sumarDias(S.data.hoy, S.data.diasCompromiso);
    x.responsable = x.responsable || F.gerente || ''; x.prioridad = c === '0' ? 'Alta' : 'Media';
  }
  guardarBorrador(); actualizarFooter(); return true;
}
