"""
urls.py — MAVERICK GEAR
Coloque este arquivo em: sua_app/urls.py
E inclua no urls.py principal do projeto:
    path('', include('sua_app.urls')),
"""

from django.urls import path
from . import views

urlpatterns = [
    # ── RAIZ ──────────────────────────────────────────────────────────────────
    path('', views.home_redirect, name='home_redirect'),

    # ── AUTH ──────────────────────────────────────────────────────────────────
    path('login/',    views.login_view,   name='login'),
    path('cadastro/', views.cadastro_view, name='cadastro'),
    path('logout/',   views.logout_view,   name='logout'),

    # ── HOME ──────────────────────────────────────────────────────────────────
    path('<str:username>/', views.home, name='home'),

    # ── PRODUTO DETALHE ───────────────────────────────────────────────────────
    path('<str:username>/catalogo/', views.catalogo_view, name='catalogo'),
    path('<str:username>/produto/<int:produto_id>/', views.produto_detalhe, name='produto_detalhe'),

    # ── CART API (sessão) ─────────────────────────────────────────────────────
    path('<str:username>/api/cart/',        views.cart_get,    name='cart_get'),
    path('<str:username>/api/cart/add/',    views.cart_add,    name='cart_add'),
    path('<str:username>/api/cart/remove/', views.cart_remove, name='cart_remove'),

    # ── CHECKOUT ──────────────────────────────────────────────────────────────
    path('<str:username>/checkout/', views.CheckoutView.as_view(), name='checkout'),

    # ── SUCCESS ───────────────────────────────────────────────────────────────
    path('<str:username>/pedido/<str:order_code>/sucesso/', views.checkout_success_view, name='checkout_success'),

    # ── AJAX UTILITÁRIOS ──────────────────────────────────────────────────────
    path('api/validate-cpf/',           views.validate_cpf_view,    name='validate_cpf'),
    path('api/cep/<str:cep>/',          views.cep_lookup_view,      name='cep_lookup'),
    path('api/coupon/validate/',        views.coupon_validate_view, name='coupon_validate'),
    path('api/order/<str:order_code>/status/', views.order_status_view, name='order_status'),

    # ── WEBHOOK ───────────────────────────────────────────────────────────────
    path('api/webhook/pix/', views.pix_webhook_view, name='pix_webhook'),
    
    #  APIs de validação (sem login obrigatório — dados não são sensíveis)
    path('api/check-email/', views.check_email_view, name='check_email'),
    path('api/check-user/',  views.check_user_view,  name='check_user'),

    # Alterar senha
    path('<str:username>/alterar-senha/', views.alterar_senha_view, name='alterar_senha'),

    # Meus pedidos
    path('<str:username>/meus-pedidos/', views.meus_pedidos_view, name='meus_pedidos'),

    # Recuperação de senha
    path('esqueci-minha-senha/',         views.esqueci_senha_view,   name='esqueci_senha'),
    path('redefinir-senha/<str:token>/', views.redefinir_senha_view, name='redefinir_senha'),
]