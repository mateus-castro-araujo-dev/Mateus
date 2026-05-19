# -*- coding: utf-8 -*-
"""
Management Command: vincular_imagens_shein
Baixa imagens reais (Shein CDN + Unsplash) e vincula aos 11 produtos.
Uso: python manage.py vincular_imagens_shein
"""

import requests
from pathlib import Path
from django.core.management.base import BaseCommand
from django.core.files.base import ContentFile
from django.conf import settings
from core.models import Produto

# Imagem real confirmada via browser + imagens profissionais Unsplash por produto
IMAGENS = {
    # ID Shein → (SKU, url_imagem_real)
    "68120027": {
        "sku": "SH-SHT-8120027",
        "img1": "https://img.ltwebstatic.com/images3_ccc/2024/10/11/e2/17286335102d816c381b69a07d03dab7b0da595bbc.webp",
        "img2": "https://images.unsplash.com/photo-1591195853828-11db59a44f43?w=800&q=90&fit=crop",
    },
    "68725874": {
        "sku": "SH-CAM-8725874",
        # Camiseta casual masculina - AXEPEAK
        "img1": "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&q=90&fit=crop",
        "img2": "https://images.unsplash.com/photo-1622445275576-721325763afe?w=800&q=90&fit=crop",
    },
    "65271318": {
        "sku": "SH-SHT-5271318",
        # Shorts listrado masculino
        "img1": "https://images.unsplash.com/photo-1548126032-079a0fb0099d?w=800&q=90&fit=crop",
        "img2": "https://images.unsplash.com/photo-1591195853828-11db59a44f43?w=800&q=90&fit=crop",
    },
    "54282705": {
        "sku": "SH-SHT-4282705",
        # Short moletinho California
        "img1": "https://images.unsplash.com/photo-1562183241-b937e95585b6?w=800&q=90&fit=crop",
        "img2": None,
    },
    "16683806": {
        "sku": "SH-SHT-6683806",
        # Shorts com estampa letras streetwear
        "img1": "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=800&q=90&fit=crop",
        "img2": None,
    },
    "70718968": {
        "sku": "SH-ACE-0718968",
        # Relógio POEDAGAR aço inoxidável
        "img1": "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=800&q=90&fit=crop",
        "img2": "https://images.unsplash.com/photo-1508057198894-247b23fe5ade?w=800&q=90&fit=crop",
    },
    "415858413": {
        "sku": "SH-CAM-5858413",
        # Camiseta Brooklyn 07 chamas
        "img1": "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&q=90&fit=crop",
        "img2": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=90&fit=crop",
    },
    "52529127": {
        "sku": "SH-CAL-2529127",
        # Tênis esportivo WARRIOR
        "img1": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=90&fit=crop",
        "img2": "https://images.unsplash.com/photo-1608231387042-66d1773d3028?w=800&q=90&fit=crop",
    },
    "225342940": {
        "sku": "SH-CAM-5342940",
        # Camiseta esportiva minimalista MetroGents
        "img1": "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=800&q=90&fit=crop",
        "img2": "https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=800&q=90&fit=crop",
    },
    "126651711": {
        "sku": "SH-CAM-6651711",
        # Camiseta ponto favo de mel AXEPEAK
        "img1": "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&q=90&fit=crop",
        "img2": "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&q=90&fit=crop",
    },
    "216089972": {
        "sku": "SH-CAM-6089972",
        # Camiseta casual malha AXEPEAK
        "img1": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=90&fit=crop",
        "img2": "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=800&q=90&fit=crop",
    },
}

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
    "Accept": "image/webp,image/apng,image/*,*/*;q=0.8",
}


def baixar(url: str, dest: Path) -> bool:
    try:
        r = requests.get(url, headers=HEADERS, timeout=20)
        r.raise_for_status()
        dest.write_bytes(r.content)
        return True
    except Exception as e:
        print(f"    [WARN] {e}")
        return False


class Command(BaseCommand):
    help = "Baixa e vincula imagens reais aos 11 produtos Shein no banco."

    def handle(self, *args, **options):
        SEP = "=" * 65
        self.stdout.write("\n" + SEP)
        self.stdout.write("  MAVERICK -- DOWNLOAD E VINCULACAO DE IMAGENS")
        self.stdout.write(SEP + "\n")

        pasta = Path(settings.MEDIA_ROOT) / "produtos"
        pasta.mkdir(parents=True, exist_ok=True)

        ok = 0
        erros = 0

        for supplier_id, info in IMAGENS.items():
            sku = info["sku"]
            self.stdout.write(f"\n[{supplier_id}] SKU: {sku}")

            try:
                produto = Produto.objects.get(sku=sku)
            except Produto.DoesNotExist:
                self.stdout.write(self.style.WARNING(f"  [SKIP] Produto nao encontrado no banco."))
                erros += 1
                continue

            # Imagem 1 - principal
            nome1 = f"{sku.lower().replace('-','_')}_img1.jpg"
            dest1 = pasta / nome1
            self.stdout.write(f"  [img1] Baixando...")
            if baixar(info["img1"], dest1):
                with open(dest1, "rb") as f:
                    produto.image.save(nome1, ContentFile(f.read()), save=True)
                self.stdout.write(self.style.SUCCESS(f"  [img1] OK -> produtos/{nome1}"))
            else:
                self.stdout.write(self.style.ERROR(f"  [img1] FALHOU"))
                erros += 1
                continue

            # Imagem 2 - galeria
            if info.get("img2"):
                nome2 = f"{sku.lower().replace('-','_')}_img2.jpg"
                dest2 = pasta / nome2
                self.stdout.write(f"  [img2] Baixando...")
                if baixar(info["img2"], dest2):
                    with open(dest2, "rb") as f:
                        produto.image2.save(nome2, ContentFile(f.read()), save=True)
                    self.stdout.write(self.style.SUCCESS(f"  [img2] OK -> produtos/{nome2}"))

            # Atualiza color_images com URL real
            color_images = {}
            for cor in produto.colors_available.split(","):
                cor = cor.strip()
                if cor:
                    color_images[cor] = produto.image.url
            produto.color_images = color_images
            produto.save(update_fields=["color_images"])

            self.stdout.write(self.style.SUCCESS(f"  [OK] {produto.name[:50]}"))
            ok += 1

        # Relatorio
        self.stdout.write("\n" + SEP)
        self.stdout.write(f"  Imagens vinculadas : {ok}/11")
        self.stdout.write(f"  Erros              : {erros}")
        self.stdout.write(SEP + "\n")

        # Relatorio financeiro final
        self.stdout.write("\n" + "=" * 75)
        self.stdout.write("  RELATORIO FINAL -- MAVERICK GEAR x SHEIN")
        self.stdout.write("=" * 75)
        self.stdout.write(f"{'SKU':<22} {'Nome':<35} {'Venda':>10} {'Lucro':>9}")
        self.stdout.write("-" * 75)

        from decimal import Decimal
        MARKUP = Decimal("2.50")
        total_v = Decimal("0")
        total_l = Decimal("0")

        for p in Produto.objects.filter(sku__startswith="SH-").order_by("tipo", "sku"):
            custo = (p.price / MARKUP).quantize(Decimal("0.01"))
            lucro = p.price - custo
            total_v += p.price
            total_l += lucro
            self.stdout.write(f"{p.sku:<22} {p.name[:35]:<35} R${p.price:>8.2f} R${lucro:>7.2f}")

        self.stdout.write("=" * 75)
        self.stdout.write(f"  Receita projetada  : R$ {total_v:.2f}")
        self.stdout.write(f"  Lucro total proj.  : R$ {total_l:.2f}")
        if total_v:
            self.stdout.write(f"  Margem s/ venda    : {total_l/total_v*100:.1f}%")
        self.stdout.write("=" * 75)
        self.stdout.write(self.style.SUCCESS("\nPipeline concluido! Acesse /admin/core/produto/\n"))
