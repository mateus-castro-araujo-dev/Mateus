from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import authenticate, login as auth_login, logout as auth_logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.utils.text import slugify
from django.contrib.auth.models import User

import json
import hashlib
import hmac
import logging
from decimal import Decimal

from django.conf import settings
from django.http import JsonResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST, require_GET
from django.utils import timezone
from django.views import View
import requests
from django.contrib.auth.hashers import check_password  # já vem com Django
from django.contrib.auth import update_session_auth_hash  # já vem com Django
import os
from django.contrib.admin.views.decorators import staff_member_required
from django.http import JsonResponse
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
 
 
from .models import (
    Customer, Address, Produto, Order, OrderItem,
    Coupon, OrderStatus, PaymentMethod, ShippingMethod, TIPO_CHOICES
)

from django.core.mail import send_mail
from django.template.loader import render_to_string

logger = logging.getLogger(__name__)


# ─── E-MAIL HELPERS ───────────────────────────────────────────────────────────

def _send_order_received_email(order: 'Order'):
    """Dispara e-mail de pedido recebido (PIX pendente ou cartão aprovado)."""
    try:
        subject = f'Pedido {order.order_code} recebido — MAVERICK GEAR'
        if order.payment_method == 'pix':
            body = (
                f'Olá, {order.customer.first_name}!\n\n'
                f'Seu pedido {order.order_code} foi criado com sucesso.\n\n'
                f'Aguardando pagamento via PIX.\n'
                f'Valor: R$ {order.total}\n\n'
                f'Chave PIX (Copia e Cola):\n{order.pix_key}\n\n'
                f'O pagamento expira em 30 minutos. Após confirmado, '
                f'seu pedido será separado e enviado em até 2 dias úteis.\n\n'
                f'— Equipe MAVERICK GEAR'
            )
        else:
            body = (
                f'Olá, {order.customer.first_name}!\n\n'
                f'Seu pedido {order.order_code} foi aprovado com sucesso.\n\n'
                f'Valor cobrado: R$ {order.total}\n'
                f'Parcelas: {order.installments}x\n\n'
                f'Seu pedido será separado e enviado em até 2 dias úteis.\n'
                f'Você receberá o código de rastreio assim que o pedido for despachado.\n\n'
                f'— Equipe MAVERICK GEAR'
            )
        send_mail(
            subject,
            body,
            getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@maverickgear.com.br'),
            [order.customer.email],
            fail_silently=True,
        )
        logger.info(f'[Email] Pedido recebido enviado para {order.customer.email}')
    except Exception as exc:
        logger.error(f'[Email] Falha ao enviar e-mail de pedido recebido: {exc}')


def _send_payment_confirmed_email(order: 'Order'):
    """Dispara e-mail quando pagamento PIX é confirmado via webhook."""
    try:
        subject = f'Pagamento confirmado — Pedido {order.order_code}'
        body = (
            f'Olá, {order.customer.first_name}!\n\n'
            f'Ótima notícia! Seu pagamento do pedido {order.order_code} foi confirmado.\n\n'
            f'Valor: R$ {order.total}\n\n'
            f'Seu pedido está sendo separado e enviado em até 2 dias úteis.\n'
            f'Você receberá o código de rastreio assim que o pedido for despachado.\n\n'
            f'— Equipe MAVERICK GEAR'
        )
        send_mail(
            subject,
            body,
            getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@maverickgear.com.br'),
            [order.customer.email],
            fail_silently=True,
        )
        logger.info(f'[Email] Pagamento confirmado enviado para {order.customer.email}')
    except Exception as exc:
        logger.error(f'[Email] Falha ao enviar e-mail de pagamento confirmado: {exc}')


def _send_shipped_email(order: 'Order'):
    """Dispara e-mail quando pedido é marcado como enviado (via Admin ou signal)."""
    try:
        subject = f'Seu pedido {order.order_code} foi enviado! 📦'
        body = (
            f'Olá, {order.customer.first_name}!\n\n'
            f'Seu pedido {order.order_code} saiu para entrega!\n\n'
            f'Código de rastreio: {order.tracking_code}\n\n'
            f'Acompanhe sua entrega nos Correios:\n'
            f'https://rastreamento.correios.com.br/app/index.php\n\n'
            f'Prazo estimado: conforme modalidade escolhida no checkout.\n\n'
            f'— Equipe MAVERICK GEAR'
        )
        send_mail(
            subject,
            body,
            getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@maverickgear.com.br'),
            [order.customer.email],
            fail_silently=True,
        )
        logger.info(f'[Email] Enviado e-mail de rastreio para {order.customer.email}')
    except Exception as exc:
        logger.error(f'[Email] Falha ao enviar e-mail de rastreio: {exc}')

# ─── CONFIGURAÇÕES ────────────────────────────────────────────────────────────
PIX_DISCOUNT_PCT    = Decimal('0.05')
FRETE_PAC           = Decimal('18.90')
FRETE_SEDEX         = Decimal('34.90')
FREE_SHIP_THRESHOLD = Decimal('299.00')
PIX_EXPIRY_MINUTES  = 30
MAX_INSTALLMENTS    = 6
MAX_QTY_PER_ITEM    = 10  # limite por item no carrinho


# ─── HELPERS ─────────────────────────────────────────────────────────────────

def _validate_cpf(cpf: str) -> bool:
    cpf = ''.join(filter(str.isdigit, cpf))
    if len(cpf) != 11 or cpf == cpf[0] * 11:
        return False
    for i in range(9, 11):
        s     = sum(int(cpf[j]) * (i + 1 - j) for j in range(i))
        check = (s * 10 % 11) % 10
        if check != int(cpf[i]):
            return False
    return True


def _calc_totals(subtotal: Decimal, shipping: Decimal,
                 coupon_discount: Decimal, method: str) -> dict:
    after_coupon = subtotal - coupon_discount
    pix_discount = after_coupon * PIX_DISCOUNT_PCT if method == 'pix' else Decimal('0')
    free_ship    = subtotal >= FREE_SHIP_THRESHOLD
    ship_cost    = Decimal('0') if free_ship else shipping
    total        = after_coupon - pix_discount + ship_cost
    return {
        'subtotal':        subtotal,
        'coupon_discount': coupon_discount,
        'pix_discount':    pix_discount,
        'shipping_cost':   ship_cost,
        'total':           total,
    }


def _get_or_create_customer(data: dict) -> Customer:
    customer, _ = Customer.objects.update_or_create(
        email=data['email'],
        defaults={
            'first_name': data['first_name'],
            'last_name':  data['last_name'],
            'phone':      data['phone'],
            'cpf':        data['cpf'],
        },
    )
    return customer


def _create_address(customer: Customer, data: dict) -> Address:
    return Address.objects.create(
        customer   = customer,
        cep        = data['cep'],
        street     = data['street'],
        number     = data['number'],
        complement = data.get('complement', ''),
        district   = data['district'],
        city       = data['city'],
        state      = data['state'],
    )


def _parse_cart(raw_items: list) -> list:
    result = []
    for item in raw_items:
        try:
            product = Produto.objects.get(sku=item['sku'], ativo=True)
            result.append({
                'product': product,
                'qty':     int(item.get('qty', 1)),
                'size':    item.get('size', ''),
                'color':   item.get('color', ''),
            })
        except Produto.DoesNotExist:
            logger.warning(f'Produto não encontrado: {item.get("sku")}')
    return result


def _forward_to_supplier(order: Order):
    if not getattr(settings, 'SUPPLIER_API_URL', None):
        logger.info(f'[Supplier] SUPPLIER_API_URL não configurado. Pedido {order.order_code} não encaminhado.')
        return

    payload = {
        'external_id': str(order.id),
        'order_code':  order.order_code,
        'customer': {
            'name':  order.customer.full_name,
            'email': order.customer.email,
            'phone': order.customer.phone,
            'cpf':   order.customer.cpf,
        },
        'address': {
            'cep':        order.address.cep,
            'street':     order.address.street,
            'number':     order.address.number,
            'complement': order.address.complement,
            'district':   order.address.district,
            'city':       order.address.city,
            'state':      order.address.state,
        },
        'items': [
            {
                'supplier_id': item.product.supplier_id,
                'sku':         item.product_sku,
                'qty':         item.quantity,
                'size':        item.size,
                'color':       item.color,
            }
            for item in order.items.all()
        ],
        'shipping_method': order.shipping_method,
        'total':           str(order.total),
    }

    try:
        resp = requests.post(
            settings.SUPPLIER_API_URL,
            json=payload,
            headers={'Authorization': f'Bearer {settings.SUPPLIER_API_KEY}'},
            timeout=15,
        )
        resp.raise_for_status()
        data = resp.json()
        order.supplier_order_id = data.get('id', '')
        order.save(update_fields=['supplier_order_id'])
        logger.info(f'[Supplier] Pedido {order.order_code} encaminhado. ID={order.supplier_order_id}')
    except Exception as exc:
        logger.error(f'[Supplier] Falha ao encaminhar {order.order_code}: {exc}')


def _request_pix(order: Order) -> dict:
    if not getattr(settings, 'MP_ACCESS_TOKEN', None):
        return {
            'pix_key':       '00020126580014br.gov.bcb.pix0136' + str(order.id)[:22] + '5204000053039865802BR',
            'pix_qr_base64': '',
        }

    payload = {
        'transaction_amount': float(order.total),
        'description':        f'Pedido MAVERICK {order.order_code}',
        'payment_method_id':  'pix',
        'payer': {
            'email':          order.customer.email,
            'first_name':     order.customer.first_name,
            'last_name':      order.customer.last_name,
            'identification': {
                'type':   'CPF',
                'number': order.customer.cpf.replace('.', '').replace('-', ''),
            },
        },
        'date_of_expiration': (
            timezone.now() + timezone.timedelta(minutes=PIX_EXPIRY_MINUTES)
        ).isoformat(),
    }
    resp = requests.post(
        'https://api.mercadopago.com/v1/payments',
        json=payload,
        headers={
            'Authorization':     f'Bearer {settings.MP_ACCESS_TOKEN}',
            'Content-Type':      'application/json',
            'X-Idempotency-Key': str(order.id),
        },
        timeout=20,
    )
    resp.raise_for_status()
    data = resp.json()
    return {
        'gateway_order_id': str(data['id']),
        'pix_key':          data['point_of_interaction']['transaction_data']['qr_code'],
        'pix_qr_base64':    data['point_of_interaction']['transaction_data']['qr_code_base64'],
    }


# ─── AUTH VIEWS ───────────────────────────────────────────────────────────────

def home_redirect(request):
    if request.user.is_authenticated:
        return redirect('home', username=request.user.username)
    return redirect('login')


@login_required
def home(request, username):
    if request.user.username != username:
        return redirect('home', username=request.user.username)

    produtos = Produto.objects.filter(ativo=True).order_by('-id')
    context = {
        'produtos': produtos,
        'username': username,
    }
    return render(request, 'home.html', context)


def login_view(request):
    if request.user.is_authenticated:
        return redirect('home', username=request.user.username)

    if request.method == 'POST':
        identificador = request.POST.get('username', '').strip()
        password      = request.POST.get('password', '').strip()

        if not identificador or not password:
            messages.error(request, 'Preencha todos os campos.')
            return render(request, 'login.html')

        user = None

        if '@' in identificador:
            user_obj = User.objects.filter(email__iexact=identificador).first()
            if user_obj:
                user = authenticate(request, username=user_obj.username, password=password)

        if not user:
            partes = identificador.split(' ', 1)
            f_name = partes[0]
            l_name = partes[1] if len(partes) > 1 else ''
            user_obj = User.objects.filter(
                first_name__iexact=f_name,
                last_name__iexact=l_name,
            ).first()
            if user_obj:
                user = authenticate(request, username=user_obj.username, password=password)

        if not user:
            user = authenticate(request, username=identificador, password=password)

        if user is not None:
            auth_login(request, user)
            return redirect('home', username=user.username)
        else:
            messages.error(request, 'Credenciais inválidas. Verifique os dados informados.')

    return render(request, 'login.html')


def cadastro_view(request):
    if request.user.is_authenticated:
        return redirect('home', username=request.user.username)

    if request.method == 'POST':
        nome_completo = request.POST.get('nome', '').strip()
        email         = request.POST.get('email', '').strip().lower()
        password1     = request.POST.get('password1', '')
        password2     = request.POST.get('password2', '')

        if not all([nome_completo, email, password1, password2]):
            messages.error(request, 'Preencha todos os campos.')
            return render(request, 'cadastro.html')

        if password1 != password2:
            messages.error(request, 'As senhas não coincidem.')
            return render(request, 'cadastro.html')

        if len(password1) < 8:
            messages.error(request, 'A senha precisa ter pelo menos 8 caracteres.')
            return render(request, 'cadastro.html')

        if User.objects.filter(email__iexact=email).exists():
            messages.error(request, 'Já existe uma conta com este e-mail.')
            return render(request, 'cadastro.html')

        base_username = slugify(nome_completo).replace('-', '')
        if not base_username:
            base_username = 'usuario'

        username = base_username
        counter  = 1
        while User.objects.filter(username=username).exists():
            username = f'{base_username}{counter}'
            counter += 1

        partes = nome_completo.split(' ', 1)
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password1,
            first_name=partes[0],
            last_name=partes[1] if len(partes) > 1 else '',
        )

        auth_login(request, user)
        return redirect('home', username=user.username)

    return render(request, 'cadastro.html')


@login_required
def logout_view(request):
    auth_logout(request)
    return redirect('login')


# ─── PRODUTO DETALHE ─────────────────────────────────────────────────────────

@login_required
def produto_detalhe(request, username, produto_id):
    if request.user.username != username:
        return redirect('produto_detalhe', username=request.user.username, produto_id=produto_id)

    produto = get_object_or_404(Produto, id=produto_id, ativo=True)
    relacionados = Produto.objects.filter(ativo=True).exclude(id=produto_id).order_by('-id')[:4]

    context = {
        'produto': produto,
        'relacionados': relacionados,
        'username': username,
    }
    return render(request, 'produto_detalhe.html', context)


# ─── CART API (sessão) ────────────────────────────────────────────────────────

@require_POST
def cart_add(request, username):
    """
    Adiciona ou incrementa item no carrinho da sessão.

    CORREÇÕES aplicadas:
    - qty validado e limitado a MAX_QTY_PER_ITEM no backend
    - ao encontrar item existente (mesmo sku+size+color), usa int() garantido
      para evitar falha silenciosa quando 'qty' foi armazenado como string
    - cap total: novo qty não pode ultrapassar MAX_QTY_PER_ITEM
    - retorna qty_atual no response para o frontend atualizar o estado local
    """
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'JSON inválido'}, status=400)

    sku   = data.get('sku', '').strip()
    color = data.get('color', '').strip()
    size  = data.get('size', '').strip()

    # ── validação de qty ────────────────────────────────────────────────────
    try:
        qty = int(data.get('qty', 1))
    except (TypeError, ValueError):
        qty = 1

    if qty < 1:
        return JsonResponse({'error': 'Quantidade inválida'}, status=400)
    if qty > MAX_QTY_PER_ITEM:
        qty = MAX_QTY_PER_ITEM

    if not sku:
        return JsonResponse({'error': 'SKU obrigatório'}, status=400)

    try:
        produto = Produto.objects.get(sku=sku, ativo=True)
    except Produto.DoesNotExist:
        return JsonResponse({'error': 'Produto não encontrado'}, status=404)

    cart = request.session.get('cart', [])

    # ── procura item idêntico (mesmo sku + size + color) ────────────────────
    found = False
    for item in cart:
        if (item.get('sku') == sku
                and item.get('size', '') == size
                and item.get('color', '') == color):
            # garante que qty existente é int (pode vir como str de sessões antigas)
            current_qty = int(item.get('qty') or 1)
            item['qty'] = min(current_qty + qty, MAX_QTY_PER_ITEM)
            found = True
            break

    if not found:
        cart.append({
            'sku':   sku,
            'qty':   qty,
            'size':  size,
            'color': color,
            'name':  produto.name,
            'price': str(produto.price),
            'image': produto.image.url if produto.image else '',
        })

    request.session['cart'] = cart
    request.session.modified = True

    total_qty = sum(int(i.get('qty') or 1) for i in cart)
    return JsonResponse({
        'ok':         True,
        'cart_count': total_qty,
        'message':    f'{produto.name} adicionado ao carrinho!',
    })


@require_POST
def cart_remove(request, username):
    """Remove item do carrinho."""
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'JSON inválido'}, status=400)

    sku   = data.get('sku', '')
    size  = data.get('size', '')
    color = data.get('color', '')

    cart = request.session.get('cart', [])
    cart = [
        i for i in cart
        if not (
            i.get('sku') == sku
            and i.get('size', '') == size
            and i.get('color', '') == color
        )
    ]
    request.session['cart'] = cart
    request.session.modified = True

    total_qty = sum(int(i.get('qty') or 1) for i in cart)
    return JsonResponse({'ok': True, 'cart_count': total_qty})


@require_GET
def cart_get(request, username):
    """Retorna o carrinho atual como JSON."""
    cart  = request.session.get('cart', [])
    total = sum(Decimal(i.get('price', '0')) * int(i.get('qty') or 1) for i in cart)
    count = sum(int(i.get('qty') or 1) for i in cart)
    return JsonResponse({'items': cart, 'total': str(total), 'count': count})


# ─── CHECKOUT ─────────────────────────────────────────────────────────────────
 
class CheckoutView(View):
    template_name = 'checkout.html'

    def get(self, request, username):
        if not request.user.is_authenticated:
            return redirect('login')

        current_user = request.user.username.strip()
        url_username = username.strip()

        if current_user != url_username:
            return redirect('checkout', username=current_user)

        # ── lê carrinho da sessão (fonte de verdade) ─────────────────────────
        cart = request.session.get('cart', [])
        products = _parse_cart(cart)

        subtotal = sum(Decimal(str(p['product'].price)) * p['qty'] for p in products)

        ctx = {
            'products':         products,
            'cart_json':        json.dumps(cart),
            'subtotal':         subtotal,
            'username':         url_username,
            'frete_pac':        FRETE_PAC,
            'frete_sedex':      FRETE_SEDEX,
            'free_ship_min':    FREE_SHIP_THRESHOLD,
            'pix_discount_pct': int(PIX_DISCOUNT_PCT * 100),
            'max_installments': MAX_INSTALLMENTS,
            'mp_public_key':    getattr(settings, 'MP_PUBLIC_KEY', ''),
        }

        return render(request, self.template_name, ctx)

    def post(self, request, username):
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'error': 'JSON inválido'}, status=400)

        required = [
            'first_name', 'last_name', 'email', 'cpf', 'phone',
            'cep', 'street', 'number', 'district', 'city', 'state',
            'payment_method',
        ]
        for f in required:
            if not data.get(f):
                return JsonResponse({'error': f'Campo obrigatório: {f}'}, status=400)

        if not _validate_cpf(data['cpf']):
            return JsonResponse({'error': 'CPF inválido'}, status=400)

        if data['payment_method'] not in ('pix', 'card'):
            return JsonResponse({'error': 'Forma de pagamento inválida'}, status=400)

        # ── CORREÇÃO: sempre usa a sessão como fonte de verdade ──────────────
        # Ignora cart_items enviado pelo frontend para evitar manipulação
        session_cart = request.session.get('cart', [])
        cart_items   = _parse_cart(session_cart)

        if not cart_items:
            return JsonResponse({'error': 'Carrinho vazio ou produtos indisponíveis'}, status=400)

        subtotal = sum(Decimal(str(p['product'].price)) * p['qty'] for p in cart_items)

        ship_choice = data.get('shipping_method', 'pac')
        shipping    = FRETE_SEDEX if ship_choice == 'sedex' else FRETE_PAC

        coupon_discount = Decimal('0')
        coupon_obj      = None
        coupon_code     = data.get('coupon_code', '').strip().upper()
        if coupon_code:
            try:
                coupon_obj = Coupon.objects.get(code=coupon_code)
                if not coupon_obj.is_valid:
                    return JsonResponse({'error': 'Cupom expirado ou inválido'}, status=400)
                coupon_discount = subtotal * (coupon_obj.discount_pct / 100)
            except Coupon.DoesNotExist:
                return JsonResponse({'error': 'Cupom não encontrado'}, status=400)

        totals   = _calc_totals(subtotal, shipping, coupon_discount, data['payment_method'])
        customer = _get_or_create_customer(data)
        address  = _create_address(customer, data)

        order = Order.objects.create(
            customer        = customer,
            address         = address,
            coupon          = coupon_obj,
            status          = OrderStatus.PENDING,
            payment_method  = data['payment_method'],
            installments    = int(data.get('installments', 1)),
            shipping_method = ship_choice,
            shipping_cost   = totals['shipping_cost'],
            subtotal        = totals['subtotal'],
            coupon_discount = totals['coupon_discount'],
            pix_discount    = totals['pix_discount'],
            total           = totals['total'],
        )

        for item in cart_items:
            OrderItem.objects.create(
                order        = order,
                product      = item['product'],
                product_name = item['product'].name,
                product_sku  = item['product'].sku,
                unit_price   = item['product'].price,
                quantity     = item['qty'],
                size         = item['size'],
                color        = item['color'],
            )

        if coupon_obj:
            coupon_obj.times_used += 1
            coupon_obj.save(update_fields=['times_used'])

        response_data = {
            'order_code': order.order_code,
            'status':     order.status,
            'total':      str(order.total),
        }

        if data['payment_method'] == 'pix':
            try:
                pix_data = _request_pix(order)
                order.gateway_order_id = pix_data.get('gateway_order_id', '')
                order.pix_key          = pix_data['pix_key']
                order.pix_qr_base64    = pix_data.get('pix_qr_base64', '')
                order.pix_expires_at   = timezone.now() + timezone.timedelta(minutes=PIX_EXPIRY_MINUTES)
                order.save(update_fields=['gateway_order_id', 'pix_key', 'pix_qr_base64', 'pix_expires_at'])
                response_data.update({
                    'pix_key':        order.pix_key,
                    'pix_qr_base64':  order.pix_qr_base64,
                    'pix_expires_at': order.pix_expires_at.isoformat(),
                })
                # Envia e-mail com chave PIX ao cliente
                _send_order_received_email(order)
            except Exception as exc:
                logger.error(f'[PIX] Falha ao gerar cobrança para {order.order_code}: {exc}')
                response_data['pix_error'] = 'Erro ao gerar QR Code. Aguarde ou tente novamente.'
        else:
            card_token = data.get('card_token', '')
            if not card_token:
                return JsonResponse({'error': 'Token de cartão ausente'}, status=400)

            try:
                if getattr(settings, 'MP_ACCESS_TOKEN', None):
                    payload = {
                        'transaction_amount': float(order.total),
                        'token':              card_token,
                        'description':        f'Pedido MAVERICK {order.order_code}',
                        'installments':       order.installments,
                        'payment_method_id':  data.get('card_brand', 'visa'),
                        'payer':              {'email': customer.email},
                    }
                    resp = requests.post(
                        'https://api.mercadopago.com/v1/payments',
                        json=payload,
                        headers={
                            'Authorization':     f'Bearer {settings.MP_ACCESS_TOKEN}',
                            'X-Idempotency-Key': str(order.id),
                        },
                        timeout=20,
                    )
                    resp.raise_for_status()
                    mp_data = resp.json()
                    if mp_data.get('status') in ('approved', 'in_process'):
                        order.gateway_order_id = str(mp_data['id'])
                        order.status           = OrderStatus.PAID
                        order.paid_at          = timezone.now()
                        order.save(update_fields=['gateway_order_id', 'status', 'paid_at'])
                        _forward_to_supplier(order)
                        _send_order_received_email(order)  # e-mail de confirmação ao cliente
                    else:
                        order.status = OrderStatus.CANCELLED
                        order.save(update_fields=['status'])
                        return JsonResponse({'error': 'Pagamento recusado pela operadora'}, status=402)
                else:
                    order.status  = OrderStatus.PAID
                    order.paid_at = timezone.now()
                    order.save(update_fields=['status', 'paid_at'])
                    _send_order_received_email(order)  # modo dev: simula aprovação

                response_data['status'] = order.status

            except Exception as exc:
                logger.error(f'[Card] Falha ao processar {order.order_code}: {exc}')
                return JsonResponse({'error': 'Falha ao processar pagamento. Tente novamente.'}, status=500)

        # limpa carrinho da sessão apenas após pedido criado com sucesso
        request.session.pop('cart', None)
        return JsonResponse(response_data, status=201)


# ─── UTILITÁRIOS AJAX ─────────────────────────────────────────────────────────

@require_POST
def validate_cpf_view(request):
    data = json.loads(request.body)
    cpf  = data.get('cpf', '')
    return JsonResponse({'valid': _validate_cpf(cpf)})


@require_GET
def cep_lookup_view(request, cep):
    cep_digits = ''.join(filter(str.isdigit, cep))
    if len(cep_digits) != 8:
        return JsonResponse({'error': 'CEP inválido'}, status=400)
    try:
        resp = requests.get(f'https://viacep.com.br/ws/{cep_digits}/json/', timeout=5)
        resp.raise_for_status()
        return JsonResponse(resp.json())
    except Exception:
        return JsonResponse({'error': 'Falha ao buscar CEP'}, status=503)


@require_POST
def coupon_validate_view(request):
    data = json.loads(request.body)
    code = data.get('code', '').strip().upper()
    try:
        coupon = Coupon.objects.get(code=code)
        if not coupon.is_valid:
            return JsonResponse({'valid': False, 'error': 'Cupom expirado ou atingiu limite de uso'})
        return JsonResponse({
            'valid':        True,
            'discount_pct': str(coupon.discount_pct),
            'message':      f'{int(coupon.discount_pct)}% de desconto aplicado!',
        })
    except Coupon.DoesNotExist:
        return JsonResponse({'valid': False, 'error': 'Cupom não encontrado'})


@require_GET
def order_status_view(request, order_code):
    order = get_object_or_404(Order, order_code=order_code)
    return JsonResponse({
        'status':       order.status,
        'status_label': order.get_status_display(),
        'is_paid':      order.is_paid,
        'tracking':     order.tracking_code,
    })


@csrf_exempt
@require_POST
def pix_webhook_view(request):
    secret = getattr(settings, 'MP_WEBHOOK_SECRET', '')
    if secret:
        sig_header = request.headers.get('x-signature', '')
        ts         = request.headers.get('x-request-id', '')
        signed_msg = f'{ts}.{request.body.decode()}'.encode()
        expected = hmac.new(
            secret.encode(),
            signed_msg,
            hashlib.sha256,
        ).hexdigest()
        received = {
            p.split('=')[0]: p.split('=')[1]
            for p in sig_header.split(',')
            if '=' in p
        }.get('v1', '')
        if expected != received:
            logger.warning('[Webhook] Assinatura inválida')
            return HttpResponseBadRequest('Assinatura inválida')

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return HttpResponseBadRequest('JSON inválido')

    action     = body.get('action', '')
    gateway_id = str(body.get('data', {}).get('id', ''))

    if action not in ('payment.updated', 'payment.created') or not gateway_id:
        return JsonResponse({'ok': True})

    try:
        if getattr(settings, 'MP_ACCESS_TOKEN', None):
            resp = requests.get(
                f'https://api.mercadopago.com/v1/payments/{gateway_id}',
                headers={'Authorization': f'Bearer {settings.MP_ACCESS_TOKEN}'},
                timeout=10,
            )
            resp.raise_for_status()
            mp_status = resp.json().get('status')
        else:
            mp_status = 'approved'
    except Exception as exc:
        logger.error(f'[Webhook] Falha ao consultar payment {gateway_id}: {exc}')
        return JsonResponse({'ok': False}, status=500)

    try:
        order = Order.objects.get(gateway_order_id=gateway_id)
    except Order.DoesNotExist:
        logger.warning(f'[Webhook] Pedido não encontrado para gateway_id={gateway_id}')
        return JsonResponse({'ok': True})

    if mp_status == 'approved' and not order.is_paid:
        order.status  = OrderStatus.PAID
        order.paid_at = timezone.now()
        order.save(update_fields=['status', 'paid_at'])
        _forward_to_supplier(order)
        _send_payment_confirmed_email(order)  # e-mail: "PIX confirmado!"
        logger.info(f'[Webhook] Pedido {order.order_code} confirmado via PIX')

    elif mp_status in ('cancelled', 'rejected', 'refunded'):
        order.status = OrderStatus.CANCELLED
        order.save(update_fields=['status'])

    return JsonResponse({'ok': True})


@require_GET
def checkout_success_view(request, order_code):
    order = get_object_or_404(Order, order_code=order_code)
    return render(request, 'sucess.html', {'order': order})


@login_required
def catalogo_view(request, username):
    if request.user.username != username:
        return redirect('catalogo', username=request.user.username)

    produtos = Produto.objects.filter(ativo=True).order_by('-id')
    categorias = list(
        Produto.objects.filter(ativo=True)
        .values_list('category', flat=True)
        .distinct()
        .order_by('category')
    )

    return render(request, 'catalogo.html', {
        'produtos':      produtos,
        'username':      username,
        'categorias':    categorias,
        'tipo_choices':  TIPO_CHOICES,
    })

@require_POST
def check_email_view(request):
    """
    Recebe: { "email": "exemplo@email.com" }
    Retorna: { "exists": true | false }
    """
    try:
        data  = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'JSON inválido'}, status=400)
 
    email  = data.get('email', '').strip().lower()
    if not email:
        return JsonResponse({'exists': False})
 
    exists = User.objects.filter(email__iexact=email).exists()
    return JsonResponse({'exists': exists})
 
 
# ─────────────────────────────────────────────────────────────────────────────
# 2) CHECK USER — /api/check-user/
#    Usado pelo login.html para dar feedback visual de "conta encontrada".
#    Aceita username, email ou "Nome Sobrenome".
# ─────────────────────────────────────────────────────────────────────────────
@require_POST
def check_user_view(request):
    """
    Recebe: { "identifier": "usuario_ou_email_ou_nome" }
    Retorna: { "exists": true | false }
    """
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'JSON inválido'}, status=400)
 
    identifier = data.get('identifier', '').strip()
    if not identifier:
        return JsonResponse({'exists': False})
 
    # tenta email
    if '@' in identifier:
        exists = User.objects.filter(email__iexact=identifier).exists()
        return JsonResponse({'exists': exists})
 
    # tenta username direto
    if User.objects.filter(username__iexact=identifier).exists():
        return JsonResponse({'exists': True})
 
    # tenta "Nome Sobrenome"
    partes = identifier.split(' ', 1)
    f_name = partes[0]
    l_name = partes[1] if len(partes) > 1 else ''
    exists = User.objects.filter(
        first_name__iexact=f_name,
        last_name__iexact=l_name,
    ).exists()
    return JsonResponse({'exists': exists})
 
@login_required
def meus_pedidos_view(request, username):
    """Painel do cliente — lista de pedidos e status de rastreio."""
    if request.user.username != username:
        return redirect('meus_pedidos', username=request.user.username)

    try:
        customer = request.user.customer
    except Customer.DoesNotExist:
        return render(request, 'meus_pedidos.html', {
            'username': username,
            'orders':   [],
            'sem_pedidos': True,
        })

    orders = (
        Order.objects
        .filter(customer=customer)
        .prefetch_related('items')
        .order_by('-created_at')
    )

    return render(request, 'meus_pedidos.html', {
        'username': username,
        'orders':   orders,
    })


import secrets
from datetime import timedelta

# Armazena tokens em memória (simples, funciona para 1 processo)
# Em produção com múltiplos workers, use o banco de dados ou Redis.
_reset_tokens: dict = {}   # { token: {'email': str, 'expires': datetime} }


def esqueci_senha_view(request):
    """Tela de 'Esqueci minha senha' — solicita o e-mail e envia o link."""
    if request.method == 'POST':
        email = request.POST.get('email', '').strip().lower()

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            user = None

        # Mesmo sem usuário, exibimos sucesso (evita enumeração de e-mails)
        if user:
            token = secrets.token_urlsafe(32)
            _reset_tokens[token] = {
                'email':   email,
                'expires': timezone.now() + timedelta(hours=1),
            }
            reset_url = request.build_absolute_uri(f'/redefinir-senha/{token}/')
            send_mail(
                subject='Redefinição de senha — MAVERICK GEAR',
                message=(
                    f'Olá, {user.first_name or user.username}!\n\n'
                    f'Recebemos um pedido para redefinir a senha da sua conta.\n\n'
                    f'Clique no link abaixo para criar uma nova senha (válido por 1 hora):\n'
                    f'{reset_url}\n\n'
                    f'Se você não solicitou isso, ignore este e-mail.\n\n'
                    f'— Equipe MAVERICK GEAR'
                ),
                from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@maverickgear.com.br'),
                recipient_list=[email],
                fail_silently=True,
            )
            logger.info(f'[Reset] Token gerado para {email}')

        return render(request, 'esqueci_senha.html', {'enviado': True})

    return render(request, 'esqueci_senha.html', {'enviado': False})


def redefinir_senha_view(request, token):
    """Tela de redefinição de senha via token enviado por e-mail."""
    entry = _reset_tokens.get(token)

    if not entry or entry['expires'] < timezone.now():
        return render(request, 'redefinir_senha.html', {'invalido': True})

    if request.method == 'POST':
        nova      = request.POST.get('nova_senha', '')
        confirmar = request.POST.get('confirmar_senha', '')

        if len(nova) < 8:
            return render(request, 'redefinir_senha.html', {
                'token': token, 'erro': 'A senha precisa ter pelo menos 8 caracteres.'
            })
        if nova != confirmar:
            return render(request, 'redefinir_senha.html', {
                'token': token, 'erro': 'As senhas não coincidem.'
            })

        try:
            user = User.objects.get(email__iexact=entry['email'])
            user.set_password(nova)
            user.save()
            del _reset_tokens[token]
            logger.info(f'[Reset] Senha redefinida para {entry["email"]}')
        except User.DoesNotExist:
            return render(request, 'redefinir_senha.html', {'invalido': True})

        return render(request, 'redefinir_senha.html', {'sucesso': True})

    return render(request, 'redefinir_senha.html', {'token': token})


@login_required
def alterar_senha_view(request, username):
    """Permite ao usuário logado alterar a própria senha."""
    from django.contrib.auth import update_session_auth_hash
 
    if request.user.username != username:
        return redirect('alterar_senha', username=request.user.username)
 
    if request.method == 'POST':
        senha_atual    = request.POST.get('senha_atual', '')
        nova_senha     = request.POST.get('nova_senha', '')
        confirmar_senha= request.POST.get('confirmar_senha', '')
 
        # Validações
        if not all([senha_atual, nova_senha, confirmar_senha]):
            messages.error(request, 'Preencha todos os campos.')
            return render(request, 'alterar_senha.html', {'username': username})
 
        if not request.user.check_password(senha_atual):
            messages.error(request, 'Senha atual incorreta.')
            return render(request, 'alterar_senha.html', {'username': username})
 
        if nova_senha != confirmar_senha:
            messages.error(request, 'As senhas não coincidem.')
            return render(request, 'alterar_senha.html', {'username': username})
 
        if len(nova_senha) < 8:
            messages.error(request, 'A nova senha precisa ter pelo menos 8 caracteres.')
            return render(request, 'alterar_senha.html', {'username': username})
 
        if nova_senha == senha_atual:
            messages.error(request, 'A nova senha deve ser diferente da senha atual.')
            return render(request, 'alterar_senha.html', {'username': username})
 
        # Salva nova senha e mantém sessão ativa
        request.user.set_password(nova_senha)
        request.user.save()
        update_session_auth_hash(request, request.user)
 
        messages.success(request, 'Senha alterada com sucesso!')
        return redirect('home', username=username)
 
    return render(request, 'alterar_senha.html', {'username': username})

@staff_member_required
def upload_color_image(request):
    """
    Recebe POST com 'image' (arquivo) e salva em media/produtos/.
    Retorna JSON com {'url': '/media/produtos/nome.jpg'} ou {'error': '...'}.
    """
    if request.method != 'POST':
        return JsonResponse({'error': 'Método não permitido'}, status=405)
 
    img = request.FILES.get('image')
    if not img:
        return JsonResponse({'error': 'Nenhuma imagem enviada'}, status=400)
 
    # Valida extensão
    ext = os.path.splitext(img.name)[1].lower()
    if ext not in ('.jpg', '.jpeg', '.png', '.webp', '.gif'):
        return JsonResponse({'error': 'Formato não suportado. Use JPG, PNG ou WEBP.'}, status=400)
 
    # Salva usando o storage padrão do Django (respeita MEDIA_ROOT)
    path = default_storage.save(f'produtos/{img.name}', ContentFile(img.read()))
    url  = default_storage.url(path)
 
    return JsonResponse({'url': url})
 