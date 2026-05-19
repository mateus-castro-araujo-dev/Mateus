from django.db import models

class Insumo(models.Model):
    UNIDADE_CHOICES = [
        ('un','Unidade (un)'),('kg','Quilograma (kg)'),('g','Grama (g)'),
        ('L','Litro (L)'),('ml','Mililitro (ml)'),('cx','Caixa (cx)'),
        ('pç','Peça (pç)'),('m','Metro (m)'),('m²','Metro² (m²)'),
    ]
    nome = models.CharField(max_length=200)
    preco_custo = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    preco = models.DecimalField(max_digits=10, decimal_places=2)
    quantidade = models.DecimalField(max_digits=10, decimal_places=2)
    unidade = models.CharField(max_length=10, choices=UNIDADE_CHOICES, default='un')
    data_hora = models.DateTimeField(auto_now_add=True)

    @property
    def margem(self):
        if self.preco_custo and float(self.preco_custo) > 0:
            return round(((float(self.preco) - float(self.preco_custo)) / float(self.preco_custo)) * 100, 1)
        return None

    @property
    def valor_total(self):
        return round(float(self.preco_custo) * float(self.quantidade), 2)

    def __str__(self):
        return self.nome


class Venda(models.Model):
    PAGAMENTO_CHOICES = [
        ('dinheiro','Dinheiro'),('pix','PIX'),
        ('cartao_credito','Cartão Crédito'),('cartao_debito','Cartão Débito'),
        ('outro','Outro'),
    ]
    insumo = models.ForeignKey(Insumo, on_delete=models.SET_NULL, null=True)
    insumo_nome = models.CharField(max_length=200, default='')
    insumo_unidade = models.CharField(max_length=10, default='un')
    quantidade_vendida = models.DecimalField(max_digits=10, decimal_places=2)
    preco_venda = models.DecimalField(max_digits=10, decimal_places=2)
    preco_custo_snapshot = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    desconto = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    forma_pagamento = models.CharField(max_length=20, choices=PAGAMENTO_CHOICES, default='dinheiro')
    cliente_nome = models.CharField(max_length=200, blank=True, default='')
    data_hora = models.DateTimeField(auto_now_add=True)

    @property
    def valor_total(self):
        return round(float(self.quantidade_vendida) * float(self.preco_venda) - float(self.desconto), 2)

    @property
    def custo_da_venda(self):
        return round(float(self.quantidade_vendida) * float(self.preco_custo_snapshot), 2)

    @property
    def margem_venda(self):
        total = self.valor_total
        custo = self.custo_da_venda
        if custo > 0 and total > 0:
            return round(((total - custo) / total) * 100, 1)
        return None

    def get_forma_pagamento_display(self):
        return dict(self.PAGAMENTO_CHOICES).get(self.forma_pagamento, self.forma_pagamento)


class Gasto(models.Model):
    CAT_CHOICES = [
        ('operacional','Operacional'),('material','Material'),
        ('servico','Serviço'),('pessoal','Pessoal'),('outro','Outro'),
    ]
    descricao = models.CharField(max_length=300)
    valor = models.DecimalField(max_digits=10, decimal_places=2)
    categoria = models.CharField(max_length=20, choices=CAT_CHOICES, default='operacional')
    observacao = models.TextField(blank=True, default='')
    data_hora = models.DateTimeField(auto_now_add=True)

    def get_categoria_display(self):
        return dict(self.CAT_CHOICES).get(self.categoria, self.categoria)