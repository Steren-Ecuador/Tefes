/**
 * rp1 (Diego 31-dic-2026): el gerente reparte la meta del mes entre su personal, desde la página de la tienda.
 * - Ve el total de la tienda y su personal activo, parte de los % del mes anterior y solo puede enviar si suma 100 %.
 * - Se guarda en la pestaña privada 'Presupuesto personas' (la misma que edita Diego en su panel): una fila por persona, también las de 0 %.
 * - Persona activa sin fila en el mes = "falta su meta" (nuevo ingreso); persona con fila que ya no está activa = "se fue".
 * - Desde el día 25 se reparte el mes siguiente (si su presupuesto ya está cargado). Después del día 5 solo se cambia si cambió el equipo.
 * - Al guardar se da por hecha la actividad del mes 'PP' (Actividades.gs, periodo = mes anterior al que se reparte).
 */
const RP_HOJA_ = 'Presupuesto personas', RP_LIBRE_ = 5;
const rpKey_ = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z]+/).filter(Boolean).sort().join(' ');
const rpMes_ = v => v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM') : String(v || '').replace(/^'/, '').trim().slice(0, 7);
const rpNum_ = v => { const n = typeof v === 'number' ? v : Number(String(v == null ? '' : v).replace('%', '').trim().replace(',', '.')); return isNaN(n) ? 0 : n; };
const rpR2_ = x => Math.round(x * 100) / 100;
function rpSuma_(mes, n) { const t = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + n; return Math.floor(t / 12) + '-' + ('0' + (t % 12 + 1)).slice(-2); }
const rpJefe_ = c => /gerente/i.test(String(c || ''));

function rpPresupuesto_(tienda, mes) {
  const sh = claves_().getSheetByName('Presupuesto');
  const r = sh ? filas_(sh).find(x => rpMes_(x[0]) === mes && String(x[1]).trim() === tienda) : null;
  return r ? rpNum_(r[2]) : 0;
}
/** Mes que toca repartir hoy: desde el 25, el siguiente si ya tiene presupuesto; si no, el actual */
function rpMesFoco_(tienda, hoy) {
  const act = hoy.slice(0, 7), sig = rpSuma_(act, 1);
  return Number(hoy.slice(8, 10)) >= 25 && rpPresupuesto_(tienda, sig) > 0 ? sig : act;
}
/** Personal activo de la tienda con nombre completo (así se guarda) y nombre visible */
function rpEquipo_(tienda) {
  const pe = ss_().getSheetByName('Personal'); if (!pe) return [];
  let al = {}; try { al = asAlias_(); } catch (e) {}
  const ord = c => /^GERENTE/i.test(c) ? 0 : /^SUB ?GERENTE/i.test(c) ? 1 : 2;
  return filas_(pe).filter(r => String(r[1]).trim() === tienda && String(r[6] || 'Activo').trim() === 'Activo')
    .map(r => { const c = nombreCorto_(r[0]); return {p: String(r[0]).trim(), n: al[c] || c, cargo: String(r[4] || '').trim()}; })
    .sort((a, b) => ord(a.cargo) - ord(b.cargo) || a.p.localeCompare(b.p));
}
/** Filas de la tienda: {fila (nº en la hoja), mes, p, pct, nota} */
function rpFilas_(tienda) {
  const sh = claves_().getSheetByName(RP_HOJA_); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues()
    .map((r, i) => ({fila: i + 2, mes: rpMes_(r[0]), t: String(r[1]).trim(), p: String(r[2]).trim(), pct: rpNum_(r[4]), nota: String(r[6] || '')}))
    .filter(x => x.t === tienda && x.p);
}
function rpEstado_(tienda) {
  const hoy = hoy_(), mes = rpMesFoco_(tienda, hoy), meta = rpPresupuesto_(tienda, mes), eq = rpEquipo_(tienda), F = rpFilas_(tienda);
  const M = F.filter(x => x.mes === mes), hay = M.length > 0, k = {};
  M.forEach(x => k[rpKey_(x.p)] = x.pct);
  const prev = F.map(x => x.mes).filter(m => m < mes).sort().pop() || '', a = {};
  F.filter(x => x.mes === prev).forEach(x => a[rpKey_(x.p)] = x.pct);
  const vivos = {}; eq.forEach(g => vivos[rpKey_(g.p)] = 1);
  const equipo = eq.map(g => { const q = rpKey_(g.p), ya = q in k;
    return {p: g.p, n: g.n, cargo: g.cargo, pct: ya ? k[q] : null, antes: q in a ? a[q] : null}; });
  const fuera = M.filter(x => !vivos[rpKey_(x.p)] && x.pct > 0).map(x => ({n: nombreCorto_(x.p), pct: x.pct}));
  const faltan = hay ? equipo.filter(g => g.pct == null).map(g => g.n) : [];
  const suma = rpR2_(equipo.reduce((s, g) => s + (g.pct || 0), 0));
  const completo = hay && !faltan.length && !fuera.length && Math.abs(suma - 100) < 0.05;
  const libre = mes > hoy.slice(0, 7) || Number(hoy.slice(8, 10)) <= RP_LIBRE_;
  return {mes: mes, mesAntes: prev, meta: meta, equipo: equipo, fuera: fuera, faltan: faltan, repartido: hay, completo: completo,
    editable: meta > 0 && eq.length > 0 && (!completo || libre), nota: hay ? M[0].nota.replace(/^'/, '') : ''};
}

/** Página de la tienda: lo que toca repartir */
function apiRepartoTienda(token) { return rpEstado_(exigirTienda_(token).nombre); }

/** Guarda el reparto. items = [{p: nombre completo, pct: número}] con TODO el personal activo; debe sumar 100 */
function apiRepartoGuardar(token, mes, quien, items) {
  const tienda = exigirTienda_(token).nombre, lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const E = rpEstado_(tienda), it = {};
    if (String(mes) !== E.mes) throw new Error('Cambió el mes. Vuelve a abrir la pantalla.');
    if (!(E.meta > 0)) throw new Error('Todavía no está cargado el presupuesto de este mes.');
    if (!E.editable) throw new Error('El reparto ya está cerrado. Si necesitas un cambio, pídeselo a Diego Revelo.');
    const jefes = E.equipo.filter(g => rpJefe_(g.cargo)), yo = (jefes.length ? jefes : E.equipo).find(g => g.n === String(quien || ''));
    if (!yo) throw new Error('Elige quién hace el reparto.');
    (Array.isArray(items) ? items : []).forEach(x => {
      const n = typeof x.pct === 'number' ? x.pct : NaN;
      if (!(n >= 0 && n <= 100)) throw new Error('Revisa los porcentajes.');
      it[rpKey_(x.p)] = rpR2_(n);
    });
    const falta = E.equipo.filter(g => !(rpKey_(g.p) in it));
    if (falta.length) throw new Error('Falta la meta de ' + falta.map(g => g.n).join(', ') + '. Ponle un % o 0.');
    if (Object.keys(it).length !== E.equipo.length) throw new Error('Cambió el personal de la tienda. Vuelve a abrir la pantalla.');
    const tot = rpR2_(E.equipo.reduce((s, g) => s + it[rpKey_(g.p)], 0));
    if (Math.abs(tot - 100) > 0.011) throw new Error('El reparto suma ' + String(tot).replace('.', ',') + ' %. Debe sumar 100 %.');
    const nota = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm') + ' (reparto de ' + yo.n + ')';
    const sh = claves_().getSheetByName(RP_HOJA_), viejas = rpFilas_(tienda).filter(x => x.mes === E.mes).map(x => x.fila);
    const nuevas = E.equipo.map(g => { const q = it[rpKey_(g.p)]; return ["'" + E.mes, tienda, g.p, g.cargo.toUpperCase(), q, Math.round(E.meta * q / 100), "'" + nota]; });
    sh.getRange(sh.getLastRow() + 1, 1, nuevas.length, 7).setValues(nuevas);   // primero lo nuevo, después se quita lo anterior
    viejas.sort((a, b) => b - a).forEach(f => sh.deleteRow(f));
    SpreadsheetApp.flush();
    try { rpActividad_(tienda, E.mes, yo); } catch (e) {}
    try { CacheService.getScriptCache().remove(AS.CACHE + '_' + tienda); } catch (e) {}
    try { vlBorrarTienda_(tienda); } catch (e) {}
    try { vl2Borrar_('apiActividadesPanel'); } catch (e) {}
    try { registrarAccion_('Tienda', tienda, 'Meta de ' + E.mes + ' repartida · ' + yo.n + ' · ' + E.equipo.map(g => g.n + ' ' + String(it[rpKey_(g.p)]).replace('.', ',') + '%').join(', ')); } catch (e) {}
    return rpEstado_(tienda);
  } finally { lock.releaseLock(); }
}
/** Da por hecha la actividad 'PP' del mes repartido (y las anteriores que quedaron abiertas) */
function rpActividad_(tienda, mes, yo) {
  const a = actDefiniciones_().find(x => x.id === 'PP'); if (!a || !actPara_(a, tienda)) return;
  const sh = ss_().getSheetByName('Actividades entregadas'); if (!sh) return;
  const ent = actEntregas_(), hora = Utilities.formatDate(new Date(), TZ, 'HH:mm');
  actPeriodos_(a.desde, hoy_()).filter(p => p < mes && !ent['PP|' + p + '|' + tienda])
    .forEach(p => sh.appendRow([hoy_(), hora, 'PP', "'" + p, tienda, yo.n, yo.cargo, '']));
}

/**
 * Meta de cada asesor frente a lo que lleva: califica el punto C10 de la supervisión (ma1).
 * Avance = venta ÷ lo que debería llevar a esta altura del mes, solo con días cerrados (el día en curso no cuenta). Regla de Diego (31-dic-2026): 2 = 100 % o más · 1 = 90 a 99 % · 0 = menos de 90 %.
 * Cada persona tiene su nota y la del punto es el promedio del equipo, redondeado. No cuentan quienes tienen 0 % ni quienes llevan menos de 15 días;
 * persona sin meta asignada = 0. Mes sin repartir = 0 desde el día 6 (hasta el 5 se califica a mano, igual que sin ventas del mes).
 */
function apiMetaAsesores(token) {
  const tienda = exigirTienda_(token).nombre, mes = hoy_().slice(0, 7), meta = rpPresupuesto_(tienda, mes), eq = rpEquipo_(tienda), V = {}, F = {};
  let hasta = '';
  asFilas_(AS.VENTAS).forEach(r => { const f = asIso_(r[0]); if (f.slice(0, 7) !== mes || f >= hoy_()) return; if (f > hasta) hasta = f; const q = rpKey_(r[2]); V[q] = (V[q] || 0) + asNum_(r[4]); });
  rpFilas_(tienda).filter(x => x.mes === mes).forEach(x => F[rpKey_(x.p)] = x.pct);
  const ing = {}; const pe = ss_().getSheetByName('Personal');
  if (pe) filas_(pe).forEach(r => { if (r[5]) ing[rpKey_(r[0])] = r[5] instanceof Date ? Utilities.formatDate(r[5], TZ, 'yyyy-MM-dd') : asIso_(r[5]); });
  const dm = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate(), ritmo = hasta ? Number(hasta.slice(8, 10)) / dm : 0;
  const L = eq.map(g => { const q = rpKey_(g.p), pc = q in F ? F[q] : null, m = pc ? meta * pc / 100 : 0, v = V[q] || 0;
    const dias = ing[q] ? Math.round((new Date(hoy_() + 'T12:00:00') - new Date(ing[q] + 'T12:00:00')) / 864e5) : 999;
    const va = m && ritmo ? Math.round(v / (m * ritmo) * 100) : null, nuevo = dias < 15;
    return {n: g.n, pct: pc, meta: Math.round(m), venta: Math.round(v), va: va, nuevo: nuevo, nota: nuevo ? null : pc == null ? 0 : va == null ? null : maNota_(va)}; });
  const hay = eq.some(g => rpKey_(g.p) in F), c = L.filter(x => x.nota != null), dia = Number(hoy_().slice(8, 10));
  const prom = hay && ritmo && c.length ? c.reduce((s, x) => s + x.nota, 0) / c.length : null;
  return {mes: mes, hasta: hasta, ritmo: Math.round(ritmo * 1000) / 1000, repartido: hay, equipo: L, cuentan: c.length,
    prom: prom == null ? null : rpR2_(prom), calif: !(meta > 0) ? null : !hay ? (dia > RP_LIBRE_ ? '0' : null) : prom == null ? null : String(Math.round(prom))};
}
const maNota_ = v => v >= 100 ? 2 : v >= 90 ? 1 : 0;
