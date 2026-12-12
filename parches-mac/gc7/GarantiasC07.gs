/**
 * gc7 (Diego 9-dic-2026): el punto C07 de la supervisión se califica solo con el % de garantías extendidas del mes a la fecha.
 * Fuente: SOLO el POS (sin Tableau). Pestaña 'Garantías POS diario' de la hoja de claves, una fila por día y tienda:
 *   [Fecha, Tienda, Piezas que llevan garantía, Garantías, Precio mínimo, Tomado]
 * La llena cada mañana la tarea programada a partir de las MB51 diarias del POS y su lista de precios
 * (garantías = EXTGAR vendidas menos devueltas; piezas = unidades netas de productos con precio público desde el mínimo).
 * % = garantías ÷ piezas del mes en curso (el último mes con datos). Regla: 2 = 35 % o más · 1 = 25 a 34,9 % · 0 = menos de 25 %.
 */
function apiGarC07(token) {
  const t = exigirTienda_(token).nombre, k = trfClave_(t);
  const cache = CacheService.getScriptCache(), ck = 'gc7p_' + k + '_' + hoy_(), c = cache.get(ck);
  if (c) return JSON.parse(c);
  const sh = claves_().getSheetByName('Garantías POS diario');
  if (!sh || sh.getLastRow() < 2) return null;
  const n = x => { const v = Number(String(x || '').replace(/[^\d.,-]/g, '').replace(',', '.')); return isNaN(v) ? 0 : v; };
  const fe = x => { const s = String(x || '').trim(); let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return m[0]; m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; };
  const filas = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getDisplayValues()
    .map(r => [fe(r[0]), r[1], n(r[2]), n(r[3]), String(r[5] || '').trim()]).filter(r => r[0] && trfClave_(r[1]) === k);
  if (!filas.length) return null;
  const mes = filas.reduce((a, r) => r[0] > a ? r[0] : a, '').slice(0, 7);
  const delMes = filas.filter(r => r[0].slice(0, 7) === mes);
  const piezas = delMes.reduce((s, r) => s + r[2], 0), gar = delMes.reduce((s, r) => s + r[3], 0);
  const out = {desde: delMes.reduce((a, r) => r[0] < a ? r[0] : a, '9999'), hasta: delMes.reduce((a, r) => r[0] > a ? r[0] : a, ''),
    tomado: delMes.reduce((a, r) => r[4] > a ? r[4] : a, ''), piezas: piezas, gar: gar, pct: piezas > 0 ? Math.round(gar / piezas * 1000) / 10 : null};
  cache.put(ck, JSON.stringify(out), 900);
  return out;
}
