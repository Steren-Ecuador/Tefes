/* pch1: Fotos de perchas (Diego 30-nov-2026): una foto por góndola o percha, con fecha y hora, para la revisión de exhibición de Isaac (consultor de Steren México) */
const PCH = {lista: null, carpeta: '', cargando: false, error: '', quien: '', cola: [], ocupado: false};
function pchCargar(){
  if (PCH.cargando) return; PCH.cargando = true; PCH.error = '';
  api('apiPerchasTienda').then(r => { PCH.lista = (r && r.fotos) || []; PCH.carpeta = (r && r.carpeta) || ''; })
    .catch(e => { PCH.error = (e && e.message) || 'No se pudo cargar'; })
    .finally(() => { PCH.cargando = false; if (S.vista === 'per') renderPer(); });
}
function pchReducir(file, sello){   /* como reducirFoto, pero más grande (1920 px) para que se lean productos y precios */
  return new Promise((ok, ko) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1920 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const fs = Math.max(16, Math.round(c.width / 40)); g.font = '600 ' + fs + 'px -apple-system,Roboto,Arial,sans-serif';
      const w = g.measureText(sello).width + fs, hh = fs * 1.7;
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, c.height - hh, w, hh);
      g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(sello, fs / 2, c.height - hh / 2);
      ok(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('No se pudo leer la foto')); };
    img.src = url;
  });
}
const pchHoyN = () => (PCH.lista || []).filter(x => x.fecha === S.data.hoy).length;
function pchFecha(f){ const h = S.data.hoy; if (f === h) return 'Hoy'; const d = new Date(f + 'T12:00'); return isNaN(d) ? f : fechaCorta(f); }
async function pchProcesar(){
  if (PCH.ocupado) return; PCH.ocupado = true;
  try {
    while (PCH.cola.some(x => !x.ok && !x.error)) {
      const it = PCH.cola.find(x => !x.ok && !x.error);
      try {
        const sello = S.data.tienda + ' · ' + it.nombre + ' · ' + fmtDT(it.cuando);
        const r = await api('apiPerchaSubir', await pchReducir(it.file, sello), it.nombre, it.quien);
        it.ok = true; URL.revokeObjectURL(it.prev); PCH.lista = [r].concat(PCH.lista || []);
        if (window.REG) REG.ev('Foto de percha', it.nombre);
      } catch (e) { it.error = (e && e.message) || 'No se pudo subir'; }
      if (S.vista === 'per') renderPer();
    }
    if (PCH.cola.length && PCH.cola.every(x => x.ok)) { toast('Listo: ' + PCH.cola.length + (PCH.cola.length === 1 ? ' foto subida' : ' fotos subidas') + ' 📸'); PCH.cola = []; }
  } finally { PCH.ocupado = false; if (S.vista === 'per') renderPer(); }
}
function pchAgregar(files){
  const L = Array.from(files || []).filter(f => /^image\//.test(f.type || 'image/'));
  if (!L.length) return;
  const inp = $('#pchNom'), base = (inp && inp.value || '').trim(), sel = $('#pchQuien');
  if (sel) PCH.quien = sel.value;
  let n = (PCH.lista || []).length + PCH.cola.filter(x => !x.ok).length;
  L.forEach((f, i) => { n++;
    const nombre = base ? (L.length > 1 ? base + ' (' + (i + 1) + ')' : base) : 'Percha ' + n;
    PCH.cola.push({file: f, prev: URL.createObjectURL(f), nombre, quien: PCH.quien, cuando: new Date(), ok: false, error: ''}); });
  if (inp) inp.value = '';
  renderPer(); pchProcesar();
}
function renderPer(){
  if (PCH.lista == null && !PCH.cargando && !PCH.error) pchCargar();
  const G = gente(), L = PCH.lista || [], hoy = S.data.hoy;
  const usados = [...new Set(L.map(x => x.percha.replace(/ \(\d+\)$/, '')))].slice(0, 40);
  let h = '<div class="card pch-in"><h2 style="margin:0 0 6px">📸 Fotos de perchas</h2>' +
    '<p class="small" style="margin:0 0 10px">Toma <b>una foto por cada góndola o percha</b>: de frente, completa y con buena luz. La app le pone el nombre de la tienda, la fecha y la hora. ' +
    'Con estas fotos Isaac, consultor de Steren México, nos dará sugerencias de cómo exhibir la mercadería.</p>' +
    '<label class="pch-l">¿Qué percha es?<input id="pchNom" list="pchSug" maxlength="60" autocomplete="off" placeholder="Ej.: Góndola 1 · Audio (si lo dejas vacío: Percha ' + (L.length + 1) + ')"></label>' +
    '<datalist id="pchSug">' + usados.map(u => '<option value="' + esc(u) + '">').join('') + '</datalist>' +
    (G.length ? '<label class="pch-l">¿Quién toma la foto?<select id="pchQuien"><option value="">Elige tu nombre</option>' + G.map(n => '<option' + (n === PCH.quien ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></label>' : '') +
    '<div class="row pch-b"><label class="btn primary grow">📷 Tomar foto<input type="file" accept="image/*" capture="environment" id="pchCam" hidden></label>' +
    '<label class="btn grow">🖼️ De la galería<input type="file" accept="image/*" multiple id="pchGal" hidden></label></div></div>';
  if (PCH.cola.length) h += '<div class="card"><b>Subiendo…</b><div class="pch-g">' + PCH.cola.map(x => '<div class="pch-f' + (x.error ? ' err' : '') + '"><img src="' + x.prev + '" alt=""><div><b>' + esc(x.nombre) + '</b><span class="tiny">' +
    (x.ok ? '✓ Subida' : x.error ? '⚠️ ' + esc(x.error) : 'Subiendo…') + '</span></div></div>').join('') + '</div>' +
    (PCH.cola.some(x => x.error) ? '<button class="btn" id="pchReint" style="margin-top:8px">Reintentar</button>' : '') + '</div>';
  if (PCH.error) h += '<div class="card small" style="color:var(--bad)">No se pudieron leer las fotos: ' + esc(PCH.error) + ' <button class="btn" id="pchRe">Reintentar</button></div>';
  else if (PCH.lista == null) h += '<div class="card muted small">Cargando las fotos de la tienda…</div>';
  else if (!L.length) h += '<div class="card muted small">Todavía no hay fotos. Empieza por la primera góndola de la entrada y sigue en orden. 💪</div>';
  else {
    const dias = [...new Set(L.map(x => x.fecha))];
    h += '<div class="pch-res small muted">' + L.length + (L.length === 1 ? ' foto' : ' fotos') + ' · hoy ' + pchHoyN() + (PCH.carpeta ? ' · <a href="' + esc(PCH.carpeta) + '" target="_blank" rel="noopener">Abrir la carpeta</a>' : '') + '</div>';
    h += dias.map(d => '<div class="ts-h">' + esc(pchFecha(d)) + '<small>' + L.filter(x => x.fecha === d).length + ' fotos</small></div><div class="pch-g">' +
      L.filter(x => x.fecha === d).map(x => '<div class="pch-f"><a href="' + esc(x.url) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(thumb(x.url)) + '" alt="' + esc(x.percha) + '"></a><div><b>' + esc(x.percha) + '</b><span class="tiny">' +
        esc(x.hora) + (x.quien ? ' · ' + esc(x.quien) : '') + '</span>' + (x.fecha === hoy ? '<button class="pch-x" data-pchx="' + esc(x.id) + '" title="Borrar esta foto">Borrar</button>' : '') + '</div></div>').join('') + '</div>').join('');
  }
  $('#main').innerHTML = h;
  const cam = $('#pchCam'), gal = $('#pchGal');
  if (cam) cam.onchange = () => pchAgregar(cam.files);
  if (gal) gal.onchange = () => pchAgregar(gal.files);
  const q = $('#pchQuien'); if (q) q.onchange = () => { PCH.quien = q.value; };
  const re = $('#pchRe'); if (re) re.onclick = () => { PCH.error = ''; pchCargar(); renderPer(); };
  const ri = $('#pchReint'); if (ri) ri.onclick = () => { PCH.cola.forEach(x => { if (x.error) x.error = ''; }); renderPer(); pchProcesar(); };
  document.querySelectorAll('[data-pchx]').forEach(b => b.onclick = () => {
    const x = (PCH.lista || []).find(z => z.id === b.dataset.pchx); if (!x || !confirm('¿Borrar la foto "' + x.percha + '"?')) return;
    b.disabled = true; b.textContent = 'Borrando…';
    api('apiPerchaBorrar', x.id).then(() => { PCH.lista = PCH.lista.filter(z => z.id !== x.id); toast('Foto borrada'); renderPer(); })
      .catch(e => { toast((e && e.message) || 'No se pudo borrar'); renderPer(); });
  });
}
function perToca(linea){
  const n = PCH.lista ? PCH.lista.length : null;
  return linea('📸 Fotos de perchas', n == null ? 'Una foto por góndola, con fecha y hora' : n ? n + (n === 1 ? ' foto subida' : ' fotos subidas') + ' · hoy ' + pchHoyN() : 'Todavía no hay fotos',
    n ? 'var(--muted)' : 'var(--warn)', '<button class="btn primary" data-ir="per">Subir fotos</button>');
}
window.pchSlide = (sl, bt) => { const n = PCH.lista ? PCH.lista.length : null;
  return sl(4, '<div class="tk-pic">📸</div>', 'Exhibición', 'Fotos de perchas', n ? n + (n === 1 ? ' foto subida' : ' fotos subidas') + '. Sube una por cada góndola o percha, de frente y completa.' : 'Sube una foto por cada góndola o percha, de frente y completa. La app pone fecha y hora.', bt('Subir fotos', 'data-ir="per"')); };
