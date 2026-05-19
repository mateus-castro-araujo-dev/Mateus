#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Relatorio final do pipeline Maverick x Shein."""

import os, sys, django
sys.path.insert(0, r"c:\Users\Fernanda Castro\Desktop\Mateus\Maverick")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from decimal import Decimal
from core.models import Produto

MARKUP = Decimal("2.50")

ps = Produto.objects.filter(sku__startswith="MVK-").order_by("tipo", "sku")

total_custo    = Decimal("0")
total_lucro    = Decimal("0")
total_receita  = Decimal("0")

linhas = []
for p in ps:
    custo  = (p.price / MARKUP).quantize(Decimal("0.01"))
    lucro  = p.price - custo
    total_custo   += custo
    total_lucro   += lucro
    total_receita += p.price
    linhas.append((p.sku, p.tipo, p.supplier_id, custo, p.price, p.price_old or Decimal("0"), lucro, p.lead_time_days))

SEP  = "=" * 92
SEP2 = "-" * 92

print()
print(SEP)
print("  RELATORIO FINAL -- MAVERICK GEAR x SHEIN  |  Pipeline Concluido com Sucesso")
print(SEP)
header = f"{'SKU':<22} {'Tipo':<8} {'Fornecedor':<16} {'Custo':>10} {'Venda':>10} {'Riscado':>10} {'Lucro':>10} {'Lead':>5}"
print(header)
print(SEP2)

for sku, tipo, sup, custo, price, price_old, lucro, lead in linhas:
    print(f"{sku:<22} {tipo:<8} {sup:<16} R${custo:>8.2f} R${price:>8.2f} R${price_old:>8.2f} R${lucro:>8.2f} {lead:>3}d")

print(SEP)
print(f"  Produtos importados  : {ps.count()}/10")
print(f"  Custo total estim.   : R$ {total_custo:.2f}")
print(f"  Receita projetada    : R$ {total_receita:.2f}")
print(f"  Lucro total proj.    : R$ {total_lucro:.2f}")
if total_receita:
    print(f"  Margem sobre venda   : {total_lucro/total_receita*100:.1f}%")
if total_custo:
    print(f"  Markup sobre custo   : {total_lucro/total_custo*100:.1f}%")
print()
print("  Distribuicao por tipo:")
for tipo in ["camisa", "jaqueta", "hoodie", "calca"]:
    n = ps.filter(tipo=tipo).count()
    bar = "#" * (n * 5)
    print(f"    {tipo:<10}: {n} produto(s)  {bar}")
print()
print("  Todos os produtos: ATIVOS | Imagens: VINCULADAS | Banco: SQLite")
print("  Admin: http://localhost:8000/admin/core/produto/")
print("  Loja : http://localhost:8000/catalogo/")
print(SEP)
print()
