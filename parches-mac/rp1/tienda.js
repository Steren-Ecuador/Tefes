/* rp1: el gerente reparte la meta del mes entre su personal (Diego 31-dic-2026; PresupuestoReparto.gs) */
const RP = {d: null, prom: null, pct: {}, quien: ''};
const rpMesTxt = m => ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][+m.slice(5) - 1];
const rpUsd = n => '$' + Math.round(n || 0).toLocaleString('es-EC');
const rpPc = n => String(Math.round(n * 100) / 100).replace('.', ',') + ' %';
function rpCargar(f){ if (RP.d && !f) return Promise.resolve(RP.d); if (!RP.prom) RP.prom = api('apiRepartoTienda').then(d => { RP.d = d; RP.prom = null; return d; }, e => { RP.prom = null; throw e; }); return RP.prom; }
/* aviso para el Inicio: alguien nuevo sin meta, alguien que se fue o el mes sin repartir. null = nada que hacer */
function rpAviso(){
  const d = RP.d; if (!d || d.completo || !d.editable) return null;
  const mes = rpMesTxt(d.mes), lista = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0];
  if (!d.repartido) return (S.data.actividades || []).some(a => a.id === 'PP' && !a.hecho) ? null :
    {ic: '🎯', k: 'Meta de ' + mes, t: 'Falta repartir la meta entre tu equipo', d: rpUsd(d.meta) + ' por repartir. Toma dos minutos.', b: 'Repartir'};
  if (d.faltan.length) return {ic: '👋', k: 'Persona nueva en la tienda', t: 'Falta la meta de ' + lista(d.faltan), d: 'Asígnale una parte de la meta de ' + mes + ' o déjala en 0.', b: 'Asignar meta'};
  if (d.fuera.length) return {ic: '🎯', k: 'Meta de ' + mes, t: lista(d.fuera.map(x => x.n)) + (d.fuera.length > 1 ? ' ya no están' : ' ya no está') + ' en la tienda', d: 'Reparte su ' + rpPc(d.fuera.reduce((s, x) => s + x.pct, 0)) + ' entre el resto del equipo.', b: 'Repartir'};
  return {ic: '🎯', k: 'Meta de ' + mes, t: 'El reparto no suma 100 %', d: 'Revísalo y vuelve a enviarlo.', b: 'Revisar'};
}
function rpToca(linea){ const a = rpAviso(); return a ? linea(a.ic + ' ' + esc(a.t), esc(a.d), 'var(--warn)', '<button class="btn primary" data-rp>' + a.b + '</button>') : ''; }
/* al abrir la página: se consulta una vez y, si hay algo que hacer, se vuelve a pintar el Inicio */
function rpRevisar(){
  if (RP.visto || !S.data) return; RP.visto = true;
  rpCargar().then(() => { const f = document.getElementById('tkFeed'), v = document.getElementById('tkVentas');
    if (rpAviso() && S.vista === 'inicio' && !$('#modal').innerHTML && (!f || f.scrollTop < 40) && (!v || v.hidden)) renderInicio(); }, () => {});
}
async function rpAbrir(){
  openModal('<div class="skeleton">Cargando…</div>');
  let d; try { d = await rpCargar(true); } catch (e) { openModal('<h3>Meta del equipo</h3><p class="small muted">No se pudo cargar: ' + esc(e.message || e) + '</p><div class="row"><button class="btn grow" id="rpNo">Cerrar</button></div>'); $('#rpNo').onclick = closeModal; return; }
  const mes = rpMesTxt(d.mes), J = d.equipo.filter(g => /gerente/i.test(g.cargo)), jefes = J.length ? J : d.equipo;
  if (!d.meta || !d.equipo.length) { openModal('<h3>Meta de ' + mes + '</h3><p class="small muted">' + (d.meta ? 'No hay personal activo registrado en la tienda.' : 'Todavía no está cargado el presupuesto de ' + mes + '. Vuelve a entrar más tarde.') + '</p><div class="row"><button class="btn grow" id="rpNo">Cerrar</button></div>'); $('#rpNo').onclick = closeModal; return; }
  if (!d.editable) { openModal('<h3>Meta de ' + mes + ': ' + rpUsd(d.meta) + '</h3><p class="small muted">Ya está repartida al 100 %. Si necesitas un cambio, pídeselo a Diego Revelo.</p>' +
      d.equipo.map(g => '<div class="rp-f"><div class="rp-n"><b>' + esc(g.n) + '</b></div><div class="rp-v">' + rpPc(g.pct) + '<small>' + rpUsd(d.meta * g.pct / 100) + '</small></div></div>').join('') + '<div class="row" style="margin-top:12px"><button class="btn grow" id="rpNo">Cerrar</button></div>'); $('#rpNo').onclick = closeModal; return; }
  RP.pct = {}; d.equipo.forEach((g, i) => RP.pct[i] = g.pct != null ? g.pct : d.repartido ? null : g.antes);
  RP.quien = jefes.length === 1 ? jefes[0].n : jefes.some(g => g.n === RP.quien) ? RP.quien : '';
  const nota = d.repartido ? (d.fuera.length ? '<b>' + esc(d.fuera.map(x => x.n + ' (' + rpPc(x.pct) + ')').join(', ')) + '</b> ya no está en la tienda: reparte su parte. ' : '') + (d.faltan.length ? 'Falta la meta de <b>' + esc(d.faltan.join(', ')) + '</b>.' : '')
    : d.mesAntes ? 'Empieza con los porcentajes de ' + rpMesTxt(d.mesAntes) + '. Cámbialos si hace falta.' : 'Pon qué parte de la meta le toca a cada persona.';
  openModal('<div class="rp"><h3>Meta de ' + mes + ': ' + rpUsd(d.meta) + '</h3><p class="small muted" style="margin:0 0 6px">' + nota + ' Quien no participa va en 0.</p>' +
    d.equipo.map((g, i) => '<div class="rp-f" data-rpf="' + i + '"><div class="rp-n"><b>' + esc(g.n) + '</b><small>' + esc(g.cargo.charAt(0).toUpperCase() + g.cargo.slice(1).toLowerCase()) + '</small><span class="rp-d"></span></div>' +
      '<div class="rp-c"><button type="button" data-rpm="-1" aria-label="Bajar a ' + esc(g.n) + '">−</button><input inputmode="decimal" autocomplete="off" aria-label="Porcentaje de ' + esc(g.n) + '" placeholder="?"><button type="button" data-rpm="1" aria-label="Subir a ' + esc(g.n) + '">+</button></div></div>').join('') +
    '<button type="button" class="link" id="rpIg">Repartir en partes iguales</button>' +
    (jefes.length > 1 ? '<label class="f">¿Quién reparte?</label><div class="rp-q">' + jefes.map(g => '<button type="button" data-rpq="' + esc(g.n) + '"' + (g.n === RP.quien ? ' class="on"' : '') + '>' + esc(g.n) + '</button>').join('') + '</div>' : '') +
    '<div class="rp-pie"><div class="rp-b"><i></i></div><div class="rp-t" aria-live="polite"></div><div class="row"><button class="btn ghost" id="rpNo">Cancelar</button><button class="btn ok grow" id="rpSi" disabled></button></div></div></div>');
  const F = [...document.querySelectorAll('[data-rpf]')], si = $('#rpSi'), lee = s => { s = String(s).replace('%', '').replace(',', '.').trim(); if (s === '') return null; const n = Number(s); return isNaN(n) ? null : Math.min(100, Math.max(0, Math.round(n * 100) / 100)); };
  const pinta = salvo => {
    let t = 0, vac = [];
    F.forEach((f, i) => { const v = RP.pct[i], inp = f.querySelector('input'); if (v == null) vac.push(d.equipo[i].n); t += v || 0;
      if (i !== salvo) inp.value = v == null ? '' : String(v).replace('.', ','); f.classList.toggle('falta', v == null); f.querySelector('.rp-d').textContent = v == null ? 'Falta poner su %' : rpUsd(d.meta * v / 100); });
    t = Math.round(t * 100) / 100; const dif = Math.round((100 - t) * 100) / 100, ok = Math.abs(dif) < 0.011;
    const b = document.querySelector('.rp-b'); b.className = 'rp-b' + (ok ? ' ok' : dif < 0 ? ' mal' : ''); b.firstChild.style.width = Math.min(100, t) + '%';
    document.querySelector('.rp-t').innerHTML = ok ? '<b>100 % repartido</b>' : dif > 0 ? 'Vas en ' + rpPc(t) + '. <b>Falta ' + rpPc(dif) + '</b> (' + rpUsd(d.meta * dif / 100) + ')' : 'Vas en ' + rpPc(t) + '. <b>Te pasaste ' + rpPc(-dif) + '</b> (' + rpUsd(-d.meta * dif / 100) + ')';
    si.disabled = !ok || vac.length > 0 || !RP.quien;
    si.textContent = vac.length ? 'Falta ' + vac[0].split(' ')[0] : !ok ? 'Debe sumar 100 %' : !RP.quien ? 'Elige quién reparte' : 'Guardar reparto';
  };
  F.forEach((f, i) => { const inp = f.querySelector('input');
    inp.oninput = () => { RP.pct[i] = lee(inp.value); pinta(i); }; inp.onblur = () => pinta(); inp.onfocus = () => inp.select();
    f.querySelectorAll('[data-rpm]').forEach(b => b.onclick = () => { RP.pct[i] = Math.min(100, Math.max(0, Math.round(((RP.pct[i] || 0) + +b.dataset.rpm) * 100) / 100)); pinta(); }); });
  $('#rpIg').onclick = () => { const n = F.length, base = Math.floor(100 / n); F.forEach((f, i) => RP.pct[i] = base + (i >= n - (100 - base * n) ? 1 : 0)); pinta(); };   // el sobrante va a los últimos (asesores), no al gerente
  document.querySelectorAll('[data-rpq]').forEach(b => b.onclick = () => { RP.quien = b.dataset.rpq; document.querySelectorAll('[data-rpq]').forEach(x => x.classList.toggle('on', x === b)); pinta(); });
  $('#rpNo').onclick = closeModal;
  si.onclick = async () => {
    si.disabled = true; si.textContent = 'Guardando…';
    try {
      RP.d = await api('apiRepartoGuardar', d.mes, RP.quien, d.equipo.map((g, i) => ({p: g.p, pct: RP.pct[i]})));
      (S.data.actividades || []).forEach(a => { if (a.id === 'PP' && !a.hecho && a.periodo < d.mes) a.hecho = {persona: RP.quien, fecha: S.data.hoy}; });
      FDS.ppF = null; closeModal(); toast('Listo: la meta de ' + mes + ' quedó repartida. Cada persona ya ve la suya.', 4000); render();
    } catch (e) { toast(e.message || 'No se pudo guardar. Revisa tu internet.', 5000); pinta(); }
  };
  pinta();
}
document.addEventListener('click', e => { if (e.target.closest('[data-rp]')) rpAbrir(); });
