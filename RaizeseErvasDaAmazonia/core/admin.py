from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.utils.html import format_html
from .models import (
    CustomUser, Address, Category, Product,
    Cart, CartItem, Order, OrderItem,
    Payment, Delivery, Review
)

admin.site.site_header = 'Raízes e Ervas da Amazônia'
admin.site.site_title = 'Admin | Raízes e Ervas'
admin.site.index_title = 'Painel Administrativo'


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    list_display = ['email', 'first_name', 'last_name', 'phone_display', 'is_active', 'is_staff', 'created_at']
    list_filter = ['is_active', 'is_staff', 'is_admin_user']
    search_fields = ['email', 'first_name', 'last_name', 'username']
    ordering = ['-created_at']
    readonly_fields = ['phone_display', 'cpf_display', 'created_at', 'last_login', 'date_joined']
    fieldsets = UserAdmin.fieldsets + (
        ('Dados pessoais (criptografados)', {
            'fields': ('phone_display', 'cpf_display', 'is_admin_user', 'avatar'),
            'description': 'Telefone e CPF são armazenados criptografados no banco. Os valores em texto puro só aparecem aqui após decriptação.',
        }),
    )

    def phone_display(self, obj):
        return obj.phone or '—'
    phone_display.short_description = 'Telefone'

    def cpf_display(self, obj):
        return obj.cpf or '—'
    cpf_display.short_description = 'CPF'


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ['user', 'label', 'city', 'state', 'cep', 'is_default']
    list_filter = ['state', 'is_default']
    search_fields = ['user__email', 'cep', 'street', 'city']


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'is_active', 'order', 'product_count']
    list_editable = ['is_active', 'order']
    prepopulated_fields = {'slug': ('name',)}
    search_fields = ['name']

    def product_count(self, obj):
        return obj.products.filter(is_active=True).count()
    product_count.short_description = 'Produtos'


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    def image_preview(self, obj):
        if obj.image:
            return format_html('<img src="{}" width="60" height="60" style="object-fit:cover;border-radius:8px"/>', obj.image.url)
        return '—'
    image_preview.short_description = 'Foto'

    list_display = ['image_preview', 'name', 'category', 'price', 'promotional_price', 'stock', 'is_active', 'is_featured']
    list_editable = ['price', 'promotional_price', 'stock', 'is_active', 'is_featured']
    list_filter = ['category', 'is_active', 'is_featured', 'is_bestseller']
    search_fields = ['name', 'description']
    prepopulated_fields = {'slug': ('name',)}
    readonly_fields = ['image_preview', 'created_at', 'updated_at']
    fieldsets = (
        ('Informações Básicas', {
            'fields': ('name', 'slug', 'category', 'short_description', 'description')
        }),
        ('Preço & Estoque', {
            'fields': ('price', 'promotional_price', 'stock', 'weight')
        }),
        ('Imagens', {
            'fields': ('image_preview', 'image', 'image2', 'image3')
        }),
        ('Destaques', {
            'fields': ('is_active', 'is_featured', 'is_bestseller')
        }),
        ('Detalhes', {
            'fields': ('benefits', 'how_to_use', 'ingredients'),
            'classes': ('collapse',)
        }),
        ('Datas', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ['product_name', 'price', 'quantity']
    can_delete = False


class PaymentInline(admin.StackedInline):
    model = Payment
    extra = 0
    readonly_fields = ['created_at']


class DeliveryInline(admin.StackedInline):
    model = Delivery
    extra = 0
    readonly_fields = ['created_at']


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'status', 'delivery_type', 'store', 'total', 'created_at']
    list_filter = ['status', 'delivery_type', 'store', 'created_at']
    search_fields = ['user__email', 'user__first_name', 'id']
    readonly_fields = ['subtotal', 'total', 'created_at', 'updated_at']
    inlines = [OrderItemInline, PaymentInline, DeliveryInline]
    ordering = ['-created_at']
    list_per_page = 30


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['id', 'order', 'method', 'status', 'amount', 'paid_at', 'created_at']
    list_filter = ['method', 'status']
    search_fields = ['order__id', 'transaction_id']
    readonly_fields = ['created_at']


@admin.register(Delivery)
class DeliveryAdmin(admin.ModelAdmin):
    list_display = ['id', 'order', 'status', 'carrier', 'tracking_code', 'estimated_delivery']
    list_filter = ['status']
    search_fields = ['tracking_code', 'order__id']
    list_editable = ['status', 'tracking_code']


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ['product', 'user', 'rating', 'created_at']
    list_filter = ['rating']
    search_fields = ['product__name', 'user__email']


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'session_key', 'item_count', 'total', 'updated_at']
    search_fields = ['user__email', 'session_key']
    readonly_fields = ['created_at', 'updated_at']
