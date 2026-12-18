#!/usr/bin/env python3
"""gc7: agrega apiGarC07 al mapa de PortalApi.gs (llamadas del espejo GitHub). Idempotente. Uso: python3 aplicar_gc7_portalapi.py PortalApi.gs"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'apiGarC07' in s: print('ya aplicado', p); sys.exit(0)
a = "  apiTransfE04: (a) => apiTransfE04(...a),\n"
assert s.count(a) == 1, 'ancla'
s = s.replace(a, a + "  apiGarC07: (a) => apiGarC07(...a),\n")
open(p, 'w', encoding='utf-8').write(s); print('ok', p)
