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
    "COPLE UNION ACOPLADOR EMPALME",
    "WIFI WLAN",
    "CARGADOR CARGA",
    "POWERBANK",
    "MICROFONO MICROF MIC",
    "CAMARA CAM",
    "SEGURIDAD VIGILANCIA CCTV",
    "FOCO BOMBILLO BOMBILLA FOQUITO",
    "LAMPARA LUMINARIA",
    "LUZ LUCES LUCE",
    "REGLETA MULTICONTACTO SUPRESOR",
    "EXTENSION EXTENSOR ALARGADOR",
    "ENCHUFE CLAVIJA TOMACORRIENTE",
    "CELULAR TELEFONO SMARTPHONE MOVIL CEL",
    "PILA BATERIA",
    "SMARTWATCH SMW",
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
    "BASCULA BALANZA PESA GRAMERA",
    "INTERRUPTOR APAGADOR",
    "DESARMADOR DESTORNILLADOR",
    "AEROSOL SPRAY",
    "MOSQUITO INSECTO ZANCUDO MOSCA",
    "VIDEOJUEGO CONSOLA",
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
    INTERNET: "WIFI ROUTER REPETIDOR",
    SENAL: "WIFI REPETIDOR ANTENA",
    RELOJ: "SMARTWATCH",
    WEBCAM: "COMPUTADORA",
    ENCHUFE: "CONTACTO SOCKET MULTICONTACTO",
    TOMACORRIENTE: "CONTACTO SOCKET",
    MOSQUITO: "EXTERMINADOR RAQUETA",
    MALETA: "EQUIPAJE", COCINA: "GRAMERA", PESARSE: "CORPORAL", PERSONA: "CORPORAL",
    VIDEO: "SOLAPA CELULAR", GRABAR: "SOLAPA CELULAR",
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
    [/\b(?:TIPO )?(?:DOBLE|2) A\b(?! )|\bDOBLE A\b/g, "AA"], [/\bTRIPLE A\b/g, "AAA"],
    [/\bWEB[\s-]?CAMS?\b|\bCAMARAS? (?:WEB|PARA (?:LA )?(?:COMPUTADORA|COMPU|PC|LAPTOP))\b/g, "WEBCAM"],
    [/\bLUCES LEDS?\b/g, "TIRALED"],
    [/\bCAMARAS? (?:PARA|DE) (?:EL |MI |LA )?BEBES?\b/g, "MONITOR BEBE"],
    [/\bRELOJ(?:ES)? INTELIGENTES?\b/g, "SMARTWATCH"],
    [/\bWALKIE[\s-]?TALKIES?\b|\bRADIOS? DE COMUNICACION\b/g, "RADIO VIAS"],
    [/\bVOLT(?:IO)?S?\b/g, "V"], [/\bWATTS?\b|\bVATIOS?\b/g, "W"],
    [/\b(?:WI[\s-]?FI|INTERNET|SENAL)(?: \w+)? NO (?:ME )?(?:LLEGA|ALCANZA|AGARRA|COGE)\b/g, "REPETIDOR WIFI"],
    [/\b(CAMARAS?) (?:PARA|DE) (?:LA |MI |EL )?(?:CASA|NEGOCIO|LOCAL|TIENDA)\b/g, "$1 SEGURIDAD"],
    [/\bPILAS? (?:DE|PARA) (?:EL |MI )?RELOJ(?:ES)?\b/g, "PILA BOTON"],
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
  const VACIAS = new Set("DE DEL LA EL LOS LAS LO UN UNA UNOS UNAS Y O U PARA POR CON SIN EN AL QUE QUIERO BUSCO BUSCA NECESITO NECESITA TIENE TIENEN HAY ALGO ME MI SU SE ES QUE MIS TUS COMO DONDE SIRVE SIRVA FUNCIONE BARATO BARATOS BARATA BARATAS ECONOMICO ECONOMICOS BUENO BUENOS BUENA BUENAS NO LLEGA PUEDA".split(" "));

  // Dónde o para qué lo va a usar: ayuda a ordenar, pero nunca deja afuera un producto por no decirlo.
  const CONTEXTO = new Set("CASA HOGAR CUARTO DORMITORIO HABITACION SALA BANO COCINA PATIO CINE OFICINA NEGOCIO LOCAL TIENDA FIESTA REGALO NAVIDAD COLEGIO ESCUELA TRABAJO GRABAR VIDEO ESCUCHAR MUSICA USAR".split(" "));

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
  let NUC = [], PRI = [], DES = [];   // qué ES el producto, su primera palabra, y PARA qué sirve
  let IDX = null, VOC = [], LIST = [], PT = [], POS = new Map(), ETQ = new Map();
  const ETQ_FIJA = { USBC: "USB C", POWERBANK: "Power bank", BLUETOOTH: "Bluetooth", WIFI: "Wi-Fi", TIRALED: "Tira LED",
    MANOSLIBRES: "Manos libres", CONTROLREMOTO: "Control remoto", MICROUSB: "Micro USB", SMARTWATCH: "Smartwatch",
    PENDRIVE: "Memoria USB", TV: "TV", PC: "PC", HDMI: "HDMI", RGB: "RGB", LED: "LED", TWS: "TWS", ANC: "Cancelación de ruido",
    AUDIFONO: "Audífonos", PARLANTE: "Parlante", INALAMBRICO: "Inalámbrico", ALAMBRICO: "Alámbrico (con cable)", GAMER: "Gamer",
    INTELIGENTE: "Inteligente", CAMARA: "Cámara", EXTERIOR: "Exterior", DEPORTIVO: "Deportivo", RECARGABLE: "Recargable",
    PORTATIL: "Portátil", OVEREAR: "Over ear (de diadema)", ONEAR: "On ear", INEAR: "In ear (de botón)", MAGNETICO: "Magnético", LIGHTNING: "Lightning (iPhone)", CARGADOR: "Cargador", CABLE: "Cable" };
  const NO_SUGERIR = new Set("COMPATIBLE ASISTENTE BANDA BOX MOSTRAR SEGUIDOR STEREN CON PARA TIPO COLOR DOBLE MINI KIT JUEGO NUEVO NUEVA HASTA DESDE MAS USO TU SU LOS LAS DEL ESTE ESTA HTML WWW COM MX ALTA ALTO CHICA CHICO GRANDE MEDIANO SERIE PIEZA PIEZAS MPX PMPO TRUE HIGH SPEED FULL HDMIR WIRELESS EAR OVER PRO PLUS MAX ULTRA SUPER MANO LIBRE VIA PARLANTE AUDIFONO".split(" "));
  function anotarEtiqueta(texto) {
    for (const w of String(texto || "").split(/[^A-Za-zÁÉÍÓÚÑáéíóúñÜü0-9]+/)) {
      if (w.length < 3) continue;
      const k = canon(raiz(sinTilde(w)));
      const ya = ETQ.get(k);
      if (!ya || (ya === ya.toUpperCase() && w !== w.toUpperCase())) ETQ.set(k, w === w.toUpperCase() && w.length > 3 ? w[0] + w.slice(1).toLowerCase() : w);
    }
  }

  // "CORREA 22 CM P/SMW" es una correa (núcleo) para smartwatch (destino): buscar "smartwatch" debe dar primero el reloj.
  const CORTE = /\b(?:PARA|CON|C|P|DE HASTA|INCLUYE|Y)\b|[,;(\/]/;
  const GENERICA = new Set("KIT MINI JUEGO SET PAR PAQUETE SISTEMA ROLLO CAJA LOTE PRO NO".split(" "));
  function partes(texto) {
    const t = sinTilde(texto).replace(/\bC\//g, " CON ").replace(/\bP\//g, " PARA ").replace(/PARA(?=[A-Z]{5})/g, "PARA ").replace(/WI-FI/g, "WIFI");
    const m = t.match(CORTE), n = m && m.index > 2 ? t.slice(0, m.index) : t, d = t.indexOf("PARA ");
    return { n: palabrasProducto(n).filter(w => !VACIAS.has(w)).map(canon), d: d > 0 ? palabrasProducto(t.slice(d)).map(canon) : [] };
  }
  // El ERP pega palabras al cortar la línea ("PARALAPTOP", "USBBLUETOOTH"): se separan si las dos partes son palabras conocidas.
  let DF = new Map(), PEG = new Map();
  function separar(w) {
    if (w.length < 7 || (DF.get(w) || 0) > 2 || /\d/.test(w)) return null;
    if (PEG.has(w)) return PEG.get(w);
    let mejor = null, mx = 0;
    for (let k = 3; k <= w.length - 3; k++) { const a = DF.get(raiz(w.slice(0, k))) || 0, b = DF.get(raiz(w.slice(k))) || 0, v = Math.min(a, b); if (v >= 8 && v > mx) { mx = v; mejor = [raiz(w.slice(0, k)), raiz(w.slice(k))]; } }
    PEG.set(w, mejor); return mejor;
  }

  function indexar(D, O) {
    DF = new Map(); PEG = new Map(); NUC = []; PRI = []; DES = [];
    for (const p of D) for (const w of new Set(palabrasProducto(p[1] + " " + (p[O + 14] || "")))) DF.set(w, (DF.get(w) || 0) + 1);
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
      const nom = palabrasProducto(p[1]);
      nom.forEach(w => { poner(w, i, PESO.nom); const s = separar(w); if (s) s.forEach(x => poner(x, i, PESO.nom)); });
      const a = partes(p[1]), b = partes(String(p[O + 14] || "").split("|")[0]);
      NUC[i] = new Set([...a.n, ...b.n]); DES[i] = new Set([...a.d, ...b.d]);
      const pri = l => { const x = l.filter(w => !/^\d/.test(w)); return x.find(w => !GENERICA.has(w)) || x[0]; };
      PRI[i] = new Set([pri(a.n), pri(b.n)]);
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
      const pre = a === w ? (a.length >= 2 && !/^\d+$/.test(a) && !/^AA?A?$/.test(a)) || a.length >= 3 : a.length >= 5 || (DE_IDA.has(a) && a.length >= 3);
      if (pre) for (const t of prefijos(a)) if (t !== a) sumar(t, f * (a.length >= 4 ? 0.8 : 0.6));
      // abreviaturas del ERP: MICROF, AUDIF, RECAR son el inicio de la palabra buscada
      if (a.length >= 6 && !/\d/.test(a)) for (let k = 5; k < a.length; k++) if (IDX.has(a.slice(0, k))) sumar(a.slice(0, k), f * 0.5);
    }
    return res;
  }

  // Error de tipeo: palabra conocida (índice o sinónimos) más parecida.
  function corregir(w) {
    if (w.length < 4 || /\d/.test(w)) return null;
    const max = w.length >= 8 ? 2 : 1;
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
    // Lo que pide el cliente es casi siempre la primera palabra ("soporte para tv" = soporte). ¿El producto ES eso o solo es PARA eso?
    const clave = ws.map(w => corregidas[w] || w);
    const cabeza = new Set([canon(clave[0]), ...[...(SIN.get(clave[0]) || [])].filter(a => !IDAP.has(clave[0] + "|" + a)).map(canon)]);
    const es = i => { for (const c of cabeza) if (PRI[i].has(c)) return 2; for (const c of cabeza) if (NUC[i].has(c)) return 1; for (const c of cabeza) if (DES[i].has(c)) return -1; return 0; };
    const tipo = i => { const e = es(i); return e === 2 ? 12 : e === 1 ? 6 : e === -1 ? -8 : 0; };
    const firmes = listas.filter((_, k) => !CONTEXTO.has(ws[k]) || k === 0);
    const cq = compacto(texto);
    // Todas las palabras (menos las de contexto)
    // lo principal: que tenga TODO lo que pidió el cliente, con sus palabras, en el nombre o título, pesa más que el stock
    const total = (i, ls) => ls.reduce((a, m) => a + (m.get(i) || 0), 0) + extra(i) + tipo(i) + (compacto(LIST[i][0]) === cq ? 50 : 0) + (firmes.every(m => m.fuerte && m.fuerte.has(i) && m.get(i) >= 4) ? 10 : 0);
    let base = firmes.slice().sort((a, b) => a.size - b.size);
    const todos = [];
    for (const i of base[0].keys()) if (base.every(m => m.has(i))) todos.push({ p: LIST[i], s: total(i, listas) });
    // fuera los que solo lo mencionan de pasada (p. ej. una cámara "con bocina" al buscar parlante)
    const rel = i => listas.reduce((a, m) => a + (m.get(i) || 0), 0);
    if (todos.length > 8 && firmes.length === listas.length) { const mx = Math.max(...todos.map(x => rel(POS.get(x.p)))); for (let k = todos.length - 1; k >= 0; k--) if (rel(POS.get(todos[k].p)) < mx * 0.4) todos.splice(k, 1); }
    // Código a medio escribir ("scl-10", "boom-30"): los códigos que empiezan así van primero
    const tq = String(texto).trim();
    const esCodigo = cq.length >= 4 && /\d/.test(cq) && !/\s/.test(tq) && (/-/.test(tq) || /^[A-Za-z]{2,}\d/.test(tq));
    if (esCodigo) {
      const ya = new Set(todos.map(x => x.p[0]));
      for (let i = 0; i < LIST.length; i++) { const c = compacto(LIST[i][0]); if (c !== cq && c.startsWith(cq) && !ya.has(LIST[i][0])) todos.push({ p: LIST[i], s: 0 }); }
      for (const x of todos) if (compacto(x.p[0]).startsWith(cq)) x.s = total(POS.get(x.p), listas) + 40;
    }
    todos.sort((a, b) => b.s - a.s);
    // Coinciden todas las palabras pero ninguno ES lo que pidió ("micrófono para grabar videos" → una cámara): pasan a parecidos
    let flojos = [];
    if (!esCodigo && ws.length >= 2 && todos.length && !todos.some(x => es(POS.get(x.p)) > 0)) { let hay = false; for (const i of listas[0].keys()) if (es(i) > 0) { hay = true; break; } if (hay) flojos = todos.splice(0); }
    // Si no hay nada (o casi), mostrar los que tienen casi todas las palabras
    let parecidos = [];
    if ((todos.length < 3 || flojos.length) && ws.length >= 2) {
      const cuenta = new Map();
      listas.forEach(m => { for (const i of m.keys()) cuenta.set(i, (cuenta.get(i) || 0) + 1); });
      const ya = new Set(todos.map(x => x.p[0]));
      for (const [i, n] of cuenta) if ((n >= ws.length - 1 || (n >= ws.length / 2 && es(i) > 0)) && !ya.has(LIST[i][0])) parecidos.push({ p: LIST[i], s: total(i, listas) });
      if (flojos.length) { const v = new Set(parecidos.map(x => x.p[0])); for (const x of flojos) if (!v.has(x.p[0])) parecidos.push(x); }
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
