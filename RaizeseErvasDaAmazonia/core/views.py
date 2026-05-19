from rest_framework import viewsets, generics, status, permissions
from rest_framework.decorators import action, api_view, permission_classes, throttle_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.core.mail import send_mail
from django.conf import settings
from django.db import models
from django.db.models import Sum, Count, Q, F
from django.utils import timezone
from datetime import timedelta
import uuid

from .models import (
    Address, Category, Product, Cart, CartItem,
    Order, OrderItem, Payment, Delivery, Review
)
from .serializers import (
    RegisterSerializer, UserSerializer, UserUpdateSerializer, AddressSerializer,
    CategorySerializer, ProductListSerializer, ProductDetailSerializer,
    CartSerializer, CartItemSerializer, OrderSerializer, CheckoutSerializer,
    PaymentSerializer, DeliverySerializer, ReviewSerializer,
    AdminUserSerializer, ForgotPasswordSerializer, ResetPasswordSerializer,
    ChangePasswordSerializer
)


class LoginThrottle(AnonRateThrottle):
    scope = 'login'


class PasswordResetThrottle(AnonRateThrottle):
    scope = 'password_reset'

User = get_user_model()


# ── Custom JWT ───────────────────────────────────────────────────────────────
class CustomTokenSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data


class CustomTokenView(TokenObtainPairView):
    serializer_class = CustomTokenSerializer
    throttle_classes = [LoginThrottle]


# ── Auth ─────────────────────────────────────────────────────────────────────
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    throttle_classes = [AnonRateThrottle]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({
            'message': 'Conta criada com sucesso!',
            'user': UserSerializer(user).data
        }, status=status.HTTP_201_CREATED)


class ProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return UserUpdateSerializer
        return UserSerializer

    def get_object(self):
        return self.request.user


# ── Password reset / change ──────────────────────────────────────────────────
@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([PasswordResetThrottle])
def forgot_password(request):
    """
    Recebe { email }. Sempre retorna 200 (não revela se o email existe).
    Quando o email pertence a um usuário, envia link de redefinição.
    """
    serializer = ForgotPasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    email = serializer.validated_data['email'].lower().strip()

    user = User.objects.filter(email__iexact=email, is_active=True).first()
    if user:
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        reset_url = f"{settings.FRONTEND_URL.rstrip('/')}/redefinir-senha?uid={uid}&token={token}"
        message = (
            f"Olá {user.first_name or ''},\n\n"
            f"Recebemos um pedido para redefinir a senha da sua conta na Raízes e Ervas da Amazônia.\n\n"
            f"Para criar uma nova senha, acesse o link abaixo (válido por algumas horas):\n\n"
            f"{reset_url}\n\n"
            f"Se você não solicitou essa alteração, pode ignorar este email — sua senha permanecerá a mesma.\n\n"
            f"— Equipe Raízes e Ervas da Amazônia"
        )
        try:
            send_mail(
                subject='Redefinição de senha — Raízes e Ervas da Amazônia',
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception as e:
            import logging
            logging.getLogger(__name__).error('Erro ao enviar email de reset: %s', e)

    return Response(
        {'message': 'Se este email estiver cadastrado, você receberá um link para redefinir sua senha.'},
        status=200,
    )


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([PasswordResetThrottle])
def reset_password(request):
    serializer = ResetPasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    try:
        uid = force_str(urlsafe_base64_decode(data['uid']))
        user = User.objects.get(pk=uid)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return Response({'error': 'Link inválido ou expirado.'}, status=400)

    if not default_token_generator.check_token(user, data['token']):
        return Response({'error': 'Link inválido ou expirado.'}, status=400)

    user.set_password(data['password'])
    user.save()
    return Response({'message': 'Senha redefinida com sucesso. Você já pode fazer login.'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    serializer = ChangePasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    user = request.user
    if not user.check_password(data['current_password']):
        return Response({'current_password': 'Senha atual incorreta.'}, status=400)

    user.set_password(data['password'])
    user.save()
    return Response({'message': 'Senha alterada com sucesso.'})


# ── Address ──────────────────────────────────────────────────────────────────
class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def set_default(self, request, pk=None):
        address = self.get_object()
        Address.objects.filter(user=request.user).update(is_default=False)
        address.is_default = True
        address.save()
        return Response({'status': 'Endereço padrão atualizado'})


# ── Category ─────────────────────────────────────────────────────────────────
class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer

    def get_queryset(self):
        from django.db.models import Case, When, IntegerField
        return Category.objects.filter(is_active=True).annotate(
            sort_order=Case(
                When(slug='outros', then=1),
                default=0,
                output_field=IntegerField(),
            )
        ).order_by('sort_order', 'name')

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminUser()]
        return [AllowAny()]


# ── Product ──────────────────────────────────────────────────────────────────
class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.filter(is_active=True).select_related('category')
    filterset_fields = ['category', 'is_featured', 'is_bestseller']
    search_fields = ['name', 'description', 'category__name']
    ordering_fields = ['price', 'name', 'created_at']
    ordering = ['-created_at']
    lookup_field = 'slug'

    def get_serializer_class(self):
        if self.action == 'list':
            return ProductListSerializer
        return ProductDetailSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminUser()]
        return [AllowAny()]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.user.is_staff:
            qs = Product.objects.all().select_related('category')
        return qs

    @action(detail=False)
    def featured(self, request):
        products = self.get_queryset().filter(is_featured=True)[:8]
        return Response(ProductListSerializer(products, many=True, context={'request': request}).data)

    @action(detail=False)
    def bestsellers(self, request):
        products = self.get_queryset().filter(is_bestseller=True)[:8]
        return Response(ProductListSerializer(products, many=True, context={'request': request}).data)

    @action(detail=True, methods=['post'])
    def review(self, request, pk=None):
        product = self.get_object()
        if not request.user.is_authenticated:
            return Response({'error': 'Faça login para avaliar'}, status=401)
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user, product=product)
        return Response(serializer.data, status=201)


# ── Cart ─────────────────────────────────────────────────────────────────────
def get_or_create_cart(request):
    if request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user)
    else:
        key = request.session.setdefault('cart_key', str(uuid.uuid4()))
        cart, _ = Cart.objects.get_or_create(session_key=key, user=None)
    return cart


@api_view(['GET'])
@permission_classes([AllowAny])
def cart_detail(request):
    cart = get_or_create_cart(request)
    return Response(CartSerializer(cart).data)


@api_view(['POST'])
@permission_classes([AllowAny])
def cart_add(request):
    cart = get_or_create_cart(request)
    product_id = request.data.get('product_id')
    quantity = int(request.data.get('quantity', 1))
    try:
        product = Product.objects.get(id=product_id, is_active=True)
    except Product.DoesNotExist:
        return Response({'error': 'Produto não encontrado'}, status=404)
    item, created = CartItem.objects.get_or_create(cart=cart, product=product)
    if not created:
        item.quantity += quantity
    else:
        item.quantity = quantity
    item.save()
    return Response(CartSerializer(cart).data)


@api_view(['PATCH'])
@permission_classes([AllowAny])
def cart_update(request, item_id):
    cart = get_or_create_cart(request)
    try:
        item = CartItem.objects.get(id=item_id, cart=cart)
    except CartItem.DoesNotExist:
        return Response({'error': 'Item não encontrado'}, status=404)
    quantity = int(request.data.get('quantity', 1))
    if quantity <= 0:
        item.delete()
    else:
        item.quantity = quantity
        item.save()
    return Response(CartSerializer(cart).data)


@api_view(['DELETE'])
@permission_classes([AllowAny])
def cart_remove(request, item_id):
    cart = get_or_create_cart(request)
    CartItem.objects.filter(id=item_id, cart=cart).delete()
    return Response(CartSerializer(cart).data)


@api_view(['DELETE'])
@permission_classes([AllowAny])
def cart_clear(request):
    cart = get_or_create_cart(request)
    cart.items.all().delete()
    return Response(CartSerializer(cart).data)


# ── Order / Checkout ─────────────────────────────────────────────────────────
class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.is_staff:
            return Order.objects.all().select_related('user', 'address')
        return Order.objects.filter(user=self.request.user).select_related('address')

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status in ['pending', 'confirmed']:
            order.status = 'cancelled'
            order.save()
            return Response({'status': 'Pedido cancelado'})
        return Response({'error': 'Não é possível cancelar este pedido'}, status=400)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def checkout(request):
    serializer = CheckoutSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    cart = get_or_create_cart(request)
    if not cart.items.exists():
        return Response({'error': 'Carrinho vazio'}, status=400)

    delivery_type = data.get('delivery_type', 'delivery')
    address = None
    if delivery_type == 'delivery':
        try:
            address = Address.objects.get(id=data['address_id'], user=request.user)
        except Address.DoesNotExist:
            return Response({'error': 'Endereço não encontrado'}, status=404)

    subtotal = cart.total
    total = subtotal

    order = Order.objects.create(
        user=request.user,
        address=address,
        delivery_type=delivery_type,
        store=data.get('store', 'parnaiba'),
        subtotal=subtotal,
        shipping_cost=0,
        total=total,
        notes=data.get('notes', ''),
    )

    for item in cart.items.all():
        OrderItem.objects.create(
            order=order,
            product=item.product,
            product_name=item.product.name,
            price=item.product.active_price,
            quantity=item.quantity,
        )
        # Deduz do estoque
        Product.objects.filter(pk=item.product_id).update(
            stock=F('stock') - item.quantity
        )

    PIX_KEY = '(XX) XXXXX-XXXX'  # TODO: substituir pela chave PIX real
    PIX_NAME = 'Seu Nome'         # TODO: substituir pelo nome do beneficiário

    Payment.objects.create(
        order=order,
        method=data['payment_method'],
        amount=total,
        pix_key=PIX_KEY if data['payment_method'] == 'pix' else '',
    )

    Delivery.objects.create(order=order)
    cart.items.all().delete()

    return Response(OrderSerializer(order).data, status=201)


# ── Admin Views ──────────────────────────────────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_dashboard(request):
    today = timezone.now().date()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)

    orders = Order.objects.all()
    revenue_total = orders.filter(status='delivered').aggregate(s=Sum('total'))['s'] or 0
    revenue_month = orders.filter(
        status='delivered', created_at__date__gte=month_ago
    ).aggregate(s=Sum('total'))['s'] or 0

    return Response({
        'stats': {
            'total_orders': orders.count(),
            'orders_today': orders.filter(created_at__date=today).count(),
            'orders_week': orders.filter(created_at__date__gte=week_ago).count(),
            'revenue_total': float(revenue_total),
            'revenue_month': float(revenue_month),
            'total_customers': User.objects.filter(is_staff=False).count(),
            'total_products': Product.objects.filter(is_active=True).count(),
            'low_stock': Product.objects.filter(stock__lte=5, is_active=True).count(),
            'pending_orders': orders.filter(status='pending').count(),
        },
        'recent_orders': OrderSerializer(orders[:5], many=True).data,
        'top_products': list(
            OrderItem.objects.values('product_name')
            .annotate(total_sold=Sum('quantity'))
            .order_by('-total_sold')[:5]
        ),
    })


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_finances(request):
    # Apenas pedidos confirmados ou além (excluindo pendente, cancelado e reembolsado)
    orders = Order.objects.filter(status__in=['confirmed', 'preparing', 'shipped', 'delivered'])
    period = request.query_params.get('period', '30')
    store = request.query_params.get('store', '')
    days = int(period)
    since = timezone.now().date() - timedelta(days=days)

    if store:
        orders = orders.filter(store=store)

    period_orders = orders.filter(created_at__date__gte=since)

    daily = (
        period_orders
        .extra(select={'day': 'date(created_at)'})
        .values('day')
        .annotate(revenue=Sum('total'), count=Count('id'))
        .order_by('day')
    )

    by_status = (
        orders.values('status')
        .annotate(count=Count('id'), total=Sum('total'))
        .order_by('status')
    )

    by_store = (
        orders.values('store')
        .annotate(count=Count('id'), total=Sum('total'))
    )

    by_delivery = (
        orders.values('delivery_type')
        .annotate(count=Count('id'))
    )

    return Response({
        'total_revenue': float(orders.aggregate(s=Sum('total'))['s'] or 0),
        'period_revenue': float(period_orders.aggregate(s=Sum('total'))['s'] or 0),
        'total_orders': orders.count(),
        'period_orders': period_orders.count(),
        'daily': list(daily),
        'by_payment': list(
            Payment.objects.filter(order__in=orders)
            .values('method')
            .annotate(total=Sum('amount'), count=Count('id'))
        ),
        'by_status': list(by_status),
        'by_store': list(by_store),
        'by_delivery': list(by_delivery),
    })


class AdminOrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all().select_related('user', 'address', 'payment', 'delivery')
    serializer_class = OrderSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ['status']
    search_fields = ['user__email', 'user__first_name']
    ordering = ['-created_at']

    @action(detail=True, methods=['patch'])
    def update_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get('status')
        valid = dict(Order.STATUS_CHOICES).keys()
        if new_status not in valid:
            return Response({'error': 'Status inválido'}, status=400)
        order.status = new_status
        order.save()
        if new_status == 'shipped' and hasattr(order, 'delivery'):
            order.delivery.status = 'posted'
            order.delivery.tracking_code = request.data.get('tracking_code', '')
            order.delivery.save()
        return Response(OrderSerializer(order).data)


class AdminDeliveryViewSet(viewsets.ModelViewSet):
    queryset = Delivery.objects.all().select_related('order', 'order__user')
    serializer_class = DeliverySerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ['status']
    ordering = ['-created_at']


class AdminUserViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = User.objects.filter(is_staff=False).order_by('-created_at')
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminUser]
    search_fields = ['email', 'first_name', 'last_name']

    @action(detail=True, methods=['patch'])
    def toggle_active(self, request, pk=None):
        user = self.get_object()
        user.is_active = not user.is_active
        user.save()
        return Response({'is_active': user.is_active})
