/**
 * st5 (Diego 1-ene-2027): el punto D05 de la supervisión se califica solo con las órdenes de servicio técnico de la tienda en el ERP.
 * Fuente: pestaña 'Servicio técnico D05' de la hoja de claves (se reescribe completa en cada carga, sin datos de clientes):
 *   [Tienda, Orden, Producto, Origen, Estado en el ERP, Qué hacer, Desde, Días, Tomado]
 * Una fila por orden trabada; la tienda sin ninguna lleva una sola fila con Orden vacía (así "cero" no se confunde con "sin dato").
 * Regla: 2 = ninguna · 1 = 1 o 2 · 0 = 3 o más. Con datos de más de 3 días devuelve viejo = true y se califica a mano.
 */
function apiSTD05(token) {
  const t = exigirTienda_(token).nombre, k = trfClave_(t);
  const cache = CacheService.getScriptCache(), ck = 'st5_' + k + '_' + hoy_(), c = cache.get(ck);
  if (c) return JSON.parse(c);
  const sh = claves_().getSheetByName('Servicio técnico D05');
  if (!sh || sh.getLastRow() < 2) return null;
  const filas = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getDisplayValues().filter(r => r[0] && trfClave_(r[0]) === k);
  if (!filas.length) return null;
  const tomado = String(filas[0][8] || '').trim(), m = /^(\d{4})-(\d{2})-(\d{2})/.exec(tomado);
  const edad = m ? Math.round((new Date(hoy_() + 'T12:00:00Z') - new Date(m[0] + 'T12:00:00Z')) / 86400000) : 99;
  const out = {tomado: tomado, viejo: edad > 3, ordenes: filas.filter(r => String(r[1]).trim())
    .map(r => ({o: r[1], p: r[2], de: r[3], e: r[4], q: r[5], desde: r[6], dias: Number(r[7]) || 0})).sort((a, b) => b.dias - a.dias)};
  cache.put(ck, JSON.stringify(out), 900);
  return out;
}
