/* Ventas Steren: anota las visitas y lo que se abre, para saber qué le sirve a cada quien. No guarda ubicación ni datos del teléfono. */
(function () {
  var URL_ = 'https://script.google.com/macros/s/AKfycbxvxIW9iw7D6IyKTMx5Xyj9BW4d_u7G4BMVwRzaI9ug1MIB1tdfVCAWhu2iIWjbz0lgMA/exec';
  var g = function (s, k, v) { try { if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch (e) {} return null; }, azar = function () { return Math.random().toString(36).slice(2, 8); };
  var L = window.localStorage, S = window.sessionStorage, u = g(L, 'ventasU') || 'publico', equipo = g(L, 'ventasE') || azar(); g(L, 'ventasE', equipo);
  var disp = /iPad|Tablet/i.test(navigator.userAgent) ? 'Tableta' : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Celular' : 'Computadora';
  var cola = [], visita, ult = Date.now(), PAUSA = 30 * 60e3, act = 0, zona = '', zonas = [], enviado = '', abierta = null;
  var pon = function (ev, det, seg) { cola.push({t: Date.now(), ev: ev, det: det || '', seg: Math.round(seg || 0)}); };
  var nueva = function (ev) { visita = azar(); zonas = []; enviado = ''; act = 0; pon(ev, (document.getElementById('fuente') || {}).textContent); };
  /* recargar la página o volver antes de 30 minutos es la misma visita */
  var previa = (g(S, 'ventasV') || '').split('|');
  if (previa[0] && Date.now() - previa[1] < PAUSA) { visita = previa[0]; enviado = previa[2] || ''; } else nueva('Ingreso');
  var toque = Date.now(), viva = function () { return document.visibilityState === 'visible' && Date.now() - toque < 120e3; };
  /* tiempo activo: página a la vista y con movimiento en los últimos 2 minutos */
  setInterval(function () { if (!viva()) return; act++; if (abierta) abierta.seg++; }, 1000);
  var cierra = function () { if (abierta) { pon('Abrió', abierta.n, Math.max(1, abierta.seg)); abierta = null; } };
  var manda = function (fin) {
    if (fin) { cierra(); if (act) { pon('Tiempo', '', act); act = 0; } if (zona && zona !== enviado) { pon('Llegó hasta', zona); enviado = zona; } }
    g(S, 'ventasV', visita + '|' + Date.now() + '|' + enviado);
    if (!cola.length) return;
    var b = JSON.stringify({fn: 'apiVentasUso', args: [u, visita, disp, equipo, cola.splice(0, 60)]});
    try { if (navigator.sendBeacon && navigator.sendBeacon(URL_, new Blob([b], {type: 'text/plain'}))) return; } catch (e) {}
    fetch(URL_, {method: 'POST', mode: 'no-cors', body: b, keepalive: true}).catch(function () {});
  };
  ['pointerdown', 'scroll', 'keydown', 'pointermove'].forEach(function (e) { addEventListener(e, function () { toque = Date.now(); }, {passive: true, capture: true}); });
  /* hasta dónde bajó: guarda lo más abajo que vio */
  var marcas = [['tiendas', 'Tiendas'], ['cedis', 'CEDIS B2B'], ['ojo13', 'Gran total']];
  var mira = function () { marcas.forEach(function (m, i) { var e = document.getElementById(m[0]); if (m[0] === 'ojo13') { e = document.querySelector('#cedis .tot'); } if (!e || zonas[i]) return; if (e.getBoundingClientRect().top < innerHeight * (i ? .9 : .6)) { zonas[i] = 1; zona = m[1]; } }); };
  addEventListener('scroll', mira, {passive: true}); setTimeout(mira, 1500);
  document.addEventListener('click', function (ev) {
    var f = ev.target.closest('.fila[data-i]'), li = ev.target.closest('.part li'), es = ev.target.closest('.escena');
    if (f) setTimeout(function () { cierra(); if (f.getAttribute('aria-expanded') === 'true') { var n = f.querySelector('strong').textContent; abierta = {n: n === 'Gran total' ? 'Participación' : n, seg: 0}; } }, 0);
    else if (li) pon('Tocó', 'Participación: ' + li.querySelector('strong').textContent);
    else if (es) pon('Tocó', 'Animación: ' + es.parentNode.querySelector('h3').textContent);
  }, true);
  setInterval(function () { manda(false); }, 60e3); setTimeout(function () { manda(false); }, 2500);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { ult = Date.now(); manda(true); }
    else { toque = Date.now(); if (Date.now() - ult > PAUSA) { nueva('Regreso'); manda(false); } }
  });
  addEventListener('pagehide', function () { manda(true); });
  var pie = document.getElementById('pie'); if (pie) { var p = document.createElement('p'); p.style.margin = '10px 0 0'; p.textContent = 'Esta página registra las visitas y lo que se abre, para mejorarla.'; pie.after(p); p.style.cssText += ';color:#93b6cd;font-size:13px'; }
})();
