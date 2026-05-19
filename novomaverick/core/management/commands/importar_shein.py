"""
management/commands/importar_shein.py

Comando Django para importar produtos da Shein via manage.py.

Coloque este arquivo em:
  core/management/commands/importar_shein.py

(Crie as pastas __init__.py se não existirem)

USO:
  python manage.py importar_shein 9603936 4567890
  python manage.py importar_shein --arquivo lista_produtos.txt
  python manage.py importar_shein --margem 25 9603936
  python manage.py importar_shein --dry-run 9603936
"""

import random
import time
import sys
from decimal import Decimal
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

# Importa o importer (assumindo que shein_importer.py está na raiz do projeto)
try:
    # Tenta import relativo (se estiver no mesmo pacote)
    from shein_importer import MaverickImporter, MARGEM_LUCRO, DELAY_ENTRE_ITENS
    import shein_importer as _si
except ImportError:
    raise ImportError(
        "Não foi possível importar shein_importer.py. "
        "Certifique-se de que ele está na raiz do projeto Django."
    )


class Command(BaseCommand):
    help = 'Importa produtos da Shein para o catálogo MAVERICK GEAR'

    def add_arguments(self, parser):
        parser.add_argument(
            'ids',
            nargs='*',
            metavar='ID_OU_URL',
            help='IDs ou URLs dos produtos Shein',
        )
        parser.add_argument(
            '--margem', '-m',
            type=float,
            default=float(MARGEM_LUCRO),
            help=f'Margem de lucro em R$ (padrão: {MARGEM_LUCRO})',
        )
        parser.add_argument(
            '--dry-run', '-n',
            action='store_true',
            help='Simula sem salvar no banco',
        )
        parser.add_argument(
            '--sem-imagens',
            action='store_true',
            help='Não baixa imagens (mais rápido)',
        )
        parser.add_argument(
            '--arquivo', '-f',
            metavar='ARQUIVO',
            help='Arquivo .txt com IDs/URLs, um por linha',
        )
        parser.add_argument(
            '--delay',
            type=float,
            default=None,
            help='Delay em segundos entre produtos (padrão: aleatório 3–7s)',
        )

    def handle(self, *args, **options):
        todos_ids = list(options['ids'])

        if options['arquivo']:
            arq = Path(options['arquivo'])
            if not arq.exists():
                raise CommandError(f"Arquivo não encontrado: {arq}")
            with arq.open() as f:
                for linha in f:
                    linha = linha.strip()
                    if linha and not linha.startswith('#'):
                        todos_ids.append(linha)

        if not todos_ids:
            raise CommandError("Informe ao menos um ID ou URL. Use --help para ver exemplos.")

        # Ajusta globals do módulo
        if options['sem_imagens']:
            _si.SALVAR_IMAGENS = False

        margem   = Decimal(str(options['margem']))
        importer = MaverickImporter(margem=margem, dry_run=options['dry_run'])

        self.stdout.write(self.style.SUCCESS(
            f"\n{'═'*56}\n"
            f"  MAVERICK GEAR — Importador Shein\n"
            f"{'═'*56}\n"
            f"  Produtos : {len(todos_ids)}\n"
            f"  Margem   : R$ {margem:.2f}\n"
            f"  Dry-run  : {'SIM' if options['dry_run'] else 'NÃO'}\n"
            f"{'═'*56}\n"
        ))

        sucesso = []
        falha   = []
        total   = len(todos_ids)

        for i, entry in enumerate(todos_ids, 1):
            self.stdout.write(f"\n[{i}/{total}]  {entry}")
            produto = importer.importar(entry)

            if produto:
                sucesso.append(produto)
                self.stdout.write(self.style.SUCCESS(
                    f"  ✅  {produto.sku} — R$ {produto.price}"
                ))
            else:
                if not options['dry_run']:
                    falha.append(entry)
                    self.stdout.write(self.style.ERROR(f"  ❌  Falha"))

            if i < total:
                delay = options['delay'] or random.uniform(*DELAY_ENTRE_ITENS)
                time.sleep(delay)

        # Relatório
        self.stdout.write(self.style.SUCCESS(
            f"\n{'═'*56}\n"
            f"  Sucesso: {len(sucesso)}  |  Falhas: {len(falha)}\n"
            f"{'═'*56}"
        ))

        if falha:
            self.stdout.write(self.style.WARNING("  IDs com falha:"))
            for entry in falha:
                self.stdout.write(f"    • {entry}")