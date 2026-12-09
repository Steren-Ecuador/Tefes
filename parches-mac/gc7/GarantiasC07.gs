/**
 * gc7 (Diego 9-dic-2026): el punto C07 de la supervisión se califica solo con el % de garantías extendidas del mes a la fecha.
 * Fuente: pestaña 'Garantías oportunidad' de la hoja de claves (se actualiza cada mañana desde Tableau de Steren México):
 *   [Desde, Hasta, Tienda, Piezas oportunidad, Garantías Tableau, Tomado]
 * % = garantías ÷ piezas oportunidad (piezas Steren de 700 pesos MX o más, regla de Steren México).
 * Regla: 2 = 35 % o más · 1 = 25 a 34,9 % · 0 = menos de 25 %.
 */
function apiGarC07(token) {
  const t = exigirTienda_(token).nombre, k = trfClave_(t);
  const cache = CacheService.getScriptCache(), ck = 'gc7_' + k + '_' + hoy_(), c = cache.get(ck);
  if (c) return JSON.parse(c);
  const sh = claves_().getSheetByName('Garantías oportunidad');
  if (!sh || sh.getLastRow() < 2) return null;
  const n = x => { const v = Number(String(x || '').replace(/[^\d.,-]/g, '').replace(',', '.')); return isNaN(v) ? 0 : v; };
  const filas = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getDisplayValues()
    .filter(r => String(r[0]).trim() && trfClave_(r[2]) === k)
    .sort((a, b) => (String(a[0]) + String(a[1])) < (String(b[0]) + String(b[1])) ? -1 : 1);
  const r = filas.pop();
  if (!r) return null;
  const piezas = n(r[3]), gar = n(r[4]);
  const out = {desde: String(r[0]).trim(), hasta: String(r[1]).trim(), tomado: String(r[5] || '').trim(),
    piezas: piezas, gar: gar, pct: piezas ? Math.round(gar / piezas * 1000) / 10 : null};
  cache.put(ck, JSON.stringify(out), 900);
  return out;
}
