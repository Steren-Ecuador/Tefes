#!/usr/bin/env python3
"""dm1 (Diego 23-dic-2026): diferir a meses (1 a 6) el descuento de inventario, para todos o por persona.
Cada persona del reparto guarda m = meses (solo si es más de 1). Cuotas iguales al centavo; la última lleva la diferencia.
Uso: python3 aplicar_dm1.py archivo [...]
  PDF y correo: admin, Panel.html, InformePdf.html, InformeInventario.gs, tefes panel.html y tienda.html
  Selector (Informe, informes guardados y Cobros): solo en el admin (se reconoce por 'function cbRegistrar')."""
import sys
MARCA = 'dm1'
FIRMA0 = "  const firma = r => `<table"
FIRMA1 = """  const cuo = r => { const m = Math.round(Number(r.m) || 1); if (m < 2 || !(Number(r.v) > 0)) return ''; const t = Math.round(r.v * 100), c = Math.floor(t / m), u = t - c * (m - 1);   // dm1: cuotas mensuales
    return `<br><span style="font-size:10px">en <b>${m} meses</b>:<br>${u === c ? m + ' cuotas de ' + d(c / 100) : (m - 1) + (m > 2 ? ' cuotas' : ' cuota') + ' de ' + d(c / 100) + '<br>y la última de ' + d(u / 100)}</span>`; };
  const firma = r => `<table"""
VAL0 = """Valor a descontar<br><b style="font-size:14px">${d(r.v)}</b></td>"""
VAL1 = """Valor a descontar<br><b style="font-size:14px">${d(r.v)}</b>${cuo(r)}</td>"""
ACE0 = "el valor indicado junto a nuestro nombre.</p>"
ACE1 = "el valor indicado junto a nuestro nombre${f.reparto.some(r => Number(r.m) > 1) ? ', en las cuotas mensuales ahí detalladas' : ''}.</p>"
COR0 = "(f.reparto || []).map(r => r.n + ': ' + ivMon(r.v)).join('\\n')"
COR1 = "(f.reparto || []).map(r => r.n + ': ' + ivMon(r.v) + dmTxt(r.v, r.m, ' en ')).join('\\n')"
ANT_TXT = "const infFilas = () =>"
TXT = """/* dm1: descuento diferido en meses. 'en 3 meses (2 de $10,00 y 1 de $10,01)' */
const dmTxt = (v, m, pre) => { m = Math.round(Number(m) || 1); if (m < 2 || !(Number(v) > 0)) return ''; const t = Math.round(v * 100), c = Math.floor(t / m), u = t - c * (m - 1);
  return (pre || '') + m + ' meses (' + (u === c ? m + ' de ' + ivMon(c / 100) : (m - 1) + ' de ' + ivMon(c / 100) + ' y 1 de ' + ivMon(u / 100)) + ')'; };
"""
ADM_FN = """const DM_MAX = 6;
const dmOps = (m, varios) => (varios ? '<option value="" selected disabled>Distinto por persona</option>' : '') + Array.from({length: DM_MAX}, (x, i) => i + 1).map(k => `<option value="${k}"${!varios && k === m ? ' selected' : ''}>${k === 1 ? 'En 1 mes' : 'En ' + k + ' meses'}</option>`).join('');
const dmComun = L => { const s = new Set(L.map(r => Number(r.m) || 1)); return s.size > 1 ? 0 : [...s][0] || 1; };   // 0 = distinto por persona
/* cambia los meses de un informe guardado que todavía no está firmado; si ya está en Cobros, también ahí */
function dmAbrir(id, ancla){
  document.querySelectorAll('.dm-form').forEach(x => x.remove());
  const r0 = infFilas().find(x => x[0] === id), f = r0 && infDatos(r0), L = f && (f.reparto || []).filter(r => Number(r.v) > 0);
  if (!L || !L.length) return toast('Este informe no tiene reparto para diferir.');
  const box = document.createElement('div'); box.className = 'an-form dm-form'; box.style.margin = '8px 0';
  const pinta = () => { const c = dmComun(L);
    box.innerHTML = `<b>Diferir el descuento de ${esc(id)}</b>
      <div class="dm-todos"><span>Todos</span><select data-dmt aria-label="Meses para todos">${dmOps(c, !c)}</select></div>
      ${L.map((r, i) => `<div class="dm-p"><span>${esc(r.n)}<br><span class="small faint">${ivMon(r.v)}${esc(dmTxt(r.v, r.m, ' en '))}</span></span><select data-dmp="${i}" aria-label="Meses de ${esc(r.n)}">${dmOps(Number(r.m) || 1)}</select></div>`).join('')}
      <p class="r-falta" hidden></p>
      <div class="actions" style="margin:0"><button class="btn primary" data-dmok>Guardar</button><button class="btn" data-dmno>Cancelar</button></div>
      <span class="small faint">Después de guardar, descarga otra vez el PDF para firmar: sale con las cuotas.</span>`;
    const pon = (r, m) => { if (m > 1) r.m = m; else delete r.m; };
    box.querySelector('[data-dmt]').onchange = e => { L.forEach(r => pon(r, +e.target.value)); pinta(); };
    box.querySelectorAll('[data-dmp]').forEach(s => s.onchange = () => { pon(L[+s.dataset.dmp], +s.value); pinta(); });
    box.querySelector('[data-dmno]').onclick = () => box.remove();
    box.querySelector('[data-dmok]').onclick = async e => {
      const b = e.target, falta = box.querySelector('.r-falta'); b.disabled = true; b.textContent = 'Guardando…'; falta.hidden = true;
      try {
        const [v, cb] = await Promise.all([getRange(INF_TAB + '!A1:N', true, CLAVES), getRange(CB_TAB + '!A1:L', true, CLAVES)]), i = v.findIndex(x => x[0] === id);
        if (i < 1) throw {message: 'no encontré el informe'};
        if (/^(Firmado|Archivado)$/.test(v[i][13] || '')) throw {message: 'el informe ya está ' + v[i][13].toLowerCase()};
        const enCb = cb.map((x, k) => ({x, n: k + 1})).filter(o => o.n > 1 && o.x[0] === id);
        if (enCb.some(o => cbNum(o.x[7]) > 0)) throw {message: 'ya tiene cuotas descontadas; cámbialo en Cobros al personal'};
        const datos = JSON.stringify(f), texto = f.reparto.map(r => r.n + ': ' + ivDin(r.v) + (r.m > 1 ? ' (' + r.m + ' meses)' : '')).join(' | ');
        await setRange(INF_TAB + '!P' + (i + 1), [[datos]], CLAVES);
        await setRange(INF_TAB + '!M' + (i + 1), [[texto]], CLAVES);
        for (const o of enCb) { const p = L.find(r => r.n === o.x[3]); if (p) { o.x[6] = p.m || 1; await setRange(CB_TAB + '!G' + o.n, [[p.m || 1]], CLAVES); } }
        r0[15] = datos; r0[12] = texto; st.cb = cb;
        toast('Meses guardados en ' + id); infLista(); cbPintar();
      } catch (err) { b.disabled = false; b.textContent = 'Guardar'; falta.textContent = 'No se pudo guardar: ' + (err && err.code ? errorCopy(err) : (err && err.message || err)); falta.hidden = false; }
    }; };
  pinta(); ancla.after(box); box.scrollIntoView({block: 'nearest', behavior: 'smooth'});
}
"""
ADMIN = [
(".if-per input{width:20px;height:20px}", """.if-per input{width:20px;height:20px}
.if-per select,.dm-form select,.dm-todos select{font:inherit;font-size:14px;padding:5px 8px;max-width:100%}.if-per select{margin-top:4px}   /* dm1 */
.if-per .v{text-align:right}@media(max-width:600px){#ivInf .sv-it{grid-template-columns:minmax(0,1fr)}#ivInf .sv-it .pol-acc{justify-content:flex-start}}
.dm-todos,.dm-p{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px;padding:6px 2px}.dm-todos[hidden]{display:none}.dm-todos{font-weight:600;border-bottom:1px solid var(--line)}"""),
# informe nuevo
("modo: '4060', obs: ''", "modo: '4060', meses: {} /* dm1 */, obs: ''"),
("""    <div id="infGente">${gente.map((p, i) => `<label class="if-per"><input type="checkbox" data-p="${i}" checked><span>${esc(p.n)}<br><span class="small faint">${esc(p.c)}</span></span><span""",
 """    <div class="dm-todos" id="infMesT" hidden><span>Diferir a meses · todos</span><select id="infMesTS" aria-label="Meses para todos"></select></div>   <!-- dm1 -->
    <div id="infGente">${gente.map((p, i) => `<label class="if-per"><input type="checkbox" data-p="${i}" checked><span>${esc(p.n)}<br><span class="small faint">${esc(p.c)}</span><br><select data-mes="${i}" aria-label="Meses de ${esc(p.n)}" hidden>${dmOps(1)}</select></span><span"""),
("""  $('#infLider').onchange = e =>""",
 """  $('#infMesTS').onchange = e => { S.gente.forEach(p => { S.meses[p.n] = +e.target.value; }); infCalc(); };   /* dm1 */
  $('#infGente').querySelectorAll('[data-mes]').forEach(s => s.onchange = () => { S.meses[S.gente[+s.dataset.mes].n] = +s.value; infCalc(); });
  $('#infLider').onchange = e =>"""),
("""  Object.assign(S, {falt: Math.round(falt""", """  rep.forEach(r => { if (S.meses[r.n] > 1 && r.v > 0) r.m = S.meses[r.n]; });   /* dm1 */
  Object.assign(S, {falt: Math.round(falt"""),
("""<br><span class="faint">líder 40%</span>' : '') : '<span class="faint">no firma</span>'; });""",
 """<br><span class="faint">líder 40%</span>' : '') + (x.m ? '<br><span class="faint">' + dmTxt(x.v, x.m).replace(' (', '<br>').replace(')', '').replace(' y ', '<br>y ') + '</span>' : '') : '<span class="faint">no firma</span>';
    const s = $('#infGente [data-mes="' + i + '"]'); if (s) { s.hidden = !(x && x.v > 0); s.value = String(S.meses[p.n] || 1); } });   /* dm1 */
  { const conV = rep.filter(r => r.v > 0), c = dmComun(conV); $('#infMesT').hidden = !conV.length; $('#infMesTS').innerHTML = dmOps(c, !c); }"""),
("""S.rep.map(r => r.n + ': ' + ivDin(r.v)).join(' | ')""", """S.rep.map(r => r.n + ': ' + ivDin(r.v) + (r.m ? ' (' + r.m + ' meses)' : '')).join(' | ')"""),
# informes guardados
("""data-inffir="${esc(r[0])}">Firmado</button>`}""", """data-infdif="${esc(r[0])}" title="Cobrar el descuento en varios meses">Diferir</button><button class="btn" data-inffir="${esc(r[0])}">Firmado</button>`}"""),
("""  el.querySelectorAll('[data-infarc]').forEach(""", """  el.querySelectorAll('[data-infdif]').forEach(b => b.onclick = () => dmAbrir(b.dataset.infdif, b.closest('.sv-it')));   /* dm1 */
  el.querySelectorAll('[data-infarc]').forEach("""),
# cobros
("p.n, p.c || '', Number(p.v), 1, 0,", "p.n, p.c || '', Number(p.v), p.m || 1 /* dm1 */, 0,"),
("""      <div style="margin-top:8px">${g.L.map(x => { const p = cbPagado(x)""",
 """      <div style="margin-top:8px">${(M => M.length > 1 ? (c => `<div class="dm-todos"><span>Diferir a meses · todos${M.length < g.L.length ? '<br><span class="small faint">menos a quienes ya se les descontó</span>' : ''}</span><select data-cbtodos="${esc(g.k)}" aria-label="Meses para todos">${dmOps(c, !c)}</select></div>`)(dmComun(M.map(x => ({m: x.cu})))) : '')(g.L.filter(x => !x.des))}${g.L.map(x => { const p = cbPagado(x)"""),
("""  el.querySelectorAll('[data-cbmas]').forEach(""", """  el.querySelectorAll('[data-cbtodos]').forEach(s => s.onchange = () => { s.disabled = true; cbGuardar(G[s.dataset.cbtodos].filter(x => !x.des).map(x => Object.assign({}, x, {cu: +s.value}))); });   /* dm1 */
  el.querySelectorAll('[data-cbmas]').forEach("""),
]
def cambia(s, a, b, p, varias=False):
    n = s.count(a); assert n >= 1 if varias else n == 1, (p, n, a[:90])
    return s.replace(a, b)
for p in sys.argv[1:]:
    s = open(p, encoding='utf-8', newline='').read()
    if 'dm1: cuotas mensuales' in s: print('ya estaba', p); continue
    n = s.count(FIRMA0); assert n and n == s.count(VAL0) == s.count(ACE0), (p, n, s.count(VAL0), s.count(ACE0))
    for a, b in ((FIRMA0, FIRMA1), (VAL0, VAL1), (ACE0, ACE1)): s = cambia(s, a, b, p, True)
    adm = 'function cbRegistrar' in s
    if COR0 in s: s = cambia(s, COR0, COR1, p); s = cambia(s, ANT_TXT, TXT + (ADM_FN if adm else '') + ANT_TXT, p)
    if adm:
        for a, b in ADMIN: s = cambia(s, a, b, p)
    open(p, 'w', encoding='utf-8', newline='').write(s); print('dm1 ->', p, '(admin)' if adm else '', n)
