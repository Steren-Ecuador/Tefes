#!/usr/bin/env python3
"""pch1: Fotos de perchas (Diego 30-nov-2026). Idempotente.
Uso: python3 aplicar_pch1.py tienda|panel|admin|portalapi ARCHIVO
  tienda   → Index.html (Apps Script) o tienda.html (GitHub / prueba)
  panel    → Panel.html (Apps Script) o panel.html (GitHub / prueba)
  admin    → index.html del admin de Diego
  portalapi→ PortalApi.gs
"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
modo, ruta = sys.argv[1], sys.argv[2]
s = open(ruta, encoding='utf-8').read()
if 'pch1' in s and modo != 'portalapi' or modo == 'portalapi' and 'apiPerchasTienda' in s:
    print('YA TIENE pch1:', ruta); sys.exit(0)

def cambia(viejo, nuevo, n=1):
    global s
    c = s.count(viejo)
    if c != n: sys.exit('NO ENCONTRÉ (%d veces) en %s: %r' % (c, ruta, viejo[:90]))
    s = s.replace(viejo, nuevo)

lee = lambda f: open(os.path.join(AQUI, f), encoding='utf-8').read()

if modo == 'tienda':
    cambia('<button data-v="esp">Lista de espera</button>', '<button data-v="esp">Lista de espera</button>\n    <button data-v="per">Fotos de perchas</button>')
    cambia('nav button[data-v=gui],nav button[data-v=esp],nav #bPol{display:none}', 'nav button[data-v=gui],nav button[data-v=esp],nav button[data-v=per],nav #bPol{display:none}')
    cambia("else if(S.vista === 'esp') renderEsp();\n  else renderSup();", "else if(S.vista === 'esp') renderEsp();\n  else if(S.vista === 'per') renderPer();   // pch1\n  else renderSup();")
    cambia("esp: 'Lista de espera', sup:", "esp: 'Lista de espera', per: 'Fotos de perchas', sup:")
    cambia('"vistas": ["pend", "sup", "inv", "esp"]', '"vistas": ["pend", "sup", "inv", "esp", "per"]')
    cambia('{"t": "Lista de espera", "v": "esp"', '{"t": "Fotos de perchas", "v": "per", "sub": "Mi trabajo · una foto por góndola o percha, con fecha y hora", "kw": "perchas percha gondola gondolas exhibicion fotos foto isaac merchandising vitrina"}, {"t": "Lista de espera", "v": "esp"')
    cambia('actToca(linea) + vfToca(linea)', 'actToca(linea) + perToca(linea) + vfToca(linea)')
    if '/* 8. Logros de la semana */' in s:
        cambia('    /* 8. Logros de la semana */', '    if (window.pchSlide) out.push(pchSlide(sl, bt));   // pch1\n    /* 8. Logros de la semana */')
    import re as _re   # pch2: el bloque va justo después de 'const S = {...}' (antes del primer render con datos guardados)
    _m = _re.search(r"\nconst S = \{data:null[^\n]*\n", s)
    if not _m: sys.exit('NO ENCONTRÉ const S en ' + ruta)
    s = s[:_m.end()] + '/* pch2: va aquí para que exista antes del primer render */\n' + lee('tienda.js') + s[_m.end():]
    cambia('</head>', '<style>' + lee('tienda.css') + '</style>\n</head>')
elif modo in ('panel', 'admin'):
    vista = '<div class="view" data-view="perfotos" hidden>\n    <div id="pchBody"><div class="skeleton">Cargando fotos de perchas…</div></div>\n  </div>\n\n  '
    cambia("if (v === 'calendario' && window.calAbrir) calAbrir();", "if (v === 'calendario' && window.calAbrir) calAbrir();\n  if (v === 'perfotos' && window.pchPanel) pchPanel();   // pch1")
    if modo == 'panel':
        cambia('<button data-v="contactos">Contactos</button>', '<button data-v="perfotos" title="Fotos de góndolas y perchas que sube cada tienda">Fotos de perchas</button>\n    <button data-v="contactos">Contactos</button>')
        cambia("'contactos','formaspago'];", "'contactos','formaspago','perfotos'];\nwindow.pchFuente = () => api('apiPerchasPanel');   // pch1")
        cambia('["inventario", "stock", "Consultar stock"]]', '["inventario", "stock", "Consultar stock"], ["perfotos", "", "Fotos de perchas"]]')
        cambia('"nombre": "Mercadería", "vistas": ["inventario"]}', '"nombre": "Mercadería", "vistas": ["inventario", "perfotos"]}')
        cambia('  <div class="view" data-view="politicas" hidden>', '  ' + vista + '<div class="view" data-view="politicas" hidden>')
        fuente = ''
    else:
        cambia('<button data-v="perchas" hidden', '<button data-v="perfotos" title="Fotos de góndolas y perchas que sube cada tienda">Fotos de perchas</button>\n    <button data-v="perchas" hidden')
        cambia("'formaspago','vercomo','carterab2b'];", "'formaspago','vercomo','carterab2b','perfotos'];")
        cambia('["transferencias", "", "Transferencias"]]', '["transferencias", "", "Transferencias"], ["perfotos", "", "Fotos de perchas"]]')
        cambia('"nombre": "Mercadería", "vistas": ["inventario", "transferencias"]}', '"nombre": "Mercadería", "vistas": ["inventario", "transferencias", "perfotos"]}')
        cambia('<div class="view" data-view="politicas" hidden>', vista + '<div class="view" data-view="politicas" hidden>')
        fuente = '''<script>/* pch1: en el admin las fotos se leen directo de la hoja 'Perchas fotos' de la Base */
window.pchFuente = async () => {
  const q = v => String(v == null ? '' : v).replace(/^'/, '').trim();
  const [F, T, C] = await Promise.all([getRange1("'Perchas fotos'!A2:J", true).catch(() => []), getRange('Tiendas!A2:B', true).catch(() => []), getRange('Config!A2:B', true).catch(() => [])]);
  const fotos = (F || []).filter(r => r[0] && q(r[9]) !== 'Borrada').map(r => ({id: q(r[0]), fecha: q(r[1]), hora: q(r[2]), tienda: q(r[3]), percha: q(r[4]), quien: q(r[5]), archivo: q(r[6]), url: q(r[7]), carpeta: q(r[8])}))
    .sort((a, b) => (b.fecha + b.hora + b.id).localeCompare(a.fecha + a.hora + a.id));
  const tiendas = (T || []).filter(r => r[0] && /^s/i.test(q(r[1]))).map(r => q(r[0]));
  const c = (C || []).find(r => q(r[0]) === 'CARPETA_PERCHAS_ID');
  return {fotos, tiendas, raiz: c && q(c[1]) ? 'https://drive.google.com/drive/folders/' + q(c[1]) : ''};
};
</script>
'''
    i = s.rindex('</body>')
    s = s[:i] + fuente + lee('panel.js') + s[i:]
elif modo == 'portalapi':
    cambia("  apiFPGFotoPanel: (a) => apiFPGFotoPanel(...a),   // fpg22\n", "  apiFPGFotoPanel: (a) => apiFPGFotoPanel(...a),   // fpg22\n  apiPerchasTienda: (a) => apiPerchasTienda(...a),   // pch1 (PerchasFotos.gs)\n  apiPerchaSubir: (a) => apiPerchaSubir(...a),   // pch1\n  apiPerchaBorrar: (a) => apiPerchaBorrar(...a),   // pch1\n  apiPerchasPanel: (a) => apiPerchasPanel(...a),   // pch1\n")
else:
    sys.exit('modo desconocido')
open(ruta, 'w', encoding='utf-8').write(s)
print('pch1 aplicado:', modo, ruta)
