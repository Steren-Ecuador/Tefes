/**
 * ci1 · Consejos del día (Diego, 21-dic-2026).
 * Cada mañana se escriben en la pestaña "Consejos IA" de la hoja privada de claves:
 *   Fecha (AAAA-MM-DD) | Tipo (Asesor, Tienda o Pie) | Tienda | Persona | Resumen | Acciones
 * Resumen usa **negrita**. Acciones: una por línea, "Título. :: Detalle".
 * Solo se muestran las filas de hoy; si no hay, la tarjeta no aparece.
 */
function ciFilas_() {
  return lote7Cache_('ci1_' + hoy_(), 300, () => {
    const sh = claves_().getSheetByName('Consejos IA');
    if (!sh || sh.getLastRow() < 2) return [];
    const hoy = hoy_();
    return sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues()
      .map(r => [r[0] instanceof Date ? Utilities.formatDate(r[0], 'America/Guayaquil', 'yyyy-MM-dd') : String(r[0]).trim().slice(0, 10)].concat(r.slice(1).map(x => String(x || '').trim())))
      .filter(r => r[0] === hoy && r[4]);
  });
}

function ciObj_(filas, r) {
  if (!r) return null;
  const pie = filas.find(x => x[1] === 'Pie' && x[3] === r[1]);
  return {fecha: r[0], tienda: r[2], r: r[4], p: r[5].split('\n').map(l => l.split(' :: ')).filter(a => a[0]), pie: pie ? pie[4] : ''};
}

/** Panel del asesor: solo el consejo de la persona que entra */
function apiConsejoAsesor(token, persona) {
  const tienda = exigirTienda_(token).nombre, F = ciFilas_();
  return ciObj_(F, F.find(r => r[1] === 'Asesor' && r[2] === tienda && (gjNom_(r[3]) === persona || nombreCorto_(r[3]) === persona)));
}

/** Panel de la tienda: el resumen de su tienda */
function apiConsejoTienda(token) {
  const tienda = exigirTienda_(token).nombre, F = ciFilas_();
  return ciObj_(F, F.find(r => r[1] === 'Tienda' && r[2] === tienda));
}

/** Supervisores: el resumen de todas las tiendas */
function apiConsejosPanel(ptoken) {
  if (!panelValido_(ptoken)) throw new Error('Enlace no válido.');
  const F = ciFilas_();
  return F.filter(r => r[1] === 'Tienda').map(r => ciObj_(F, r));
}
