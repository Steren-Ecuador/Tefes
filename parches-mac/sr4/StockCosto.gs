/**
 * sr4 (Diego 27-dic-2026): "Valor a costo" en Mercadería > Consultar stock del panel de supervisores.
 * Los totales por punto están en la hoja privada de claves, pestaña "Costo stock" (los escribe la ronda del stock).
 * Solo los recibe quien entró con su código (o la clave de administrador) y tiene Consultar stock en su perfil.
 * Las tiendas y los asesores NUNCA reciben costo.
 */
const SR4_HOJA_ = 'Costo stock';
const SR4_PUNTOS_ = ['Mall Sol', 'Urdesa', 'Samborondón', 'Condado', 'Mall Jardín', 'Portal', 'Scala', 'Megakywi', 'Megamaxi', 'Tumbaco', 'Bodega Quito', 'Bodega Guayaquil'];

function apiStockCosto(ptoken, nombre) {
  const s = exigirSupervisor_(ptoken, nombre);
  if (!s.admin) {
    if (!/#ses:/.test(String(nombre || ''))) throw new Error('Entra con tu código para ver el costo.');
    const m = apiMenusPerfil(s.nombre);
    if (!m || m.error || !m.claves || m.claves.indexOf('mercaderia/stock') < 0) throw new Error('Tu perfil no incluye el costo.');
  }
  return lote7Cache_('sr4_costo', 300, () => {
    const sh = claves_().getSheetByName(SR4_HOJA_);
    if (!sh) return null;
    const v = sh.getRange(1, 1, 13, 3).getValues();   // Punto | Costo | Fecha
    const c = SR4_PUNTOS_.map(p => { const r = v.find(x => String(x[0]).trim() === p); return r ? Number(r[1]) : NaN; });
    if (c.some(x => !isFinite(x))) return null;   // incompleto: mejor sin columna que un total falso
    return {f: String(v[1][2]), c: c};
  });
}
