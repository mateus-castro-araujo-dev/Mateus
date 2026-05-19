import csv
import json
from datetime import date, timedelta, datetime
from decimal import Decimal

from django.http import JsonResponse, HttpResponse
from django.shortcuts import render, redirect, get_object_or_404
from django.utils import timezone
from django.views.decorators.http import require_POST

from .models import Insumo, Venda, Gasto


# ─────────────────── helpers ───────────────────
def login_required(view_func):
    """Decorator simples para proteger views com session-based auth."""
    def wrapper(request, *args, **kwargs):
        if not request.session.get('logado'):
            return redirect('login')
        return view_func(request, *args, **kwargs)
    return wrapper


# ─────────────────── AUTH ───────────────────
def login_view(request):
    if request.session.get('logado'):
        return redirect('dashboard')
    erro = None
    if request.method == 'POST':
        usuario = request.POST.get('usuario', '').strip()
        senha = request.POST.get('senha', '')
        # Credenciais simples (sem django.contrib.auth)
        if usuario == 'fernanda' and senha == 'fernanda2311castro':
            request.session['logado'] = True
            request.session['usuario'] = usuario
            return redirect('dashboard')
        erro = 'Usuário ou senha incorretos.'
    return render(request, 'gestao/login.html', {'erro': erro})


def logout_view(request):
    request.session.flush()
    return redirect('login')


# ─────────────────── DASHBOARD ───────────────────
@login_required
def dashboard(request):
    hoje = timezone.localdate()
    vendas_hoje = Venda.objects.filter(data_hora__date=hoje)
    gastos_hoje = Gasto.objects.filter(data_hora__date=hoje)

    total_vendas = sum(v.valor_total for v in vendas_hoje)
    total_gastos = sum(float(g.valor) for g in gastos_hoje)
    total_custo_vendas = sum(v.custo_da_venda for v in vendas_hoje)
    resultado = total_vendas - total_custo_vendas - total_gastos

    insumos = Insumo.objects.all()
    insumos_baixos = sum(1 for i in insumos if float(i.quantidade) < 5 and float(i.quantidade) > 0)
    insumos_zero = sum(1 for i in insumos if float(i.quantidade) <= 0)

    return render(request, 'gestao/dashboard.html', {
        'hoje': hoje,
        'total_vendas': total_vendas,
        'vendas_count': vendas_hoje.count(),
        'total_gastos': total_gastos,
        'resultado': resultado,
        'qtd_insumos': insumos.count(),
        'insumos_baixos': insumos_baixos + insumos_zero,
        'ultimas_vendas': vendas_hoje.order_by('-data_hora')[:5],
        'ultimos_gastos': gastos_hoje.order_by('-data_hora')[:5],
    })


# ─────────────────── INSUMOS ───────────────────
@login_required
def insumos_view(request):
    insumos = Insumo.objects.all().order_by('-data_hora')
    return render(request, 'gestao/insumos.html', {'insumos': insumos})


@login_required
@require_POST
def cadastrar_insumo(request):
    try:
        data = json.loads(request.body)
        nome = data.get('nome', '').strip()
        preco_custo = Decimal(str(data.get('preco_custo', 0)))
        preco = Decimal(str(data.get('preco', 0)))
        quantidade = Decimal(str(data.get('quantidade', 0)))
        unidade = data.get('unidade', 'un')

        if not nome or preco <= 0 or quantidade <= 0:
            return JsonResponse({'success': False, 'error': 'Preencha todos os campos obrigatórios.'})

        # Verifica se já existe insumo com mesmo nome e mesmo preço
        existente = Insumo.objects.filter(nome__iexact=nome, preco=preco, preco_custo=preco_custo).first()
        if existente:
            existente.quantidade += quantidade
            existente.save()
            return JsonResponse({
                'success': True, 'merged': True,
                'insumo': {
                    'id': existente.id, 'nome': existente.nome,
                    'preco_custo': float(existente.preco_custo),
                    'preco': float(existente.preco),
                    'quantidade': float(existente.quantidade),
                    'unidade': existente.unidade,
                    'margem': existente.margem,
                    'valor_total': existente.valor_total,
                    'data_hora': existente.data_hora.strftime('%d/%m/%Y %H:%M'),
                }
            })

        insumo = Insumo.objects.create(
            nome=nome, preco_custo=preco_custo,
            preco=preco, quantidade=quantidade, unidade=unidade
        )
        return JsonResponse({
            'success': True, 'merged': False,
            'insumo': {
                'id': insumo.id, 'nome': insumo.nome,
                'preco_custo': float(insumo.preco_custo),
                'preco': float(insumo.preco),
                'quantidade': float(insumo.quantidade),
                'unidade': insumo.unidade,
                'margem': insumo.margem,
                'valor_total': insumo.valor_total,
                'data_hora': insumo.data_hora.strftime('%d/%m/%Y %H:%M'),
            }
        })
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def aumentar_estoque(request, pk):
    try:
        insumo = get_object_or_404(Insumo, pk=pk)
        data = json.loads(request.body)
        qtd = Decimal(str(data.get('quantidade', 0)))
        if qtd <= 0:
            return JsonResponse({'success': False, 'error': 'Quantidade inválida.'})
        insumo.quantidade += qtd
        insumo.save()
        return JsonResponse({
            'success': True,
            'insumo': {
                'id': insumo.id,
                'quantidade': float(insumo.quantidade),
                'valor_total': insumo.valor_total,
                'margem': insumo.margem,
            }
        })
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def excluir_insumo(request, pk):
    try:
        insumo = get_object_or_404(Insumo, pk=pk)
        insumo.delete()
        return JsonResponse({'success': True})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def excluir_todos_insumos(request):
    count = Insumo.objects.count()
    Insumo.objects.all().delete()
    return JsonResponse({'success': True, 'count': count})


# ─────────────────── VENDAS ───────────────────
@login_required
def vendas_view(request):
    vendas = Venda.objects.all().order_by('-data_hora')
    insumos = Insumo.objects.filter(quantidade__gt=0).order_by('nome')
    return render(request, 'gestao/vendas.html', {
        'vendas': vendas,
        'insumos': insumos,
        'tem_insumos': insumos.exists(),
    })


@login_required
@require_POST
def cadastrar_venda(request):
    try:
        data = json.loads(request.body)
        insumo_id = data.get('insumo_id')
        quantidade = Decimal(str(data.get('quantidade', 0)))
        preco_venda = Decimal(str(data.get('preco_venda', 0)))
        desconto = Decimal(str(data.get('desconto', 0)))
        forma_pagamento = data.get('forma_pagamento', 'dinheiro')
        cliente = data.get('cliente', '').strip()

        insumo = get_object_or_404(Insumo, pk=insumo_id)

        if quantidade <= 0:
            return JsonResponse({'success': False, 'error': 'Quantidade inválida.'})
        if quantidade > insumo.quantidade:
            return JsonResponse({'success': False, 'error': f'Estoque insuficiente. Disponível: {insumo.quantidade} {insumo.unidade}'})

        venda = Venda.objects.create(
            insumo=insumo,
            insumo_nome=insumo.nome,
            insumo_unidade=insumo.unidade,
            quantidade_vendida=quantidade,
            preco_venda=preco_venda,
            preco_custo_snapshot=insumo.preco_custo,
            desconto=desconto,
            forma_pagamento=forma_pagamento,
            cliente_nome=cliente,
        )

        # Reduz estoque
        insumo.quantidade -= quantidade
        insumo.save()

        return JsonResponse({
            'success': True,
            'venda': {
                'id': venda.id,
                'insumo': venda.insumo_nome,
                'quantidade': float(venda.quantidade_vendida),
                'unidade': venda.insumo_unidade,
                'preco_venda': float(venda.preco_venda),
                'desconto': float(venda.desconto),
                'valor_total': venda.valor_total,
                'forma_pagamento': venda.forma_pagamento,
                'cliente': venda.cliente_nome,
                'data_hora': venda.data_hora.strftime('%d/%m/%Y %H:%M'),
                'estoque_restante': float(insumo.quantidade),
            }
        })
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def excluir_venda(request, pk):
    try:
        venda = get_object_or_404(Venda, pk=pk)
        # Devolve estoque
        if venda.insumo:
            venda.insumo.quantidade += venda.quantidade_vendida
            venda.insumo.save()
        venda.delete()
        return JsonResponse({'success': True})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def excluir_todas_vendas(request):
    vendas = Venda.objects.all()
    count = vendas.count()
    for v in vendas:
        if v.insumo:
            v.insumo.quantidade += v.quantidade_vendida
            v.insumo.save()
    vendas.delete()
    return JsonResponse({'success': True, 'count': count})


# ─────────────────── GASTOS ───────────────────
@login_required
def gastos_view(request):
    gastos = Gasto.objects.all().order_by('-data_hora')
    return render(request, 'gestao/gastos.html', {'gastos': gastos})


@login_required
@require_POST
def cadastrar_gasto(request):
    try:
        data = json.loads(request.body)
        descricao = data.get('descricao', '').strip()
        valor = Decimal(str(data.get('valor', 0)))
        categoria = data.get('categoria', 'operacional')
        observacao = data.get('observacao', '').strip()

        if not descricao or valor <= 0:
            return JsonResponse({'success': False, 'error': 'Preencha todos os campos obrigatórios.'})

        gasto = Gasto.objects.create(
            descricao=descricao, valor=valor,
            categoria=categoria, observacao=observacao
        )
        return JsonResponse({
            'success': True,
            'gasto': {
                'id': gasto.id,
                'descricao': gasto.descricao,
                'valor': float(gasto.valor),
                'categoria': gasto.get_categoria_display(),
                'categoria_raw': gasto.categoria,
                'observacao': gasto.observacao,
                'data_hora': gasto.data_hora.strftime('%d/%m/%Y %H:%M'),
            }
        })
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def excluir_gasto(request, pk):
    try:
        gasto = get_object_or_404(Gasto, pk=pk)
        gasto.delete()
        return JsonResponse({'success': True})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def excluir_todos_gastos(request):
    count = Gasto.objects.count()
    Gasto.objects.all().delete()
    return JsonResponse({'success': True, 'count': count})


# ─────────────────── RELATÓRIOS ───────────────────
@login_required
def relatorios_view(request):
    today = timezone.localdate().isoformat()
    return render(request, 'gestao/relatorios.html', {'today': today})


@login_required
def gerar_relatorio(request):
    try:
        data_inicio = request.GET.get('data_inicio')
        data_fim = request.GET.get('data_fim')
        if not data_inicio or not data_fim:
            return JsonResponse({'success': False, 'error': 'Período inválido.'})

        dt_ini = date.fromisoformat(data_inicio)
        dt_fim = date.fromisoformat(data_fim) + timedelta(days=1)

        insumos = Insumo.objects.filter(
            data_hora__gte=dt_ini, data_hora__lt=dt_fim
        ).order_by('data_hora')

        vendas = Venda.objects.filter(
            data_hora__gte=dt_ini, data_hora__lt=dt_fim
        ).order_by('data_hora')

        gastos = Gasto.objects.filter(
            data_hora__gte=dt_ini, data_hora__lt=dt_fim
        ).order_by('data_hora')

        insumos_data = []
        for idx, i in enumerate(insumos, 1):
            insumos_data.append({
                'id': i.id, 'num': idx,
                'nome': i.nome,
                'preco_custo': float(i.preco_custo),
                'preco': float(i.preco),
                'margem': i.margem,
                'quantidade': float(i.quantidade),
                'unidade': i.unidade,
                'total': i.valor_total,
                'data_hora': i.data_hora.strftime('%d/%m/%Y %H:%M'),
            })

        vendas_data = []
        for idx, v in enumerate(vendas, 1):
            vendas_data.append({
                'id': v.id, 'num': idx,
                'insumo': v.insumo_nome or (v.insumo.nome if v.insumo else '—'),
                'quantidade': float(v.quantidade_vendida),
                'unidade': v.insumo_unidade,
                'preco_venda': float(v.preco_venda),
                'desconto': float(v.desconto),
                'total': v.valor_total,
                'custo_da_venda': v.custo_da_venda,
                'margem_venda': v.margem_venda,
                'forma_pagamento': v.forma_pagamento,
                'cliente': v.cliente_nome,
                'data_hora': v.data_hora.strftime('%d/%m/%Y %H:%M'),
            })

        gastos_data = []
        for idx, g in enumerate(gastos, 1):
            gastos_data.append({
                'id': g.id, 'num': idx,
                'descricao': g.descricao,
                'valor': float(g.valor),
                'categoria': g.categoria,
                'observacao': g.observacao,
                'data_hora': g.data_hora.strftime('%d/%m/%Y %H:%M'),
            })

        return JsonResponse({
            'success': True,
            'insumos': insumos_data,
            'vendas': vendas_data,
            'gastos': gastos_data,
        })
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def excluir_insumos_periodo(request):
    try:
        data = json.loads(request.body)
        dt_ini = date.fromisoformat(data['data_inicio'])
        dt_fim = date.fromisoformat(data['data_fim']) + timedelta(days=1)
        qs = Insumo.objects.filter(data_hora__gte=dt_ini, data_hora__lt=dt_fim)
        count = qs.count()
        qs.delete()
        return JsonResponse({'success': True, 'count': count})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def excluir_vendas_periodo(request):
    try:
        data = json.loads(request.body)
        dt_ini = date.fromisoformat(data['data_inicio'])
        dt_fim = date.fromisoformat(data['data_fim']) + timedelta(days=1)
        qs = Venda.objects.filter(data_hora__gte=dt_ini, data_hora__lt=dt_fim)
        count = qs.count()
        # Devolve estoque
        for v in qs:
            if v.insumo:
                v.insumo.quantidade += v.quantidade_vendida
                v.insumo.save()
        qs.delete()
        return JsonResponse({'success': True, 'count': count})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
@require_POST
def excluir_gastos_periodo(request):
    try:
        data = json.loads(request.body)
        dt_ini = date.fromisoformat(data['data_inicio'])
        dt_fim = date.fromisoformat(data['data_fim']) + timedelta(days=1)
        qs = Gasto.objects.filter(data_hora__gte=dt_ini, data_hora__lt=dt_fim)
        count = qs.count()
        qs.delete()
        return JsonResponse({'success': True, 'count': count})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@login_required
def exportar_csv(request):
    data_inicio = request.GET.get('data_inicio')
    data_fim = request.GET.get('data_fim')
    if not data_inicio or not data_fim:
        return HttpResponse('Período inválido.', status=400)

    dt_ini = date.fromisoformat(data_inicio)
    dt_fim = date.fromisoformat(data_fim) + timedelta(days=1)

    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename="relatorio_{data_inicio}_a_{data_fim}.csv"'
    response.write('\ufeff')  # BOM UTF-8 para Excel

    writer = csv.writer(response, delimiter=';')

    # Insumos
    writer.writerow(['=== ENTRADAS DE INSUMOS ==='])
    writer.writerow(['Nome', 'Custo Unit.', 'Preço Venda', 'Margem %', 'Quantidade', 'Unidade', 'Total Entrada', 'Data/Hora'])
    for i in Insumo.objects.filter(data_hora__gte=dt_ini, data_hora__lt=dt_fim).order_by('data_hora'):
        writer.writerow([
            i.nome, f'{i.preco_custo:.2f}', f'{i.preco:.2f}',
            f'{i.margem:.1f}' if i.margem is not None else '',
            f'{i.quantidade:.2f}', i.unidade, f'{i.valor_total:.2f}',
            i.data_hora.strftime('%d/%m/%Y %H:%M'),
        ])

    writer.writerow([])

    # Vendas
    writer.writerow(['=== VENDAS ==='])
    writer.writerow(['Produto', 'Quantidade', 'Preço Unit.', 'Desconto', 'Total', 'Margem %', 'Pagamento', 'Cliente', 'Data/Hora'])
    for v in Venda.objects.filter(data_hora__gte=dt_ini, data_hora__lt=dt_fim).order_by('data_hora'):
        writer.writerow([
            v.insumo_nome, f'{v.quantidade_vendida:.2f}',
            f'{v.preco_venda:.2f}', f'{v.desconto:.2f}',
            f'{v.valor_total:.2f}',
            f'{v.margem_venda:.1f}' if v.margem_venda is not None else '',
            v.get_forma_pagamento_display(), v.cliente_nome,
            v.data_hora.strftime('%d/%m/%Y %H:%M'),
        ])

    writer.writerow([])

    # Gastos
    writer.writerow(['=== GASTOS ==='])
    writer.writerow(['Descrição', 'Valor', 'Categoria', 'Observação', 'Data/Hora'])
    for g in Gasto.objects.filter(data_hora__gte=dt_ini, data_hora__lt=dt_fim).order_by('data_hora'):
        writer.writerow([
            g.descricao, f'{g.valor:.2f}', g.get_categoria_display(),
            g.observacao, g.data_hora.strftime('%d/%m/%Y %H:%M'),
        ])

    return response
