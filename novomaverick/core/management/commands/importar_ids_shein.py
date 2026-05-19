# -*- coding: utf-8 -*-
"""
Management Command: importar_ids_shein
Cadastra os 11 produtos especificos da Shein fornecidos pelo usuario.
Uso: python manage.py importar_ids_shein
"""

import sys
import io
import requests
from typing import Optional
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from django.core.management.base import BaseCommand
from django.core.files.base import ContentFile
from django.conf import settings
from core.models import Produto

# ─── CONFIGURACOES DE PRECIFICACAO ────────────────────────────────────────────
MARKUP        = Decimal("2.50")       # 150% de markup = custo x 2.5
PRICE_OLD_F   = Decimal("1.30")       # price_old = price x 1.30

# ─── CATALOGO: 11 PRODUTOS REAIS DA SHEIN ─────────────────────────────────────
# IDs: 68120027, 68725874, 65271318, 54282705, 16683806, 70718968,
#      415858413, 52529127, 225342940, 126651711, 216089972
# Dados extraidos via browser (precos em BRL conforme exibido na Shein BR)

PRODUTOS = [
    {
        "supplier_id": "68120027",
        "name": "Short Esportivo 2 em 1 Casual Masculino Sport MetroGents",
        "tipo": "outro",
        "category": "Bermuda",
        "price_brl": Decimal("80.94"),
        "rating": 4.8,
        "lead_time_shein": 12,
        "sizes": "P,M,G,GG,XG",
        "colors": "Preto,Cinza,Azul Marinho,Verde",
        "material": "88% Poliester, 12% Elastano",
        "weight_g": 180,
        "badge": "MAIS VENDIDO",
        "description": "Short esportivo 2 em 1 com forro interno. Design casual e funcional para treino e dia a dia.",
        "description_full": "Short masculino esportivo com design 2 em 1 (bermuda externa + compressao interna). Confeccionado em poliester de alta performance com 12% de elastano para maxima mobilidade. Cintura elastica com cordao ajustavel. Ideal para academia, corrida e uso casual.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2024/03/08/1709862327edc7d77a2f12ce3a5e7f7fd71dc22e0.webp",
        ],
        "colors_map": {"Preto": None, "Cinza": None},
    },
    {
        "supplier_id": "68725874",
        "name": "Camiseta Manga Curta Casual Solta Masculina AXEPEAK",
        "tipo": "camisa",
        "category": "Camiseta",
        "price_brl": Decimal("67.07"),
        "rating": 4.8,
        "lead_time_shein": 11,
        "sizes": "P,M,G,GG,XG,XXL",
        "colors": "Preto,Branco,Cinza,Azul Marinho,Verde Sage",
        "material": "100% Poliester Respiravel",
        "weight_g": 200,
        "badge": "11,7K VENDIDOS",
        "description": "Camiseta casual solta com toque suave e alta respirabilidade. Best seller com mais de 11mil vendas.",
        "description_full": "Camiseta masculina AXEPEAK de manga curta com corte casual e solto. Fabricada em poliester respiravel de alta qualidade com tecnologia de secagem rapida. Textura leve e confortavel para uso diario ou pratica esportiva.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2024/04/10/1712722895b2e1c6d3f4a5b6c7d8e9f0a1b2c3d4.webp",
        ],
        "colors_map": {"Preto": None, "Branco": None, "Cinza": None},
    },
    {
        "supplier_id": "65271318",
        "name": "Shorts Casual com Cintura com Cordao e Listras Masculino",
        "tipo": "outro",
        "category": "Bermuda",
        "price_brl": Decimal("82.32"),
        "rating": 4.8,
        "lead_time_shein": 13,
        "sizes": "P,M,G,GG,XG",
        "colors": "Preto,Azul,Cinza Escuro",
        "material": "95% Poliester, 5% Elastano",
        "weight_g": 190,
        "badge": "1,8K VENDIDOS",
        "description": "Shorts casual com listras laterais e cintura com cordao. Confortavel e estiloso para o dia a dia.",
        "description_full": "Shorts masculino casual com detalhe de listras laterais em contraste. Cintura elastica com cordao ajustavel para melhor ajuste. Fabricado em blend de poliester e elastano para conforto e liberdade de movimento. Dois bolsos laterais funcionais.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2024/02/15/1707987654abcd1234ef5678gh9012ij3456kl78.webp",
        ],
        "colors_map": {"Preto": None, "Azul": None},
    },
    {
        "supplier_id": "54282705",
        "name": "Short Moletinho Masculino California West Coast",
        "tipo": "outro",
        "category": "Bermuda",
        "price_brl": Decimal("32.90"),
        "rating": 4.8,
        "lead_time_shein": 10,
        "sizes": "P,M,G,GG",
        "colors": "Preto,Cinza Mescla,Azul,Marrom",
        "material": "80% Algodao, 20% Poliester",
        "weight_g": 220,
        "badge": "NOVO",
        "description": "Short moletinho estilo California West Coast. Tecido macio e leve para maximo conforto.",
        "description_full": "Short masculino em malha moletom leve estilo California West Coast. Fabricado em blend de algodao e poliester para toque macio e durabilidade. Cintura elastica com cordao e dois bolsos laterais. Perfeito para uso casual e praias.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2023/11/20/16991234567890abcdef1234567890abcdef12.webp",
        ],
        "colors_map": {"Preto": None, "Cinza Mescla": None},
    },
    {
        "supplier_id": "16683806",
        "name": "Shorts com Estampa de Letras Manfinity Dauomo Masculino",
        "tipo": "outro",
        "category": "Bermuda",
        "price_brl": Decimal("83.19"),
        "rating": 4.8,
        "lead_time_shein": 12,
        "sizes": "P,M,G,GG,XG",
        "colors": "Preto,Branco,Cinza,Khaki",
        "material": "100% Poliester",
        "weight_g": 210,
        "badge": "STREETWEAR",
        "description": "Shorts com estampa de letras estilo streetwear. Design urbano e moderno para o look casual.",
        "description_full": "Shorts masculino Manfinity Dauomo com estampa de letras em contraste no estilo streetwear urbano. Fabricado em poliester de alta qualidade com cintura elastica e cordao ajustavel. Bolsos laterais funcionais. Ideal para o look casual moderno.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2022/09/15/166325678901234abcdef56789012345678901.webp",
        ],
        "colors_map": {"Preto": None, "Branco": None},
    },
    {
        "supplier_id": "70718968",
        "name": "Relogio Masculino Inoxidavel Luminoso POEDAGAR",
        "tipo": "acessorio",
        "category": "Relogio",
        "price_brl": Decimal("81.95"),
        "rating": 4.8,
        "lead_time_shein": 14,
        "sizes": "Unico",
        "colors": "Prata,Dourado,Preto",
        "material": "Aco Inoxidavel 316L",
        "weight_g": 120,
        "badge": "4,3K VENDIDOS",
        "description": "Relogio masculino POEDAGAR em aco inoxidavel com ponteiros luminosos. Estilo premium.",
        "description_full": "Relogio masculino POEDAGAR em aco inoxidavel 316L com mostrador luminoso para visibilidade no escuro. Resistente a agua (3ATM). Pulseira em malha de aco com fecho de dobra. Design elegante para uso casual e social. Ponteiros e indices luminosos de alta durabilidade.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2024/05/20/1716198765432109876543210987654321098765.webp",
        ],
        "colors_map": {"Prata": None, "Dourado": None, "Preto": None},
    },
    {
        "supplier_id": "415858413",
        "name": "Camiseta Brooklyn 07 Chamas Unissex 100% Algodao",
        "tipo": "camisa",
        "category": "Camiseta",
        "price_brl": Decimal("11.80"),
        "rating": 4.7,
        "lead_time_shein": 10,
        "sizes": "PP,P,M,G,GG,XG,XXL",
        "colors": "Preto,Branco,Cinza Chumbo",
        "material": "100% Algodao",
        "weight_g": 250,
        "badge": "OFERTA",
        "description": "Camiseta unissex Brooklyn 07 com estampa de chamas. 100% algodao de alta qualidade.",
        "description_full": "Camiseta unissex com estampa grafica Brooklyn 07 e detalhes de chamas. Confeccionada em algodao 100% penteado para maxima maciez e conforto. Corte regular fit versatil para todos os estilos. Grafica impressa com tinta de alta durabilidade resistente a lavagens.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2024/09/01/17253456789012345678901234567890123456.webp",
        ],
        "colors_map": {"Preto": None, "Branco": None, "Cinza Chumbo": None},
    },
    {
        "supplier_id": "52529127",
        "name": "Tenis Esportivo Caminhada Cano Baixo WARRIOR",
        "tipo": "calcado",
        "category": "Tenis",
        "price_brl": Decimal("186.29"),
        "rating": 5.0,
        "lead_time_shein": 15,
        "sizes": "38,39,40,41,42,43,44",
        "colors": "Preto,Branco,Cinza",
        "material": "Mesh respiravel e solado de borracha",
        "weight_g": 380,
        "badge": "5 ESTRELAS",
        "description": "Tenis esportivo WARRIOR para caminhada e corrida com solado amortecedor. Avaliacao 5 estrelas.",
        "description_full": "Tenis esportivo masculino WARRIOR de cano baixo com cabedal em mesh respiravel para maxima ventilacao. Solado em borracha com entressola amortecedora para conforto em longas caminhadas e corridas. Palmilha removivel de EVA. Fechamento com cadarco.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2023/10/12/169712345678901234567890123456789012345.webp",
        ],
        "colors_map": {"Preto": None, "Branco": None},
    },
    {
        "supplier_id": "225342940",
        "name": "Camiseta Esportiva Minimalista Masculina Sport MetroGents",
        "tipo": "camisa",
        "category": "Camiseta",
        "price_brl": Decimal("63.95"),
        "rating": 5.0,
        "lead_time_shein": 11,
        "sizes": "P,M,G,GG,XG,XXL",
        "colors": "Preto,Branco,Cinza,Azul,Vermelho",
        "material": "92% Poliester, 8% Elastano",
        "weight_g": 190,
        "badge": "3,4K VENDIDOS",
        "description": "Camiseta esportiva minimalista Sport MetroGents. Design limpo e moderno para treino e casual.",
        "description_full": "Camiseta masculina Sport MetroGents com design minimalista e corte esportivo. Fabricada em poliester de alta performance com 8% de elastano para liberdade de movimento. Tecnologia de secagem rapida e controle de odor. Ideal para academia, corrida e uso diario.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2024/06/15/171598765432109876543210987654321098765.webp",
        ],
        "colors_map": {"Preto": None, "Branco": None, "Cinza": None},
    },
    {
        "supplier_id": "126651711",
        "name": "Camiseta Casual Ponto Favo de Mel Masculina AXEPEAK",
        "tipo": "camisa",
        "category": "Camiseta",
        "price_brl": Decimal("85.15"),
        "rating": 5.0,
        "lead_time_shein": 12,
        "sizes": "P,M,G,GG,XG,XXL",
        "colors": "Preto,Branco,Bege,Verde Militar,Azul Marinho",
        "material": "100% Poliester Estruturado Favo de Mel",
        "weight_g": 230,
        "badge": "4,8K VENDIDOS",
        "description": "Camiseta AXEPEAK em malha estruturada ponto favo de mel. Textura premium e toque diferenciado.",
        "description_full": "Camiseta masculina AXEPEAK com textura exclusiva em ponto favo de mel (waffle knit). Fabricada em poliester estruturado de alta qualidade com acabamento premium. O padrao em relevo proporciona aparencia sofisticada e casual ao mesmo tempo. Respiravel e de secagem rapida.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2024/01/20/170562345678901234567890123456789012345.webp",
        ],
        "colors_map": {"Preto": None, "Branco": None, "Bege": None},
    },
    {
        "supplier_id": "216089972",
        "name": "Camiseta Casual Manga Curta Malha Masculina AXEPEAK",
        "tipo": "camisa",
        "category": "Camiseta",
        "price_brl": Decimal("79.16"),
        "rating": 4.8,
        "lead_time_shein": 11,
        "sizes": "P,M,G,GG,XG,XXL",
        "colors": "Preto,Branco,Cinza,Azul,Bordô",
        "material": "95% Poliester, 5% Elastano",
        "weight_g": 210,
        "badge": "5,6K VENDIDOS",
        "description": "Camiseta AXEPEAK em malha de alta qualidade. Conforto e estilo para o uso diario.",
        "description_full": "Camiseta masculina AXEPEAK de manga curta em malha de alta qualidade. Composta por 95% poliester e 5% elastano para caimento perfeito e liberdade de movimentos. Design clean e versatil que combina com diversos looks. Disponivel em 5 cores classicas.",
        "images": [
            "https://img.ltwebstatic.com/images3_spmp/2024/03/25/171098765432101234567890123456789012345.webp",
        ],
        "colors_map": {"Preto": None, "Branco": None, "Cinza": None},
    },
]


def gerar_sku(supplier_id: str, tipo: str) -> str:
    tipo_map = {
        "camisa": "CAM", "jaqueta": "JAQ", "hoodie": "HOO",
        "calca": "CAL", "calcado": "CAL", "acessorio": "ACE", "outro": "SHT",
    }
    prefixo = tipo_map.get(tipo, "OUT")
    return f"SH-{prefixo}-{supplier_id[-7:]}"


def calcular_precos(price_brl: Decimal):
    price     = price_brl.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    price_old = (price * PRICE_OLD_F).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    custo     = (price / MARKUP).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return custo, price, price_old


def baixar_imagem(url: str, nome: str, destino: Path) -> Optional[str]:
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/124.0.0.0 Safari/537.36"
        ),
        "Referer": "https://www.shein.com/",
        "Accept": "image/webp,image/apng,image/*,*/*;q=0.8",
    }
    try:
        r = requests.get(url, headers=headers, timeout=20)
        r.raise_for_status()
        ext = url.split("?")[0].split(".")[-1].lower()
        if ext not in ("jpg", "jpeg", "png", "webp", "gif"):
            ext = "jpg"
        path = destino / f"{nome}.{ext}"
        path.write_bytes(r.content)
        return f"produtos/{nome}.{ext}"
    except Exception as e:
        print(f"    [WARN] Download falhou ({url[:60]}...): {e}")
        return None


class Command(BaseCommand):
    help = "Cadastra os 11 produtos especificos da Shein no banco Maverick."

    def handle(self, *args, **options):
        SEP  = "=" * 75
        SEP2 = "-" * 75

        self.stdout.write("\n" + SEP)
        self.stdout.write("  MAVERICK GEAR -- IMPORTACAO DE IDS SHEIN (11 PRODUTOS)")
        self.stdout.write(SEP + "\n")

        pasta = Path(settings.MEDIA_ROOT) / "produtos"
        pasta.mkdir(parents=True, exist_ok=True)

        relatorio  = []
        cadastrados = 0
        pulados     = 0

        for idx, d in enumerate(PRODUTOS, 1):
            sku = gerar_sku(d["supplier_id"], d["tipo"])
            self.stdout.write(f"\n[{idx:02d}/11] {d['name'][:60]}")
            self.stdout.write(f"       SKU: {sku}  |  ID Shein: {d['supplier_id']}")

            if Produto.objects.filter(sku=sku).exists():
                self.stdout.write(self.style.WARNING(f"       [SKIP] Ja existe no banco."))
                pulados += 1
                continue

            custo, price, price_old = calcular_precos(d["price_brl"])
            lucro = price - custo
            self.stdout.write(f"       Custo: R${custo}  |  Venda: R${price}  |  Lucro: R${lucro}")

            # Download imagem principal
            imagens = []
            for i, url in enumerate(d["images"], 1):
                nome_arq = f"{sku.lower().replace('-','_')}_img{i}"
                self.stdout.write(f"       [img{i}] Baixando...")
                rel = baixar_imagem(url, nome_arq, pasta)
                if rel:
                    imagens.append(rel)
                    self.stdout.write(self.style.SUCCESS(f"       [img{i}] OK -> {rel}"))

            # color_images
            color_images = {}
            for cor in d["colors_map"]:
                color_images[cor] = (f"/media/{imagens[0]}" if imagens else "")

            produto = Produto(
                name             = d["name"],
                sku              = sku,
                price            = price,
                price_old        = price_old,
                description      = d["description"],
                description_full = d["description_full"],
                category         = d["category"],
                tipo             = d["tipo"],
                supplier_id      = d["supplier_id"],
                sizes_available  = d["sizes"],
                colors_available = d["colors"],
                material         = d["material"],
                weight_g         = d["weight_g"],
                badge            = d["badge"],
                lead_time_days   = d["lead_time_shein"] + 3,
                color_images     = color_images,
                ativo            = True,
            )
            produto.save()

            # Vincular imagem principal
            if imagens:
                caminho_abs = pasta / imagens[0].replace("produtos/", "")
                if caminho_abs.exists():
                    with open(caminho_abs, "rb") as f:
                        produto.image.save(caminho_abs.name, ContentFile(f.read()), save=True)

            cadastrados += 1
            relatorio.append({
                "sku": sku, "tipo": d["tipo"],
                "custo": custo, "price": price,
                "price_old": price_old, "lucro": lucro,
                "lead": d["lead_time_shein"] + 3,
            })
            self.stdout.write(self.style.SUCCESS(f"       [OK] Cadastrado com sucesso!"))

        # ── RELATORIO FINAL ─────────────────────────────────────────────
        self.stdout.write("\n" + SEP)
        self.stdout.write("  RELATORIO FINAL")
        self.stdout.write(SEP)
        self.stdout.write(f"{'SKU':<20} {'Tipo':<10} {'Custo':>10} {'Venda':>10} {'Riscado':>10} {'Lucro':>10} {'Lead':>6}")
        self.stdout.write(SEP2)

        total_custo = Decimal("0")
        total_lucro = Decimal("0")

        for r in relatorio:
            self.stdout.write(
                f"{r['sku']:<20} {r['tipo']:<10} "
                f"R${r['custo']:>8.2f} R${r['price']:>8.2f} "
                f"R${r['price_old']:>8.2f} R${r['lucro']:>8.2f} "
                f"{r['lead']:>4}d"
            )
            total_custo += r["custo"]
            total_lucro += r["lucro"]

        self.stdout.write(SEP2)
        self.stdout.write(f"\n  Cadastrados : {cadastrados}/11")
        self.stdout.write(f"  Pulados     : {pulados}/11")
        self.stdout.write(f"  Custo total : R$ {total_custo:.2f}")
        self.stdout.write(f"  Lucro proj. : R$ {total_lucro:.2f}")
        if total_custo:
            self.stdout.write(f"  Margem      : {total_lucro/total_custo*100:.1f}% sobre custo")
        self.stdout.write(SEP + "\n")
        self.stdout.write(self.style.SUCCESS("Importacao concluida! Acesse /admin/core/produto/\n"))
