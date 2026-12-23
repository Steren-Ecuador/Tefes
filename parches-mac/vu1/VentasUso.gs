/**
 * Ventas Steren — registro de uso de steren-ecuador.github.io/Tefes/ventas/ (vu1)
 *
 * Cada enlace lleva un código (&u=…). El nombre de cada código está solo en la hoja privada,
 * pestaña "Enlaces Ventas Steren" (Código | Nombre | Activo). Los eventos se guardan en "Uso Ventas Steren":
 *   Fecha | Hora | Quién | Evento | Detalle | Segundos | Visita | Dispositivo | Equipo
 * Agregar una persona = agregar una fila en la pestaña de enlaces; no hace falta tocar el código.
 */
const VU_HOJA = 'Uso Ventas Steren', VU_ENLACES = 'Enlaces Ventas Steren';
const VU_EVENTOS = ['Ingreso', 'Regreso', 'Abrió', 'Tocó', 'Llegó hasta', 'Tiempo'];

function apiVentasUso(codigo, visita, disp, equipo, eventos) {
  if (!Array.isArray(eventos) || !eventos.length) return false;
  const ss = SpreadsheetApp.openById(CLAVES_ID);
  codigo = String(codigo || '').slice(0, 20);
  const fila = ss.getSheetByName(VU_ENLACES).getDataRange().getDisplayValues().slice(1)
    .filter(r => r[0] === codigo && !/^no$/i.test(r[2]))[0];
  if (!fila) return false;
  const ahora = new Date();
  const limpio = (v, n) => { v = String(v == null ? '' : v).slice(0, n); return /^[=+\-@]/.test(v) ? "'" + v : v; };
  const filas = eventos.slice(0, 60).filter(e => e && VU_EVENTOS.indexOf(e.ev) >= 0).map(e => {
    const f = new Date(Number(e.t)), cuando = isNaN(f) || Math.abs(f - ahora) > 60 * 864e5 /* lo que esperó en el teléfono conserva su hora real */ ? ahora : f;
    return [Utilities.formatDate(cuando, 'America/Guayaquil', 'yyyy-MM-dd'), Utilities.formatDate(cuando, 'America/Guayaquil', 'HH:mm:ss'),
      fila[1], e.ev, limpio(e.det, 80), Math.max(0, Math.min(7200, Math.round(Number(e.seg) || 0))) || '',
      limpio(visita, 12), limpio(disp, 20), limpio(equipo, 12)];
  });
  if (!filas.length) return false;
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = ss.getSheetByName(VU_HOJA);
    const falta = sh.getLastRow() + filas.length - sh.getMaxRows();
    if (falta > 0) sh.insertRowsAfter(sh.getMaxRows(), falta + 500);
    sh.getRange(sh.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return true;
}
