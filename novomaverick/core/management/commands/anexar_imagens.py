# -*- coding: utf-8 -*-
"""
Management Command: anexar_imagens
Uso: python manage.py anexar_imagens

Copia as imagens geradas para media/produtos/ e vincula aos produtos no banco.
"""
import shutil
from pathlib import Path
from django.core.management.base import BaseCommand
from django.core.files import File
from django.conf import settings
from core.models import Produto

# Mapa: SKU -> arquivo de imagem gerado (caminho absoluto)
BRAIN_DIR = Path(r"C:\Users\Fernanda Castro\.gemini\antigravity\brain\279d35e1-004c-49af-be45-724996a1afd1")

# As 5 imagens geradas + reutilizacao para os outros 5 produtos
IMAGENS_GERADAS = {
    "camisa":  BRAIN_DIR / "mvk_cam_920145_img1_1777473515678.png",
    "jaqueta": BRAIN_DIR / "mvk_jaq_830571_img1_1777473527405.png",
    "hoodie":  BRAIN_DIR / "mvk_hoo_819045_img1_1777473591740.png",
    "calca":   BRAIN_DIR / "mvk_cal_708934_img1_1777473692512.png",
    "compressao": BRAIN_DIR / "mvk_cam_697823_img1_1777473764142.png",
    "windbreaker": BRAIN_DIR / "mvk_jaq_586712_img1_1777473827141.png",
}

# Fallback por tipo quando nao ha especifico
FALLBACK_POR_TIPO = {
    "camisa": "camisa",
    "jaqueta": "jaqueta",
    "hoodie": "hoodie",
    "calca": "calca",
}

# Mapeamento SKU -> chave da imagem
SKU_IMAGEM = {
    "MVK-CAM-920145": "camisa",
    "MVK-JAQ-830571": "jaqueta",
    "MVK-HOO-819045": "hoodie",
    "MVK-CAL-708934": "calca",
    "MVK-CAM-697823": "compressao",
    "MVK-JAQ-586712": "windbreaker",
    # Os restantes reusam pelo tipo
    "MVK-HOO-475601": "hoodie",
    "MVK-CAL-364590": "calca",
    "MVK-CAM-253479": "camisa",
    "MVK-CAM-142368": "camisa",
}


class Command(BaseCommand):
    help = "Vincula imagens geradas aos produtos MVK no banco de dados."

    def handle(self, *args, **options):
        SEP = "=" * 60
        self.stdout.write(self.style.MIGRATE_HEADING("\n" + SEP))
        self.stdout.write(self.style.MIGRATE_HEADING("  MAVERICK -- VINCULANDO IMAGENS AOS PRODUTOS"))
        self.stdout.write(self.style.MIGRATE_HEADING(SEP + "\n"))

        pasta_produtos = Path(settings.MEDIA_ROOT) / "produtos"
        pasta_produtos.mkdir(parents=True, exist_ok=True)

        produtos = Produto.objects.filter(sku__startswith="MVK-")
        self.stdout.write(f"Produtos MVK encontrados: {produtos.count()}\n")

        atualizados = 0
        erros = 0

        for produto in produtos:
            chave = SKU_IMAGEM.get(produto.sku)
            if not chave:
                chave = FALLBACK_POR_TIPO.get(produto.tipo, "camisa")

            img_src = IMAGENS_GERADAS.get(chave)
            if not img_src or not img_src.exists():
                self.stdout.write(self.style.WARNING(f"  [WARN] Imagem nao encontrada para {produto.sku}"))
                erros += 1
                continue

            # Nome do arquivo destino
            nome_dest = f"{produto.sku.lower()}-img1.png"

            try:
                with open(img_src, "rb") as f:
                    produto.image.save(nome_dest, File(f), save=True)

                # Atualiza color_images com o path correto
                color_images = {}
                for cor in produto.colors_available.split(","):
                    cor = cor.strip()
                    if cor:
                        color_images[cor] = produto.image.url
                produto.color_images = color_images
                produto.save(update_fields=["color_images"])

                self.stdout.write(self.style.SUCCESS(
                    f"  [OK] {produto.sku} -> {produto.image.name}"
                ))
                atualizados += 1

            except Exception as exc:
                self.stdout.write(self.style.ERROR(f"  [ERR] {produto.sku}: {exc}"))
                erros += 1

        self.stdout.write(self.style.MIGRATE_HEADING("\n" + SEP))
        self.stdout.write(f"\n  Atualizados : {atualizados}")
        self.stdout.write(f"  Erros       : {erros}")
        self.stdout.write(self.style.MIGRATE_HEADING(SEP + "\n"))
        self.stdout.write(self.style.SUCCESS("Imagens vinculadas com sucesso!\n"))
