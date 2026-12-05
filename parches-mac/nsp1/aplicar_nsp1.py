#!/usr/bin/env python3
"""nsp1 (5-dic-2026): boton '+ Nueva supervision' arriba en Todos los pendientes.
Uso: python3 aplicar_nsp1.py Panel.html   (sirve para panel.html de GitHub y Panel.html de Apps Script)"""
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
if 'nuevaSup3' in s:
    print('ya tenia nsp1'); sys.exit(0)
a = '<span class="small faint" id="pcount"></span></div>'
b = '<span style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end"><span class="small faint" id="pcount"></span><span id="nsPend"></span></span></div><!-- nsp1 -->'
c = "  if ($('#nuevaSup')) $('#nuevaSup').onclick = nuevaSupervision;\n"
d = c + "  { const np = $('#nsPend'); if (np) { np.innerHTML = st.yo && st.yo.permiso === 'Seguimiento' ? '<button class=\"btn primary\" id=\"nuevaSup3\">+ Nueva supervisión</button>' : ''; if ($('#nuevaSup3')) $('#nuevaSup3').onclick = nuevaSupervision; } }   // nsp1\n"
assert s.count(a) == 1, 'no encontre pcount'
assert s.count(c) == 1, 'no encontre nuevaSup onclick'
s = s.replace(a, b).replace(c, d)
open(p, 'w', encoding='utf-8').write(s)
print('nsp1 aplicado en', p)
