<script>/* pch1: Fotos de perchas por tienda (Diego 30-nov-2026) para la revisión de exhibición de Isaac, consultor de Steren México.
   Datos: window.pchFuente() → {fotos:[{id,fecha,hora,tienda,percha,quien,url,carpeta}], tiendas:[...], raiz:'enlace carpeta de todas'} */
(function(){
  const P = {d: null, cargando: false, error: '', t: ''};
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const th = u => { const m = String(u || '').match(/\/d\/([^/]+)/); return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w400' : u; };
  const fc = f => f ? f.slice(8, 10) + '/' + f.slice(5, 7) : '';
  const carp = id => id ? 'https://drive.google.com/drive/folders/' + id : '';
  function cargar(){
    if (P.cargando || !window.pchFuente) return; P.cargando = true; P.error = ''; pintar();
    Promise.resolve().then(() => window.pchFuente()).then(d => { P.d = d || {fotos: [], tiendas: []}; })
      .catch(x => { P.error = (x && x.message) || 'No se pudo cargar.'; }).finally(() => { P.cargando = false; pintar(); });
  }
  function pintar(){
    const el = document.getElementById('pchBody'); if (!el) return;
    if (!P.d) { el.innerHTML = P.error ? '<div class="panel empty">No se pudieron leer las fotos (' + e(P.error) + '). <button class="btn" id="pchRe">Reintentar</button></div>' : '<div class="skeleton">Cargando fotos de perchas…</div>';
      const r = document.getElementById('pchRe'); if (r) r.onclick = cargar; return; }
    const F = P.d.fotos || [], T = [...new Set((P.d.tiendas || []).concat(F.map(x => x.tienda)))];
    const por = t => F.filter(x => x.tienda === t);
    let h = '<div class="sec-h"><h2>Fotos de perchas</h2><span class="hint">Cada tienda sube una foto por góndola o percha, con fecha y hora. Son para la revisión de exhibición de Isaac (Steren México).</span></div>';
    h += '<div class="panel" style="padding:12px 14px;margin-bottom:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center"><span style="flex:1;min-width:200px"><b>' + F.length + '</b> fotos de <b>' + T.filter(t => por(t).length).length + '</b> de ' + T.length + ' tiendas.' +
      (T.some(t => !por(t).length) ? ' Faltan: ' + T.filter(t => !por(t).length).map(e).join(', ') + '.' : '') + '</span>' +
      (P.d.raiz ? '<a class="btn" href="' + e(P.d.raiz) + '" target="_blank" rel="noopener">📁 Carpeta de todas las tiendas</a><button class="btn" id="pchCopia">Copiar enlace para Isaac</button>' : '') +
      '<button class="btn" id="pchAct">Actualizar</button></div>';
    h += '<div class="panel flush" style="overflow-x:auto;margin-bottom:12px"><table class="us"><thead><tr><th class="l">Tienda</th><th>Fotos</th><th>Última foto</th><th></th></tr></thead><tbody>' +
      T.map(t => { const L = por(t), u = L[0];
        return '<tr data-pcht="' + e(t) + '" style="cursor:pointer' + (P.t === t ? ';background:var(--surface-2,#eef3f8)' : '') + '"><td class="l"><b>' + e(t) + '</b></td><td>' + (L.length || '<span style="color:var(--bad,#b3261e)">0</span>') + '</td><td>' +
          (u ? e(fc(u.fecha) + ' ' + u.hora) : '–') + '</td><td>' + (u && u.carpeta ? '<a href="' + e(carp(u.carpeta)) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">Carpeta</a>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    const sel = P.t ? por(P.t) : F.slice(0, 60);
    h += '<div class="sec-h"><h2>' + (P.t ? e(P.t) : 'Últimas fotos') + '</h2><span class="hint">' + (P.t ? 'Toca otra tienda en la tabla para cambiar.' : 'Toca una tienda en la tabla para ver solo las suyas.') + '</span></div>';
    h += !sel.length ? '<div class="panel empty">Sin fotos todavía.</div>' : '<div class="pchp-g">' + sel.map(x => '<a class="pchp-f" href="' + e(x.url) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + e(th(x.url)) + '" alt=""><span><b>' + e(x.percha) + '</b><small>' +
      (P.t ? '' : e(x.tienda) + ' · ') + e(fc(x.fecha) + ' ' + x.hora) + (x.quien ? ' · ' + e(x.quien) : '') + '</small></span></a>').join('') + '</div>';
    el.innerHTML = h;
    el.querySelectorAll('[data-pcht]').forEach(r => r.onclick = () => { P.t = P.t === r.dataset.pcht ? '' : r.dataset.pcht; pintar(); });
    const a = document.getElementById('pchAct'); if (a) a.onclick = cargar;
    const c = document.getElementById('pchCopia'); if (c) c.onclick = () => { try { navigator.clipboard.writeText(P.d.raiz).then(() => { c.textContent = '✓ Enlace copiado'; }); } catch (x) { prompt('Copia el enlace:', P.d.raiz); } };
  }
  window.pchPanel = () => { if (!P.d) cargar(); else pintar(); };
})();
</script>
<style>/* pch1 */.pchp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}.pchp-f{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface,#fff);color:inherit;text-decoration:none}
.pchp-f img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:#eef1f5}.pchp-f span{padding:6px 8px;display:flex;flex-direction:column;gap:2px;font-size:13px}.pchp-f small{opacity:.7;font-size:11.5px}</style>
