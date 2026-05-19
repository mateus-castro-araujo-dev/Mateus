from django.contrib import admin
from django.urls import path
from django.utils.html import format_html
from django.utils.timezone import localtime
from .models import Customer, Address, Produto, Order, OrderItem, Coupon
from .views import _send_shipped_email
from .widgets import ColorImagesField
from .admin_views import upload_color_image
from django import forms


# ─────────────────────────────────────────
#  INLINE: Itens do Pedido
# ─────────────────────────────────────────
class ItemDoPedidoInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    verbose_name = "Item"
    verbose_name_plural = "Itens do Pedido"
    fields = ('product_name', 'product_sku', 'unit_price', 'quantity', 'size', 'color')
    readonly_fields = ('product_name', 'product_sku', 'unit_price', 'quantity', 'size', 'color')

    # Cabeçalhos em português
    def get_fields(self, request, obj=None):
        return self.fields

    class Media:
        css = {'all': []}  # sem JS extra


# ─────────────────────────────────────────
#  PEDIDO
# ─────────────────────────────────────────
STATUS_LABELS = {
    'pending':    ('🟡', 'Aguardando Pagamento'),
    'paid':       ('🔵', 'Pago'),
    'processing': ('🟣', 'Em Processamento'),
    'shipped':    ('🩵', 'Enviado'),
    'delivered':  ('🟢', 'Entregue'),
    'cancelled':  ('🔴', 'Cancelado'),
    'refunded':   ('⚪', 'Reembolsado'),
}

METODO_LABELS = {
    'pix':    'PIX',
    'credit': 'Cartão de Crédito',
    'boleto': 'Boleto',
}

FRETE_LABELS = {
    'pac':    'PAC',
    'sedex':  'SEDEX',
    'gratis': 'Grátis',
}


@admin.register(Order)
class PedidoAdmin(admin.ModelAdmin):
    # ── Listagem ──────────────────────────────
    list_display = (
        'codigo_pedido',
        'cliente_link',
        'status_badge',
        'valor_total',
        'metodo_pagamento',
        'frete',
        'rastreio_rapido',
        'data_criacao',
    )
    list_filter  = ('status', 'payment_method', 'shipping_method', 'created_at')
    search_fields = (
        'order_code',
        'customer__email',
        'customer__cpf',
        'customer__first_name',
        'customer__last_name',
        'gateway_order_id',
        'tracking_code',
    )
    ordering = ['-created_at']
    date_hierarchy = 'created_at'
    list_per_page = 30

    # ── Formulário ────────────────────────────
    readonly_fields = ('id', 'order_code', 'created_at', 'updated_at', 'paid_at')
    inlines = [ItemDoPedidoInline]
    save_on_top = True  # botões de salvar também no topo

    fieldsets = (
        ('📋  Identificação', {
            'fields': ('id', 'order_code', 'status'),
            'description': 'Código único do pedido e situação atual.',
        }),
        ('👤  Cliente & Endereço', {
            'fields': ('customer', 'address', 'coupon'),
        }),
        ('💳  Pagamento', {
            'fields': (
                'payment_method', 'installments',
                'gateway_order_id', 'pix_key', 'pix_expires_at',
            ),
        }),
        ('🚚  Frete', {
            'fields': ('shipping_method', 'shipping_cost'),
        }),
        ('💰  Valores', {
            'fields': ('subtotal', 'coupon_discount', 'pix_discount', 'total'),
        }),
        ('📦  Dropshipping / Rastreio', {
            'fields': ('supplier_order_id', 'tracking_code'),
            'description': 'Após envio, cole aqui o código de rastreio para disparar o e-mail ao cliente.',
        }),
        ('📅  Datas', {
            'fields': ('created_at', 'paid_at', 'updated_at'),
            'classes': ('collapse',),   # recolhido por padrão
        }),
    )

    # ── Ações ─────────────────────────────────
    actions = ['marcar_como_enviado']

    @admin.action(description='✈️  Marcar como Enviado e notificar cliente')
    def marcar_como_enviado(self, request, queryset):
        enviados = 0
        for order in queryset:
            if order.status != 'shipped':
                order.status = 'shipped'
                order.save(update_fields=['status'])
                _send_shipped_email(order)
                enviados += 1
        self.message_user(request, f'{enviados} pedido(s) marcado(s) como enviado. E-mail disparado ao cliente.')

    # ── Colunas customizadas ──────────────────
    @admin.display(description='Pedido', ordering='order_code')
    def codigo_pedido(self, obj):
        return format_html('<span style="font-weight:700;letter-spacing:1px;">{}</span>', obj.order_code)

    @admin.display(description='Cliente')
    def cliente_link(self, obj):
        if obj.customer:
            url = f'/admin/loja/customer/{obj.customer.pk}/change/'
            return format_html('<a href="{}" style="color:#ebebeb;">{}</a>', url, obj.customer.full_name)
        return '—'

    @admin.display(description='Status', ordering='status')
    def status_badge(self, obj):
        icon, label = STATUS_LABELS.get(obj.status, ('⚫', obj.status))
        css = f'status-{obj.status}'
        return format_html(
            '<span class="status-badge {}">{} {}</span>',
            css, icon, label,
        )

    @admin.display(description='Total', ordering='total')
    def valor_total(self, obj):
        return format_html(
            '<span style="font-weight:700;">R$ {}</span>',
            f'{obj.total:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.'),
        )

    @admin.display(description='Pagamento')
    def metodo_pagamento(self, obj):
        return METODO_LABELS.get(obj.payment_method, obj.payment_method)

    @admin.display(description='Frete')
    def frete(self, obj):
        return FRETE_LABELS.get(obj.shipping_method, obj.shipping_method)

    @admin.display(description='Rastreio')
    def rastreio_rapido(self, obj):
        if obj.tracking_code:
            return format_html(
                '<span style="font-family:monospace;font-size:13px;color:#00bcd4;">{}</span>',
                obj.tracking_code,
            )
        return format_html('<span style="color:#444;">—</span>')

    @admin.display(description='Data', ordering='created_at')
    def data_criacao(self, obj):
        dt = localtime(obj.created_at)
        return format_html(
            '<span style="font-size:13px;">{}</span>',
            dt.strftime('%d/%m/%Y %H:%M'),
        )


# ─────────────────────────────────────────
#  CLIENTE
# ─────────────────────────────────────────
@admin.register(Customer)
class ClienteAdmin(admin.ModelAdmin):
    list_display  = ('nome_completo', 'email', 'telefone', 'cpf', 'total_pedidos', 'data_cadastro')
    search_fields = ('first_name', 'last_name', 'email', 'cpf', 'phone')
    ordering      = ['-created_at']
    list_per_page = 40
    readonly_fields = ('created_at',)

    fieldsets = (
        ('👤  Dados Pessoais', {
            'fields': ('first_name', 'last_name', 'cpf', 'phone'),
        }),
        ('📧  Acesso', {
            'fields': ('email',),
        }),
        ('📅  Cadastro', {
            'fields': ('created_at',),
            'classes': ('collapse',),
        }),
    )

    @admin.display(description='Nome', ordering='first_name')
    def nome_completo(self, obj):
        return format_html('<strong>{}</strong>', obj.full_name)

    @admin.display(description='Telefone')
    def telefone(self, obj):
        return obj.phone or '—'

    @admin.display(description='Pedidos')
    def total_pedidos(self, obj):
        n = obj.order_set.count()
        cor = '#00c853' if n > 0 else '#444'
        return format_html('<span style="color:{};font-weight:700;">{}</span>', cor, n)

    @admin.display(description='Cadastro', ordering='created_at')
    def data_cadastro(self, obj):
        return localtime(obj.created_at).strftime('%d/%m/%Y')


# ─────────────────────────────────────────
#  FORMULÁRIO DO PRODUTO (com widget de cores)
# ─────────────────────────────────────────
class ProdutoForm(forms.ModelForm):
    color_images = ColorImagesField(
        label='Imagens por cor',
        help_text='Preencha as cores acima, clique em "Sincronizar cores" e faça upload de cada imagem.',
    )

    class Meta:
        model  = Produto
        fields = '__all__'


# ─────────────────────────────────────────
#  PRODUTO
# ─────────────────────────────────────────
@admin.register(Produto)
class ProdutoAdmin(admin.ModelAdmin):
    form           = ProdutoForm          # ← usa nosso widget de cores
    list_display   = ('foto_miniatura', 'nome_produto', 'sku', 'preco_display', 'categoria', 'ativo', 'badge')
    list_filter    = ('ativo', 'category')
    search_fields  = ('name', 'sku', 'supplier_id')
    list_editable  = ('ativo',)
    ordering       = ['-created_at']
    list_per_page  = 40
    save_on_top    = True

    # ── Endpoint de upload de imagem de cor ───────────────────────
    def get_urls(self):
        urls = super().get_urls()
        extra = [
            path(
                'upload-color-image/',
                self.admin_site.admin_view(upload_color_image),
                name='produto_upload_color_image',
            ),
        ]
        return extra + urls

    fieldsets = (
        ('📋  Identificação', {
            'fields': ('name', 'sku', 'category', 'tipo', 'supplier_id', 'ativo', 'badge'),
            'description': 'O SKU deve ser único. Badge aparece como etiqueta no site (ex: NOVO, OFERTA).',
        }),
        ('💰  Preço', {
            'fields': ('price', 'price_old'),
            'description': 'Preencha "Preço antigo" para mostrar o desconto riscado no site.',
        }),
        ('🖼️  Imagens', {
            'fields': ('image', 'image2', 'image3', 'image4', 'image5', 'color_images'),
            'description': (
                'Imagem principal obrigatória. '
                'Em "Imagens por cor", use JSON: {"Preto": "/media/preto.jpg", "Vermelho": "/media/verm.jpg"}'
            ),
        }),
        ('📝  Descrições', {
            'fields': ('description', 'description_full'),
            'description': '"Descrição" = resumo curto (listagem). "Descrição completa" = página do produto.',
        }),
        ('📐  Variantes', {
            'fields': ('sizes_available', 'colors_available'),
            'description': 'Separe com vírgula. Ex: P, M, G, GG   |   Preto, Branco, Vermelho',
        }),
        ('⚙️  Detalhes Técnicos', {
            'fields': ('material', 'weight_g', 'lead_time_days'),
            'description': 'Prazo de produção (lead_time_days) é somado ao frete estimado.',
            'classes': ('collapse',),
        }),
    )

    # ── Colunas ───────────────────────────────
    @admin.display(description='Foto')
    def foto_miniatura(self, obj):
        if obj.image:
            return format_html(
                '<img src="{}" style="width:52px;height:52px;object-fit:cover;border:1px solid #1c1c1c;">',
                obj.image.url,
            )
        return format_html('<span style="color:#444;font-size:18px;">✕</span>')

    @admin.display(description='Produto', ordering='name')
    def nome_produto(self, obj):
        return format_html('<strong style="font-size:15px;">{}</strong>', obj.name)

    @admin.display(description='Preço', ordering='price')
    def preco_display(self, obj):
        preco = f'R$ {obj.price:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
        if obj.price_old and obj.price_old > obj.price:
            antigo = f'R$ {obj.price_old:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
            return format_html(
                '<span style="color:#ebebeb;font-weight:700;">{}</span> '
                '<span style="color:#555;text-decoration:line-through;font-size:12px;">{}</span>',
                preco, antigo,
            )
        return format_html('<span style="font-weight:700;">{}</span>', preco)

    @admin.display(description='Categoria')
    def categoria(self, obj):
        return obj.category or '—'




# ─────────────────────────────────────────
#  CUPOM
# ─────────────────────────────────────────
@admin.register(Coupon)
class CupomAdmin(admin.ModelAdmin):
    list_display  = ('codigo', 'desconto', 'active', 'usos', 'limite', 'validade')
    list_editable = ('active',)
    ordering      = ['-expiry_date']
    list_per_page = 40

    fieldsets = (
        ('🎟️  Cupom', {
            'fields': ('code', 'discount_pct', 'active'),
        }),
        ('🔒  Limites', {
            'fields': ('max_uses', 'expiry_date'),
            'description': 'Deixe "Máx. usos" em branco para usos ilimitados.',
        }),
    )

    @admin.display(description='Código', ordering='code')
    def codigo(self, obj):
        return format_html(
            '<span style="font-family:monospace;font-size:15px;font-weight:700;letter-spacing:2px;">{}</span>',
            obj.code,
        )

    @admin.display(description='Desconto', ordering='discount_pct')
    def desconto(self, obj):
        return format_html(
            '<span style="color:#00c853;font-weight:700;font-size:16px;">{}%</span>',
            obj.discount_pct,
        )

    @admin.display(description='Usos', ordering='times_used')
    def usos(self, obj):
        return obj.times_used

    @admin.display(description='Limite')
    def limite(self, obj):
        return obj.max_uses or '∞'

    @admin.display(description='Validade', ordering='expiry_date')
    def validade(self, obj):
        if not obj.expiry_date:
            return '—'
        from datetime import date
        cor = '#c80018' if obj.expiry_date < date.today() else '#ebebeb'
        return format_html(
            '<span style="color:{};">{}</span>',
            cor,
            obj.expiry_date.strftime('%d/%m/%Y'),
        )


# ─────────────────────────────────────────
#  ENDEREÇO
# ─────────────────────────────────────────
@admin.register(Address)
class EnderecoAdmin(admin.ModelAdmin):
    list_display  = ('cliente', 'logradouro', 'numero', 'cidade', 'estado', 'cep')
    search_fields = ('customer__first_name', 'customer__last_name', 'customer__email', 'city', 'cep')
    ordering      = ['customer__first_name']
    list_per_page = 40

    fieldsets = (
        ('👤  Cliente', {
            'fields': ('customer',),
        }),
        ('📍  Endereço', {
            'fields': ('street', 'number', 'complement', 'district', 'city', 'state', 'cep'),
        }),
    )

    @admin.display(description='Cliente', ordering='customer__first_name')
    def cliente(self, obj):
        return obj.customer.full_name if obj.customer else '—'

    @admin.display(description='Logradouro')
    def logradouro(self, obj):
        return obj.street

    @admin.display(description='Número')
    def numero(self, obj):
        return obj.number

    @admin.display(description='Cidade', ordering='city')
    def cidade(self, obj):
        return obj.city

    @admin.display(description='Estado', ordering='state')
    def estado(self, obj):
        return obj.state

    @admin.display(description='CEP')
    def cep(self, obj):
        return format_html('<span style="font-family:monospace;">{}</span>', obj.cep)