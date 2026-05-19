import uuid
from django.db import models
from django.contrib.auth.models import User


class OrderStatus(models.TextChoices):
    PENDING   = 'pending',   'Pendente'
    PAID      = 'paid',      'Pago'
    SHIPPED   = 'shipped',   'Enviado'
    DELIVERED = 'delivered', 'Entregue'
    CANCELLED = 'cancelled', 'Cancelado'


class PaymentMethod(models.TextChoices):
    PIX  = 'pix',  'PIX'
    CARD = 'card', 'Cartão de Crédito'


class ShippingMethod(models.TextChoices):
    PAC   = 'pac',   'PAC'
    SEDEX = 'sedex', 'SEDEX'


TIPO_CHOICES = [
    ('camisa',    'Camisa / Camiseta'),
    ('jaqueta',   'Jaqueta'),
    ('calca',     'Calça'),
    ('hoodie',    'Hoodie / Moletom'),
    ('acessorio', 'Acessório'),
    ('calcado',   'Calçado'),
    ('outro',     'Outro'),
]


# ─── CLIENTE E ENDEREÇO ──────────────────────────────────────────────────────

class Customer(models.Model):
    user       = models.OneToOneField(User, on_delete=models.CASCADE, null=True, blank=True)
    first_name = models.CharField(max_length=100)
    last_name  = models.CharField(max_length=100)
    email      = models.EmailField(unique=True)
    phone      = models.CharField(max_length=20)
    cpf        = models.CharField(max_length=14, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name}"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"


class Address(models.Model):
    customer   = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name='addresses')
    cep        = models.CharField(max_length=9)
    street     = models.CharField(max_length=255)
    number     = models.CharField(max_length=20)
    complement = models.CharField(max_length=255, blank=True)
    district   = models.CharField(max_length=100)
    city       = models.CharField(max_length=100)
    state      = models.CharField(max_length=2)

    def __str__(self):
        return f"{self.street}, {self.number} — {self.city}/{self.state}"


# ─── PRODUTO ─────────────────────────────────────────────────────────────────

class Produto(models.Model):
    name        = models.CharField(max_length=200, verbose_name="Nome")
    sku         = models.CharField(max_length=50, unique=True, verbose_name="SKU")
    price       = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Preço")
    price_old   = models.DecimalField(
        max_digits=10, decimal_places=2,
        null=True, blank=True,
        verbose_name="Preço antigo (riscado)",
        help_text="Deixe em branco para não exibir preço riscado",
    )
    description = models.TextField(blank=True, verbose_name="Descrição curta (card)")
    description_full = models.TextField(
        blank=True,
        verbose_name="Descrição completa (página de detalhe)",
        help_text="Texto longo com todos os detalhes do produto",
    )
    image       = models.ImageField(upload_to='produtos/', blank=True, null=True, verbose_name="Imagem principal")
    image2      = models.ImageField(upload_to='produtos/', blank=True, null=True, verbose_name="Imagem 2")
    image3      = models.ImageField(upload_to='produtos/', blank=True, null=True, verbose_name="Imagem 3")
    image4      = models.ImageField(upload_to='produtos/', blank=True, null=True, verbose_name="Imagem 4")
    image5      = models.ImageField(upload_to='produtos/', blank=True, null=True, verbose_name="Imagem 5")
    category    = models.CharField(max_length=100, default="Geral", verbose_name="Categoria")

    # NOVO: tipo de produto para filtros no catálogo
    tipo        = models.CharField(
        max_length=30,
        choices=TIPO_CHOICES,
        default='outro',
        verbose_name="Tipo de produto",
    )

    # NOVO: mapeamento cor → URL de imagem (JSON)
    # Exemplo: {"Preto": "/media/produtos/jaqueta-preta.jpg", "Vermelho": "/media/produtos/jaqueta-vermelha.jpg"}
    color_images = models.JSONField(
        default=dict,
        blank=True,
        verbose_name="Imagens por cor",
        help_text='JSON mapeando cor → caminho da imagem. Ex: {"Preto": "/media/produtos/preto.jpg"}',
    )

    supplier_id = models.CharField(max_length=100, help_text="ID no fornecedor (Ali/Dropi)", verbose_name="ID do Fornecedor")
    ativo       = models.BooleanField(default=True, verbose_name="Ativo")

    sizes_available = models.CharField(
        max_length=200, blank=True,
        verbose_name="Tamanhos disponíveis",
        help_text="Separados por vírgula, ex: P,M,G,GG,XG  ou  36,37,38,39,40",
    )
    colors_available = models.CharField(
        max_length=300, blank=True,
        verbose_name="Cores disponíveis",
        help_text="Separadas por vírgula, ex: Preto,Branco,Vermelho",
    )

    material    = models.CharField(max_length=200, blank=True, verbose_name="Material")
    weight_g    = models.PositiveIntegerField(null=True, blank=True, verbose_name="Peso (g)")
    badge       = models.CharField(
        max_length=30, blank=True,
        verbose_name="Badge do card",
        help_text="Ex: NOVO, -30%, DESTAQUE",
    )
    lead_time_days = models.PositiveIntegerField(
        default=0,
        verbose_name="Lead time fornecedor (dias úteis)",
        help_text="Dias adicionais de processamento com o fornecedor antes do envio",
    )

    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = "Produto"
        verbose_name_plural = "Produtos"
        ordering            = ['-created_at']

    def __str__(self):
        return self.name

    @property
    def sizes_list(self):
        if not self.sizes_available:
            return []
        return [s.strip() for s in self.sizes_available.split(',') if s.strip()]

    @property
    def colors_list(self):
        if not self.colors_available:
            return []
        return [c.strip() for c in self.colors_available.split(',') if c.strip()]

    @property
    def has_discount(self):
        return self.price_old is not None and self.price_old > self.price

    @property
    def discount_pct(self):
        if self.has_discount:
            return int((1 - self.price / self.price_old) * 100)
        return 0

    @property
    def all_images(self):
        imgs = []
        for field in [self.image, self.image2, self.image3, self.image4]:
            if field:
                imgs.append(field.url)
        return imgs


# ─── CUPOM ───────────────────────────────────────────────────────────────────

class Coupon(models.Model):
    code         = models.CharField(max_length=20, unique=True)
    discount_pct = models.DecimalField(max_digits=5, decimal_places=2)
    active       = models.BooleanField(default=True)
    expiry_date  = models.DateTimeField(null=True, blank=True)
    times_used   = models.PositiveIntegerField(default=0)
    max_uses     = models.PositiveIntegerField(null=True, blank=True,
                                               help_text="Deixe vazio para uso ilimitado")

    def __str__(self):
        return self.code

    @property
    def is_valid(self):
        from django.utils import timezone
        if not self.active:
            return False
        if self.expiry_date and self.expiry_date < timezone.now():
            return False
        if self.max_uses is not None and self.times_used >= self.max_uses:
            return False
        return True


# ─── PEDIDO ──────────────────────────────────────────────────────────────────

class Order(models.Model):
    order_code      = models.CharField(max_length=20, unique=True, editable=False)
    customer        = models.ForeignKey(Customer, on_delete=models.PROTECT, related_name='orders')
    address         = models.ForeignKey(Address, on_delete=models.PROTECT)
    coupon          = models.ForeignKey(Coupon, on_delete=models.SET_NULL, null=True, blank=True)
    status          = models.CharField(max_length=20, choices=OrderStatus.choices, default=OrderStatus.PENDING)

    subtotal        = models.DecimalField(max_digits=10, decimal_places=2)
    shipping_cost   = models.DecimalField(max_digits=10, decimal_places=2)
    coupon_discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    pix_discount    = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total           = models.DecimalField(max_digits=10, decimal_places=2)

    payment_method   = models.CharField(max_length=10, choices=PaymentMethod.choices)
    installments     = models.PositiveIntegerField(default=1)
    gateway_order_id = models.CharField(max_length=100, blank=True)
    updated_at       = models.DateTimeField(auto_now=True)

    shipping_method = models.CharField(
        max_length=10,
        choices=ShippingMethod.choices,
        default=ShippingMethod.PAC,
    )

    pix_key        = models.TextField(blank=True)
    pix_qr_base64  = models.TextField(blank=True)
    pix_expires_at = models.DateTimeField(null=True, blank=True)

    supplier_order_id = models.CharField(max_length=100, blank=True)
    tracking_code     = models.CharField(max_length=100, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    paid_at    = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.order_code:
            self.order_code = f"MAV-{uuid.uuid4().hex[:6].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return self.order_code

    @property
    def is_paid(self):
        return self.status == OrderStatus.PAID


class OrderItem(models.Model):
    order        = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product      = models.ForeignKey(Produto, on_delete=models.PROTECT)
    product_name = models.CharField(max_length=200)
    product_sku  = models.CharField(max_length=50)
    unit_price   = models.DecimalField(max_digits=10, decimal_places=2)
    quantity     = models.PositiveIntegerField(default=1)
    size         = models.CharField(max_length=10, blank=True)
    color        = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return f"{self.quantity}x {self.product_name} (Pedido {self.order.order_code})"