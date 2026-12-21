/* bp1 · Buscador de productos tipo Google para "Stock en tiendas".
   Busca por palabras en el nombre del ERP, el título de steren.com.mx, las viñetas y la descripción,
   con sinónimos de Ecuador (parlante = bocina), plurales, abreviaturas del ERP (AUDIF, MICROF, BT)
   y errores de tipeo. Ordena por parecido + stock en mi tienda + Top ventas. */
(function (root) {
  "use strict";
  // Sinónimos: cada grupo vale lo mismo en las dos direcciones.
  const GRUPOS = [
    "AUDIFONO AUDIF AURICULAR HEADPHONE HEADSET EARBUD TWS CASCO",
    "PARLANTE BOCINA ALTAVOZ ALTAVOCES SPEAKER BAFLE",
    "BLUETOOTH BT",
    "WIFI WLAN",
    "CARGADOR CARGA",
    "POWERBANK",
    "MICROFONO MICROF MIC",
    "CAMARA CAM WEBCAM",
    "SEGURIDAD VIGILANCIA CCTV",
    "FOCO BOMBILLO BOMBILLA FOQUITO",
    "LAMPARA LUMINARIA",
    "LUZ LUCES LUCE",
    "REGLETA MULTICONTACTO SUPRESOR",
    "EXTENSION EXTENSOR ALARGADOR",
    "ENCHUFE CLAVIJA TOMACORRIENTE",
    "CELULAR TELEFONO SMARTPHONE MOVIL CEL",
    "PILA BATERIA",
    "SMARTWATCH SMW RELOJ",
    "MOUSE RATON",
    "CONTROLREMOTO MANDO",
    "TELEVISOR TV TELEVISION TELE",
    "COMPUTADORA PC LAPTOP PORTATIL NOTEBOOK COMPU",
    "PENDRIVE MEMORIA",
    "INTELIGENTE SMART SHOME DOMOTICA",
    "GAMER GAMING JUEGO",
    "ESTUCHE FUNDA FORRO CASE PROTECTOR",
    "ROUTER MODEM REPETIDOR",
    "SOPORTE BASE HOLDER BRAZO",
    "TIRALED",
    "INALAMBRICO INALAMBRICA WIRELESS",
    "ALAMBRICO CABLEADO",
    "TECLADO KEYBOARD",
    "PROYECTOR INFOCUS",
    "TIMBRE DINGDONG",
    "LINTERNA LAMPARITA",
    "VENTILADOR ABANICO",
    "CAUTIN SOLDADOR",
    "MULTIMETRO MULTIMEDIDOR TESTER",
    "TRIPODE TRIPIE",
    "AUXILIAR AUX",
    "ADAPTADOR CONVERTIDOR",
    "LIGHTNING IPHONE",
    "MANOSLIBRES",
    "MICROUSB",
    "USBC",
  ];
  // Solo de ida: quien busca la palabra de la izquierda también ve estas.
  const IDA = {
    INALAMBRICO: "BT BLUETOOTH RF WIFI",
    INALAMBRICA: "BT BLUETOOTH RF WIFI",
    WIRELESS: "BT BLUETOOTH RF WIFI",
    SEGURIDAD: "CAMARA ALARMA",
    VIGILANCIA: "CAMARA",
    CARGADOR: "POWERBANK",
    IPHONE: "APPLE",
    ANDROID: "USBC MICROUSB",
    MUSICA: "PARLANTE AUDIFONO",
    CASA: "HOGAR",
    DUCHA: "AGUA IPX",
    PISCINA: "AGUA IPX",
    LLUVIA: "AGUA IPX EXTERIOR",
    AFUERA: "EXTERIOR",
    CORRER: "DEPORTIVO",
    GIMNASIO: "DEPORTIVO",
    GYM: "DEPORTIVO",
    CARRO: "AUTO VEHICULO",
    AUTO: "CARRO VEHICULO",
    FIESTA: "KARAOKE PARLANTE RGB DISCO DJ HUMO ESCENARIO",
    KARAOKE: "MICROFONO PARLANTE",
    NINO: "INFANTIL",
    BEBE: "INFANTIL MONITOR",
    OFICINA: "ESCRITORIO",
    RAPIDA: "PD QC GAN",
    RAPIDO: "PD QC GAN",
    DIADEMA: "OVEREAR ONEAR",
  };
  // Frases que el cliente dice juntas; en el producto se agrega la palabra unida.
  const FRASES = [
    [/\bWI[\s-]?FI\b/g, "WIFI"],
    [/\b(?:POWER[\s-]?BANK|BANCO DE (?:ENERGIA|BATERIA|CARGA|POTENCIA)|BATERIA (?:PORTATIL|EXTERNA)|CARGADOR PORTATIL)\b/g, "POWERBANK"],
    [/\bMANOS[\s-]LIBRES?\b/g, "MANOSLIBRES"],
    [/\b(?:USB[\s-]?(?:TIPO[\s-]?)?C|TIPO[\s-]?C)\b/g, "USBC"],
    [/\bMICRO[\s-]?USB\b/g, "MICROUSB"],
    [/\bSMART[\s-]?WATCH\b/g, "SMARTWATCH"],
    [/\b(?:PEN[\s-]?DRIVE|FLASH[\s-]?DRIVE|MEMORIA USB|MEMORY STICK)\b/g, "PENDRIVE"],
    [/\b(?:TIRAS?|CINTAS?) (?:DE )?(?:LUZ |LUCES )?LEDS?\b/g, "TIRALED"],
    [/\bCONTROL(?:ES)? (?:REMOTOS?|UNIVERSAL(?:ES)?)\b/g, "CONTROLREMOTO"],
    [/\bDING[\s-]?DONG\b/g, "DINGDONG"],
    [/\bOVER[\s-]?EAR\b/g, "OVEREAR"], [/\bON[\s-]?EAR\b/g, "ONEAR"], [/\bIN[\s-]?EAR\b/g, "INEAR"],
    [/\bNOISE CANCELL?(?:ING|ATION)\b|\bCANCELACION (?:ACTIVA )?DE RUIDO\b/g, "ANC"],
    [/\b(\d+(?:[.,]\d+)?)\s+(MM|CM|METROS?|MTS|MT|M|W|V|VCD|VCA|MAH|GB|TB|A|HZ|KHZ|MHZ|GHZ|PULGADAS|PULG|DPI|LM)\b/g, "$1$2"],
    [/\b(\d+(?:[.,]\d+)?)(?:METROS?|MTS|MT)\b/g, "$1M"],
  ];
  const VACIAS = new Set("DE DEL LA EL LOS LAS LO UN UNA UNOS UNAS Y O U PARA POR CON SIN EN AL QUE QUIERO BUSCO BUSCA NECESITO NECESITA TIENE TIENEN HAY ALGO ME MI SU SE ES QUE".split(" "));

  const sinTilde = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
  const raiz = w => {
    if (/^\d/.test(w) || w.length <= 3) return w;
    if (w.length > 4 && /[RLNDZ]ES$/.test(w)) return w.slice(0, -2);
    if (w.endsWith("S") && !w.endsWith("SS")) return w.slice(0, -1);
    return w;
  };
  const trozos = s => (s.match(/[A-Z0-9]+(?:[.,]\d+)?/g) || []);
  const compacto = s => sinTilde(s).replace(/[^A-Z0-9]/g, "");

  // Texto del producto → palabras (con las frases unidas agregadas, no reemplazadas).
  function palabrasProducto(s) {
    let t = sinTilde(s).replace(/C\//g, "CON ").replace(/P\//g, "PARA ");
    const extra = [];
    for (const [re, r] of FRASES) t.replace(re, (...m) => { extra.push(r.replace("$1", m[1] || "").replace("$2", m[2] || "")); return ""; });
    const ts = trozos(t + " " + extra.join(" "));
    for (const w of ts.slice()) { const m = w.match(/^([A-Z]{4,})(\d.*)$/); if (m) ts.push(m[1], m[2]); }
    return ts.map(raiz);
  }
  // Lo que escribe el vendedor → palabras (las frases se reemplazan por la palabra unida).
  function palabrasConsulta(s) {
    let t = sinTilde(s);
    for (const [re, r] of FRASES) t = t.replace(re, r);
    return trozos(t).filter(w => !VACIAS.has(w)).map(raiz);
  }

  const SIN = new Map(), CANON = new Map();
  for (const g of GRUPOS) { const ws = g.split(" ").map(w => raiz(w)); for (const a of ws) if (!CANON.has(a)) CANON.set(a, ws[0]); }
  const canon = w => CANON.get(w) || w;
  const juntar = (a, b) => { if (!SIN.has(a)) SIN.set(a, new Set([a])); SIN.get(a).add(b); };
  for (const g of GRUPOS) { const ws = g.split(" ").map(w => raiz(w)); for (const a of ws) for (const b of ws) juntar(a, b); }
  const DE_IDA = new Set();
  const IDAP = new Set();  // pares "pedida|sugerida": la palabra que el cliente dijo pesa más que la sugerida
  for (const k in IDA) for (const b of IDA[k].split(" ")) { juntar(raiz(k), raiz(b)); DE_IDA.add(raiz(b)); IDAP.add(raiz(k) + "|" + raiz(b)); }

  // Distancia de edición (con trasposición) con corte temprano.
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p2 = null, p = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const c = [i]; let low = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c.push(v); if (v < low) low = v;
      }
      if (low > max) return max + 1;
      p2 = p; p = c;
    }
    return p[b.length];
  }

  // Pesos por dónde aparece la palabra.
  const PESO = { cod: 10, nom: 6, web: 5, vin: 3, txt: 1.5 };
  let IDX = null, VOC = [], LIST = [], PT = [], POS = new Map(), ETQ = new Map();
  const ETQ_FIJA = { USBC: "USB C", POWERBANK: "Power bank", BLUETOOTH: "Bluetooth", WIFI: "Wi-Fi", TIRALED: "Tira LED",
    MANOSLIBRES: "Manos libres", CONTROLREMOTO: "Control remoto", MICROUSB: "Micro USB", SMARTWATCH: "Smartwatch",
    PENDRIVE: "Memoria USB", TV: "TV", PC: "PC", HDMI: "HDMI", RGB: "RGB", LED: "LED", TWS: "TWS", ANC: "Cancelación de ruido",
    AUDIFONO: "Audífonos", PARLANTE: "Parlante", INALAMBRICO: "Inalámbrico", ALAMBRICO: "Alámbrico (con cable)", GAMER: "Gamer",
    INTELIGENTE: "Inteligente", CAMARA: "Cámara", EXTERIOR: "Exterior", DEPORTIVO: "Deportivo", RECARGABLE: "Recargable",
    PORTATIL: "Portátil", OVEREAR: "Over ear (de diadema)", ONEAR: "On ear", INEAR: "In ear (de botón)", MAGNETICO: "Magnético", LIGHTNING: "Lightning (iPhone)", CARGADOR: "Cargador", CABLE: "Cable" };
  const NO_SUGERIR = new Set("STEREN CON PARA TIPO COLOR DOBLE MINI KIT JUEGO NUEVO NUEVA HASTA DESDE MAS USO TU SU LOS LAS DEL ESTE ESTA HTML WWW COM MX ALTA ALTO CHICA CHICO GRANDE MEDIANO SERIE PIEZA PIEZAS MPX PMPO TRUE HIGH SPEED FULL HDMIR WIRELESS EAR OVER PRO PLUS MAX ULTRA SUPER MANO LIBRE VIA PARLANTE AUDIFONO".split(" "));
  function anotarEtiqueta(texto) {
    for (const w of String(texto || "").split(/[^A-Za-zÁÉÍÓÚÑáéíóúñÜü0-9]+/)) {
      if (w.length < 3) continue;
      const k = canon(raiz(sinTilde(w)));
      const ya = ETQ.get(k);
      if (!ya || (ya === ya.toUpperCase() && w !== w.toUpperCase())) ETQ.set(k, w === w.toUpperCase() && w.length > 3 ? w[0] + w.slice(1).toLowerCase() : w);
    }
  }

  function indexar(D, O) {
    IDX = new Map(); LIST = D; PT = []; POS = new Map(); ETQ = new Map();
    const poner = (w, i, peso) => {
      if (!w) return;
      let m = IDX.get(w); if (!m) IDX.set(w, m = new Map());
      if ((m.get(i) || 0) < peso) m.set(i, peso);
    };
    D.forEach((p, i) => {
      const cod = sinTilde(p[0]);
      poner(compacto(cod), i, PESO.cod);
      trozos(cod).forEach(w => poner(w, i, PESO.cod * 0.8));
      String(p[2] || "").split(" ").forEach(b => b && poner(b, i, PESO.cod));
      palabrasProducto(p[1]).forEach(w => poner(w, i, PESO.nom));
      const slug = String(p[9] || "").split("/").pop().replace(/\.html?$/, "").replace(/-/g, " ");
      palabrasProducto(slug).forEach(w => poner(w, i, PESO.web));
      (p[10] || []).forEach(b => palabrasProducto(b).forEach(w => poner(w, i, PESO.vin)));
      palabrasProducto(p[O + 12] || "").forEach(w => poner(w, i, PESO.txt));
      palabrasProducto(p[O + 13] || "").forEach(w => poner(w, i, PESO.vin));   // categorías de steren.com.ec
      palabrasProducto(p[O + 14] || "").forEach(w => poner(w, i, PESO.web));   // título en steren.com.ec
      POS.set(p, i);
      PT[i] = new Set([...palabrasProducto(p[1]), ...palabrasProducto(slug), ...palabrasProducto(p[O + 14] || "")].map(canon));
      anotarEtiqueta(p[1]); anotarEtiqueta(p[O + 14]); anotarEtiqueta((p[10] || []).join(" ")); anotarEtiqueta(p[O + 12]);
    });
    VOC = [...IDX.keys()].sort();
  }

  // Palabras del índice que empiezan con w (búsqueda binaria sobre el vocabulario ordenado).
  function prefijos(w) {
    let lo = 0, hi = VOC.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (VOC[m] < w) lo = m + 1; else hi = m; }
    const r = [];
    for (let k = lo; k < VOC.length && VOC[k].startsWith(w); k++) { r.push(VOC[k]); if (r.length > 400) break; }
    return r;
  }

  // Puntaje de cada producto para una palabra de la consulta.
  function puntajePalabra(w) {
    const res = new Map(); res.fuerte = new Set();   // fuerte: tiene la palabra que dijo el cliente (o un sinónimo de verdad)
    let duro = true;
    const sumar = (tok, f) => {
      const m = IDX.get(tok); if (!m) return;
      for (const [i, peso] of m) { const v = peso * f; if ((res.get(i) || 0) < v) res.set(i, v); if (duro) res.fuerte.add(i); }
    };
    const alts = SIN.get(w) || new Set([w]);
    for (const a of alts) {
      const f = a === w ? 1 : IDAP.has(w + "|" + a) ? 0.45 : 0.85;
      duro = f >= 0.85;
      sumar(a, f);
      const pre = a === w ? (a.length >= 2 && !/^\d+$/.test(a)) || a.length >= 3 : a.length >= 5 || (DE_IDA.has(a) && a.length >= 3);
      if (pre) for (const t of prefijos(a)) if (t !== a) sumar(t, f * (a.length >= 4 ? 0.8 : 0.6));
      // abreviaturas del ERP: MICROF, AUDIF, RECAR son el inicio de la palabra buscada
      if (a.length >= 6 && !/\d/.test(a)) for (let k = 5; k < a.length; k++) if (IDX.has(a.slice(0, k))) sumar(a.slice(0, k), f * 0.5);
    }
    return res;
  }

  // Error de tipeo: palabra conocida (índice o sinónimos) más parecida.
  function corregir(w) {
    if (w.length < 4 || /\d/.test(w)) return null;
    const max = w.length >= 7 ? 2 : 1;
    let mejor = max + 1, cands = [];
    const ver = t => {
      if (/\d/.test(t) || Math.abs(t.length - w.length) > max) return;
      const d = dist(w, t, max);
      if (d < mejor) { mejor = d; cands = [t]; } else if (d === mejor) cands.push(t);
    };
    VOC.forEach(ver); SIN.forEach((_, t) => ver(t));
    if (mejor > max) return null;
    // la corrección con más productos
    const n = t => { let c = 0; for (const s of (SIN.get(t) || [t])) c += (IDX.get(s) || new Map()).size; return c; };
    cands.sort((a, b) => n(b) - n(a));
    return cands[0];
  }

  /* buscar(texto, {mi, O, ALL}) → {exactos:[p], todos:[{p,s}], parecidos:[{p,s}]} */
  function buscar(texto, o) {
    const O = o.O, mi = o.mi;
    let ws = [...new Set(palabrasConsulta(texto))];
    if (!ws.length) return { todos: [], parecidos: [], palabras: [] };
    const corregidas = {};
    let listas = ws.map(w => {
      let m = puntajePalabra(w);
      if (!m.size) { const c = corregir(w); if (c) { corregidas[w] = c; m = puntajePalabra(c); m.forEach((v, i) => m.set(i, v * 0.8)); } }
      return m;
    });
    const extra = i => {
      const p = LIST[i]; let tot = 0; for (let k = 0; k < 12; k++) tot += Math.max(0, p[O + k]);
      const aqui = mi >= 0 ? Math.max(0, p[O + mi]) : 0;
      let b = 0;
      if (aqui > 0) b += 4; if (tot > 0) b += 2; else b -= 3;
      if (p[6]) b += 1.5;
      if (p[4] === "Línea" || p[4] === "Nuevo") b += 1; else if (p[4] === "Descontinuado") b -= 1;
      if ((p[8] || []).length) b += 0.5;
      return b;
    };
    const cq = compacto(texto);
    // lo principal: que tenga TODO lo que pidió el cliente, con sus palabras, en el nombre o título, pesa más que el stock
    const total = (i, ls) => ls.reduce((a, m) => a + (m.get(i) || 0), 0) + extra(i) + (compacto(LIST[i][0]) === cq ? 50 : 0) + (ls.every(m => m.fuerte && m.fuerte.has(i) && m.get(i) >= 4) ? 10 : 0);
    // Todas las palabras
    let base = listas.slice().sort((a, b) => a.size - b.size);
    const todos = [];
    for (const i of base[0].keys()) if (base.every(m => m.has(i))) todos.push({ p: LIST[i], s: total(i, listas) });
    // fuera los que solo lo mencionan de pasada (p. ej. una cámara "con bocina" al buscar parlante)
    const rel = i => listas.reduce((a, m) => a + (m.get(i) || 0), 0);
    if (todos.length > 8) { const mx = Math.max(...todos.map(x => rel(POS.get(x.p)))); for (let k = todos.length - 1; k >= 0; k--) if (rel(POS.get(todos[k].p)) < mx * 0.4) todos.splice(k, 1); }
    todos.sort((a, b) => b.s - a.s);
    // Si no hay nada (o casi), mostrar los que tienen casi todas las palabras
    let parecidos = [];
    if (todos.length < 3 && ws.length >= 2) {
      const cuenta = new Map();
      listas.forEach(m => { for (const i of m.keys()) cuenta.set(i, (cuenta.get(i) || 0) + 1); });
      const ya = new Set(todos.map(x => x.p[0]));
      for (const [i, n] of cuenta) if (n >= ws.length - 1 && !ya.has(LIST[i][0])) parecidos.push({ p: LIST[i], s: total(i, listas) });
      parecidos.sort((a, b) => b.s - a.s); parecidos = parecidos.slice(0, 30);
    }
    return { todos, parecidos, palabras: ws, corregidas };
  }

  // Como un asesor: qué preguntarle al cliente para afinar (características que separan los resultados).
  function sugerencias(res, max) {
    const lista = res.todos.slice(0, 80);
    if (lista.length < 4) return [];
    const fuera = new Set();
    for (const w of res.palabras || []) { fuera.add(canon(w)); for (const s of (SIN.get(w) || [])) fuera.add(canon(s)); }
    for (const k in (res.corregidas || {})) { const c = res.corregidas[k]; fuera.add(canon(c)); for (const s of (SIN.get(c) || [])) fuera.add(canon(s)); }
    const n = new Map();
    for (const x of lista) for (const t of (PT[POS.get(x.p)] || [])) n.set(t, (n.get(t) || 0) + 1);
    const out = [];
    for (const [t, c] of n) {
      if (fuera.has(t) || NO_SUGERIR.has(t) || VACIAS.has(t)) continue;
      const num = /^\d/.test(t);
      if (num ? !/^\d+(?:[.,]\d+)?(?:W|M|MAH|K|GB|MPX|MM|PULGADAS)$/.test(t) : (t.length < 3 && !ETQ_FIJA[t])) continue;
      if (/\d/.test(t) && !num) continue;
      const f = c / lista.length;
      if (c < 2 || f > 0.8 || f < 0.06) continue;
      out.push({ w: t, n: c, label: ETQ_FIJA[t] || (num ? t.toLowerCase().replace(/mah$/, "mAh").replace(/mpx$/, " Mpx") : (e => e[0].toUpperCase() + e.slice(1))(ETQ.get(t) || t.toLowerCase())), num });
    }
    // primero las palabras (uso, tipo), luego medidas
    out.sort((a, b) => (a.num - b.num) || (b.n - a.n));
    return out.slice(0, max || 10);
  }

  root.Buscador = { indexar, buscar, sugerencias, palabrasConsulta, compacto };
  if (typeof module !== "undefined") module.exports = root.Buscador;
})(typeof window !== "undefined" ? window : globalThis);
