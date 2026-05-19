from django.urls import path
from . import views

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),

    path('insumos/', views.insumos_view, name='insumos'),
    path('insumos/cadastrar/', views.cadastrar_insumo, name='cadastrar_insumo'),
    path('insumos/<int:pk>/aumentar/', views.aumentar_estoque, name='aumentar_estoque'),
    path('insumos/<int:pk>/excluir/', views.excluir_insumo, name='excluir_insumo'),
    path('insumos/excluir-todos/', views.excluir_todos_insumos, name='excluir_todos_insumos'),

    path('vendas/', views.vendas_view, name='vendas'),
    path('vendas/cadastrar/', views.cadastrar_venda, name='cadastrar_venda'),
    path('vendas/<int:pk>/excluir/', views.excluir_venda, name='excluir_venda'),
    path('vendas/excluir-todas/', views.excluir_todas_vendas, name='excluir_todas_vendas'),

    path('gastos/', views.gastos_view, name='gastos'),
    path('gastos/cadastrar/', views.cadastrar_gasto, name='cadastrar_gasto'),
    path('gastos/<int:pk>/excluir/', views.excluir_gasto, name='excluir_gasto'),
    path('gastos/excluir-todos/', views.excluir_todos_gastos, name='excluir_todos_gastos'),

    path('relatorios/', views.relatorios_view, name='relatorios'),
    path('relatorios/gerar/', views.gerar_relatorio, name='gerar_relatorio'),
    path('relatorios/excluir-insumos-periodo/', views.excluir_insumos_periodo),
    path('relatorios/excluir-vendas-periodo/', views.excluir_vendas_periodo),
    path('relatorios/excluir-gastos-periodo/', views.excluir_gastos_periodo),
    path('relatorios/exportar-csv/', views.exportar_csv, name='exportar_csv'),
]