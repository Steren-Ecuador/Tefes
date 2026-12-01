/* pch1: Fotos de perchas (Diego 30-nov-2026).
   Cada tienda sube una foto por góndola o percha, con fecha y hora, para la revisión de exhibición de Isaac (consultor de Steren México).
   La foto va a Drive (carpeta Perchas › <tienda>, se ve con el enlace) y queda una fila en la hoja 'Perchas fotos' de la Base.
   Columnas: ID | Fecha | Hora | Tienda | Percha | Subió | Archivo | Enlace | Carpeta | Estado */
const PCH_HOJA = 'Perchas fotos';
const PCH_COLS = ['ID', 'Fecha', 'Hora', 'Tienda', 'Percha', 'Subió', 'Archivo', 'Enlace', 'Carpeta', 'Estado'];

function pchHoja_() {
  const ss = ss_();
  let sh = ss.getSheetByName(PCH_HOJA);
  if (!sh) { sh = ss.insertSheet(PCH_HOJA); sh.getRange(1, 1, 1, PCH_COLS.length).setValues([PCH_COLS]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
const pchTxt_ = v => String(v == null ? '' : v).replace(/^'/, '').trim();
function pchFila_(r) {
  const f = r[1] instanceof Date ? Utilities.formatDate(r[1], TZ, 'yyyy-MM-dd') : pchTxt_(r[1]);
  const h = r[2] instanceof Date ? Utilities.formatDate(r[2], TZ, 'HH:mm') : pchTxt_(r[2]);
  return {id: pchTxt_(r[0]), fecha: f, hora: h, tienda: pchTxt_(r[3]), percha: pchTxt_(r[4]), quien: pchTxt_(r[5]), archivo: pchTxt_(r[6]), url: pchTxt_(r[7]), carpeta: pchTxt_(r[8]), estado: pchTxt_(r[9]) || 'Vigente'};
}
function pchTodas_() {
  const v = pchHoja_().getDataRange().getValues().slice(1).filter(r => r[0] !== '');
  return v.map(pchFila_).filter(x => x.estado !== 'Borrada').sort((a, b) => (b.fecha + b.hora + b.id).localeCompare(a.fecha + a.hora + a.id));
}
/** Carpeta raíz "Fotos de perchas" (se ve con el enlace; las subcarpetas de cada tienda heredan el permiso) */
function pchRaiz_() {
  let raiz = null;
  try { const id = config_('CARPETA_PERCHAS_ID'); if (id) raiz = DriveApp.getFolderById(id); } catch (e) { raiz = null; }
  if (!raiz) {
    let padre;
    try { padre = DriveApp.getFolderById(config_('CARPETA_RAIZ_ID')); } catch (e) { padre = DriveApp.getRootFolder(); }
    raiz = padre.createFolder('Fotos de perchas');
    try { raiz.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
    setConfig_('CARPETA_PERCHAS_ID', raiz.getId());
  }
  return raiz;
}
function pchCarpetaTienda_(tienda) {
  const raiz = pchRaiz_(), it = raiz.getFoldersByName(tienda);
  return it.hasNext() ? it.next() : raiz.createFolder(tienda);
}

/** Tienda: sus fotos de los últimos 120 días y el enlace de su carpeta */
function apiPerchasTienda(token) {
  const t = exigirTienda_(token);
  const lim = Utilities.formatDate(new Date(Date.now() - 120 * 864e5), TZ, 'yyyy-MM-dd');
  const fotos = pchTodas_().filter(x => x.tienda === t.nombre && x.fecha >= lim);
  return {fotos: fotos, carpeta: fotos.length && fotos[0].carpeta ? 'https://drive.google.com/drive/folders/' + fotos[0].carpeta : ''};
}

/** Tienda: sube una foto (JPEG ya reducido y con el sello de fecha y hora puesto en el teléfono) */
function apiPerchaSubir(token, dataUrl, percha, quien) {
  const t = exigirTienda_(token);
  const m = String(dataUrl || '').match(/^data:(image\/[a-z]+);base64,(.+)$/);
  if (!m) throw new Error('Formato de foto no válido');
  const ahora = new Date(), fecha = Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd'), hora = Utilities.formatDate(ahora, TZ, 'HH:mm');
  const nom = String(percha || 'Percha').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Percha';
  const carpeta = pchCarpetaTienda_(t.nombre);
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], fecha + ' ' + hora.replace(':', 'h') + ' · ' + t.nombre + ' · ' + nom + '.jpg');
  const file = carpeta.createFile(blob);
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) {}
  const id = 'PCH-' + Utilities.formatDate(ahora, TZ, 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
  const url = 'https://drive.google.com/file/d/' + file.getId() + '/view';
  const quienTxt = String(quien || '').trim().slice(0, 60);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { pchHoja_().appendRow([id, "'" + fecha, "'" + hora, t.nombre, nom, quienTxt, file.getId(), url, carpeta.getId(), 'Vigente']); }
  finally { lock.releaseLock(); }
  try { registrarAccion_('Tienda', t.nombre, 'Foto de percha · ' + nom); } catch (e) {}
  return {id: id, fecha: fecha, hora: hora, tienda: t.nombre, percha: nom, quien: quienTxt, archivo: file.getId(), url: url, carpeta: carpeta.getId(), estado: 'Vigente'};
}

/** Tienda: borra una foto suya subida HOY (por si se equivocó). La foto va a la papelera de Drive y la fila queda marcada. */
function apiPerchaBorrar(token, id) {
  const t = exigirTienda_(token);
  const hoy = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = pchHoja_(), v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      const x = pchFila_(v[i]);
      if (x.id !== String(id)) continue;
      if (x.tienda !== t.nombre) throw new Error('Esa foto no es de tu tienda.');
      if (x.fecha !== hoy) throw new Error('Solo se pueden borrar las fotos de hoy.');
      sh.getRange(i + 1, 10).setValue('Borrada');
      try { DriveApp.getFileById(x.archivo).setTrashed(true); } catch (e) {}
      try { registrarAccion_('Tienda', t.nombre, 'Borró foto de percha · ' + x.percha); } catch (e) {}
      return {ok: true};
    }
  } finally { lock.releaseLock(); }
  throw new Error('No se encontró la foto.');
}

/** Supervisores: todas las fotos, las tiendas activas y el enlace de la carpeta de todas (para Isaac) */
function apiPerchasPanel(ptoken) {
  if (!panelValido_(ptoken)) throw new Error('Enlace no válido.');
  let raiz = '';
  try { raiz = 'https://drive.google.com/drive/folders/' + pchRaiz_().getId(); } catch (e) {}
  const tiendas = tiendasFilas_().filter(r => r[0] && String(r[1]).toLowerCase().indexOf('s') === 0).map(r => String(r[0]));
  return {fotos: pchTodas_().slice(0, 3000), tiendas: tiendas, raiz: raiz};
}
