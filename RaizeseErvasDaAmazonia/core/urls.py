from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from django.views.generic import TemplateView
from . import views

router = DefaultRouter()
router.register('categories', views.CategoryViewSet, basename='category')
router.register('products', views.ProductViewSet, basename='product')
router.register('addresses', views.AddressViewSet, basename='address')
router.register('orders', views.OrderViewSet, basename='order')
router.register('admin/orders', views.AdminOrderViewSet, basename='admin-order')
router.register('admin/deliveries', views.AdminDeliveryViewSet, basename='admin-delivery')
router.register('admin/users', views.AdminUserViewSet, basename='admin-user')

urlpatterns = [
    # Frontend
    path('', TemplateView.as_view(template_name='index.html'), name='home'),

    # Auth
    path('api/auth/login/', views.CustomTokenView.as_view(), name='token_obtain'),
    path('api/auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/register/', views.RegisterView.as_view(), name='register'),
    path('api/auth/profile/', views.ProfileView.as_view(), name='profile'),
    path('api/auth/forgot-password/', views.forgot_password, name='forgot-password'),
    path('api/auth/reset-password/', views.reset_password, name='reset-password'),
    path('api/auth/change-password/', views.change_password, name='change-password'),

    # Cart
    path('api/cart/', views.cart_detail, name='cart-detail'),
    path('api/cart/add/', views.cart_add, name='cart-add'),
    path('api/cart/update/<int:item_id>/', views.cart_update, name='cart-update'),
    path('api/cart/remove/<int:item_id>/', views.cart_remove, name='cart-remove'),
    path('api/cart/clear/', views.cart_clear, name='cart-clear'),

    # Checkout
    path('api/checkout/', views.checkout, name='checkout'),

    # Admin
    path('api/admin/dashboard/', views.admin_dashboard, name='admin-dashboard'),
    path('api/admin/finances/', views.admin_finances, name='admin-finances'),

    # Router
    path('api/', include(router.urls)),
]
