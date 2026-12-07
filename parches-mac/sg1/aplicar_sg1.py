# sg1 (Diego 7-dic-2026): en la app de tiendas/gerentes (Inicio tipo TikTok, tk1) el botón Consultar stock quedó escondido
# dentro de "Ver ventas". Ahora va también en la primera pantalla, junto a "Ver ventas", como enlace directo.
# Uso: python3 aplicar_sg1.py <tienda.html o Index.html> [...]   (idempotente)
import sys
A = "bt('Ver ventas', 'data-tkv')"
B = "bt('Ver ventas', 'data-tkv') + stkB()"
FN_OLD = "  const bt = (txt, attr, sec) =>"
FN_NEW = "  const stkB = () => S.data && S.data.stock ? '<a class=\"tk-b tk-stk\" href=\"' + esc(S.data.stock) + '\" target=\"_blank\" rel=\"noopener\">🔍 Consultar stock</a>' : '';   /* sg1 */\n" + FN_OLD
CSS_OLD = ".tk-b.sec{background:rgba(255,255,255,.16);color:#fff}"
CSS_NEW = CSS_OLD + "\na.tk-b.tk-stk{display:inline-flex;align-items:center;justify-content:center;text-decoration:none;background:#0078be;color:#fff}/* sg1 */"
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8').read()
    if '/* sg1 */' in s: print('ya estaba:', f); continue
    assert s.count(A) == 2 and s.count(FN_OLD) == 1 and s.count(CSS_OLD) == 1, f + ': no encontré el Inicio tk1'
    s = s.replace(A, B).replace(FN_OLD, FN_NEW).replace(CSS_OLD, CSS_NEW)
    open(f, 'w', encoding='utf-8').write(s); print('sg1 aplicado:', f)
