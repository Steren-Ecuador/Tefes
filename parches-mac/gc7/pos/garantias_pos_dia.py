#!/usr/bin/env python3
"""gc7-pos (Diego 9-dic-2026): % de garantías por tienda SOLO con datos del POS (sin Tableau).
Entrada: MB51 diarias del POS (OneDrive Reporte Ventas/Movimientos MB51/<Tienda>_<AAAA-MM-DD>.xlsx)
y la lista de precios del POS (OneDrive Inventarios/precios/ListaPrecioExistencia.csv, columna 'precio público', con IVA).
Por tienda y día:
  garantías = EXTGAR vendidas (601) menos devueltas (651)
  piezas    = unidades vendidas (601 − 651) de productos con precio público >= USD 49,99 (regla aprobada por Diego 26-nov),
              (mínimo por defecto 39,99; --min para cambiarlo), sin EXTGAR, HOLOGRAMA-GAR ni GASTOS ENVIO.
Uso: python3 garantias_pos_dia.py [--min 39.99] ListaPrecioExistencia.csv archivo1.xlsx [archivo2.xlsx ...]
Salida (stdout, CSV): fecha,tienda,piezas,garantias"""
import sys, csv, re, os, collections, openpyxl
MIN = 39.99
if len(sys.argv) > 2 and sys.argv[1] == '--min': MIN = float(sys.argv[2]); del sys.argv[1:3]
TIENDAS = {'Mall Sol': 'Mall Sol', 'Urdesa': 'Urdesa', 'Samborondon': 'Samborondón', 'Condado': 'Condado', 'Jardin': 'Mall El Jardín',
           'Scala': 'Scala', 'Megakywi': 'Megakywi', 'Portal': 'Portal', 'Megamaxi': 'Megamaxi', 'Tumbaco': 'Tumbaco'}
precios = {}
for r in csv.DictReader(open(sys.argv[1], encoding='utf-8-sig')):
    try: precios[r['Material'].strip()] = float(r['precio público'] or 0)
    except ValueError: pass
out = collections.OrderedDict()
for f in sys.argv[2:]:
    m = re.match(r'(.+)_(\d{4}-\d{2}-\d{2})\.xlsx$', os.path.basename(f))
    if not m or m.group(1) not in TIENDAS: continue
    k = (m.group(2), TIENDAS[m.group(1)]); pz = gar = 0.0
    it = openpyxl.load_workbook(f, read_only=True).active.iter_rows(values_only=True); h = next(it)
    for row in it:
        d = dict(zip(h, row)); c = str(d.get('Clase mov.') or '').strip()
        if c not in ('601', '651'): continue
        q = float(str(d.get('Cantidad') or 0).replace(',', '')) * (1 if c == '601' else -1)
        mat = str(d.get('Material') or '').strip()
        if mat == 'EXTGAR': gar += q
        elif mat in ('HOLOGRAMA-GAR', 'GASTOS ENVIO'): continue
        elif precios.get(mat, 0) >= MIN: pz += q
    out[k] = (pz, gar)
w = csv.writer(sys.stdout); w.writerow(['fecha', 'tienda', 'piezas', 'garantias'])
for (fe, t), (pz, gar) in sorted(out.items()): w.writerow([fe, t, int(pz), int(gar)])
