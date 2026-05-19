#!/usr/bin/env python3
"""
╔══════════════════════════════════════════════════════════════════════════════╗
║              MAVERICK GEAR — IMPORTADOR DE PRODUTOS SHEIN                  ║
║                                                                              ║
║  Extrai dados completos de produtos da Shein por ID ou URL e cadastra        ║
║  automaticamente no banco Django com margem de lucro configurável.           ║
║                                                                              ║
║  COMO USAR:                                                                  ║
║                                                                              ║
║  1. Coloque este arquivo na raiz do seu projeto Django (junto ao manage.py) ║
║  2. Instale as dependências:                                                 ║
║       pip install requests beautifulsoup4 pillow cloudscraper python-slugify ║
║  3. Execute:                                                                 ║
║       python shein_importer.py 9603936 4567890 1234567                      ║
║                                                                              ║
║  Também aceita URLs completas:                                               ║
║       python shein_importer.py https://br.shein.com/produto-9603936.html    ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
"""

import os
import sys
import re
import json
import time
import random
import hashlib
import logging
import argparse
import urllib.parse
from pathlib import Path
from io import BytesIO
from decimal import Decimal, ROUND_UP

# ── Configura Django antes de qualquer import dos models ─────────────────────
BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

import django
django.setup()

# ── Agora podemos importar os models ─────────────────────────────────────────
from django.core.files.base import ContentFile
from core.models import Produto, TIPO_CHOICES

# ── Dependências externas ─────────────────────────────────────────────────────
try:
    import cloudscraper
    from bs4 import BeautifulSoup
    from PIL import Image
    from slugify import slugify
    import requests
except ImportError as e:
    print(f"\n❌  Dependência faltando: {e}")
    print("    Execute: pip install requests beautifulsoup4 pillow cloudscraper python-slugify")
    sys.exit(1)

# ═════════════════════════════════════════════════════════════════════════════
# CONFIGURAÇÕES — edite conforme necessário
# ═════════════════════════════════════════════════════════════════════════════

MARGEM_LUCRO      = Decimal('20.00')   # R$ de lucro por peça
ARREDONDAR_PARA   = Decimal('0.90')    # Arredonda para .90 centavos (ex: R$49,90)
BADGE_DESCONTO    = True               # Mostra badge "−X%" comparando com o preço antigo (original Shein)
CATEGORIA_PADRAO  = "Shein"
DELAY_ENTRE_ITENS = (3, 7)            # segundos aleatórios entre requisições (evita ban)
SALVAR_IMAGENS    = True               # Faz download e salva as imagens no Django media
MAX_IMAGENS       = 5                  # Máximo de imagens por produto (model tem image..image5)

# Mapeamento de palavras-chave no nome/categoria → tipo do produto
TIPO_MAP = {
    'camisa':   'camisa', 'camiseta':  'camisa', 'blusa':     'camisa',
    'top':      'camisa', 'regata':    'camisa', 'polo':      'camisa',
    'jaqueta':  'jaqueta','casaco':    'jaqueta','sobretudo': 'jaqueta',
    'blazer':   'jaqueta','colete':    'jaqueta',
    'calça':    'calca',  'calca':     'calca',  'shorts':    'calca',
    'bermuda':  'calca',  'saia':      'calca',
    'hoodie':   'hoodie', 'moletom':   'hoodie', 'sweat':     'hoodie',
    'tênis':    'calcado','sapato':    'calcado','sandália':  'calcado',
    'bota':     'calcado','chinelo':   'calcado','sneaker':   'calcado',
    'mochila':  'acessorio','bolsa':   'acessorio','cinto':   'acessorio',
    'carteira': 'acessorio','óculos':  'acessorio','boné':    'acessorio',
    'relógio':  'acessorio','pulseira':'acessorio','colar':   'acessorio',
}

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s  %(levelname)-8s  %(message)s',
    datefmt='%H:%M:%S',
)
log = logging.getLogger('shein_importer')

# ═════════════════════════════════════════════════════════════════════════════
# SCRAPER
# ═════════════════════════════════════════════════════════════════════════════

class SheinScraper:
    """
    Extrai dados de produtos da Shein Brasil via API interna e scraping HTML.

    Estratégia de múltiplas camadas:
      1. API JSON interna da Shein (mais rápida, dados estruturados)
      2. Scraping da página HTML (fallback)
      3. Modo manual interativo (se ambos falharem)
    """

    BASE_URL  = "https://br.shein.com"
    API_BASE  = "https://br.shein.com/api"

    # Endpoints da API interna da Shein (descobertos via DevTools)
    ENDPOINTS = [
        "/productInfo/detail",
        "/goods/goodsDetail",
    ]

    def __init__(self):
        self.session = cloudscraper.create_scraper(
            browser={
                'browser':  'chrome',
                'platform': 'windows',
                'mobile':   False,
            },
            delay=10,
        )
        self.session.headers.update({
            'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
            'Referer':         self.BASE_URL + '/',
            'Origin':          self.BASE_URL,
        })
        # Cookie de localização Brasil
        self.session.cookies.set('site_global_currency', 'BRL', domain='.shein.com')
        self.session.cookies.set('cookiesCountry',       'BR',  domain='.shein.com')

    # ── extração do ID ────────────────────────────────────────────────────────

    @staticmethod
    def extract_id(value: str) -> str:
        """Extrai o goods_id de uma URL ou string numérica."""
        value = value.strip()
        if value.isdigit():
            return value
        # Padrões de URL Shein:
        #   /product-p-XXXXXXX.html
        #   /produto-XXXXXXX.html
        #   ?goods_id=XXXXXXX
        patterns = [
            r'goods_id[=:](\d+)',
            r'-p-(\d+)',
            r'produto-(\d+)',
            r'product-(\d+)',
            r'/(\d{6,})',
        ]
        for pat in patterns:
            m = re.search(pat, value)
            if m:
                return m.group(1)
        raise ValueError(f"Não foi possível extrair um goods_id de: {value!r}")

    # ── API interna Shein ──────────────────────────────────────────────────────

    def _api_request(self, goods_id: str) -> dict | None:
        """Tenta extrair dados via API JSON interna da Shein."""
        params_variants = [
            {'goods_id': goods_id, 'currency': 'BRL', 'lang': 'pt', 'site': 'br'},
            {'goodsId':  goods_id, 'currency': 'BRL', 'lang': 'pt'},
            {'id':       goods_id, 'currency': 'BRL'},
        ]
        for endpoint in self.ENDPOINTS:
            for params in params_variants:
                url = self.API_BASE + endpoint
                try:
                    r = self.session.get(url, params=params, timeout=20)
                    if r.status_code == 200:
                        data = r.json()
                        if data.get('code') == '0' or 'info' in data:
                            log.info(f"  ✓ API {endpoint} respondeu com sucesso")
                            return data
                except Exception:
                    pass
        return None

    # ── Scraping HTML ──────────────────────────────────────────────────────────

    def _html_request(self, goods_id: str) -> dict | None:
        """Extrai dados do HTML da página do produto."""
        urls_to_try = [
            f"{self.BASE_URL}/produto-p-{goods_id}.html",
            f"{self.BASE_URL}/p-{goods_id}.html",
            f"{self.BASE_URL}/product/index.html?goods_id={goods_id}",
        ]

        for url in urls_to_try:
            try:
                r = self.session.get(url, timeout=25)
                if r.status_code != 200:
                    continue

                soup = BeautifulSoup(r.text, 'html.parser')

                # Shein injeta os dados do produto num script JSON
                # Procura por window.gbRawData, __INITIAL_STATE__, etc.
                script_patterns = [
                    r'window\.gbRawData\s*=\s*(\{.+?\})(?:;|\s*\n)',
                    r'window\.__INITIAL_STATE__\s*=\s*(\{.+?\})(?:;|\s*\n)',
                    r'"productIntroData"\s*:\s*(\{.+?\})\s*[,}]',
                    r'var\s+GB_cssRight\s*=.*?;\s*var\s+gbCommonInfo\s*=\s*(\{.+?\});',
                ]

                for pat in script_patterns:
                    for script in soup.find_all('script'):
                        if not script.string:
                            continue
                        m = re.search(pat, script.string, re.DOTALL)
                        if m:
                            try:
                                data = json.loads(m.group(1))
                                if data:
                                    log.info(f"  ✓ HTML scraping encontrou dados JSON")
                                    return {'_from_html': True, '_raw': data, '_soup': soup, '_url': url}
                            except json.JSONDecodeError:
                                pass

                # Fallback: extrai dados diretamente do HTML
                return self._parse_html_fallback(soup, goods_id, url)

            except Exception as e:
                log.debug(f"  HTML request falhou para {url}: {e}")
                continue

        return None

    def _parse_html_fallback(self, soup: 'BeautifulSoup', goods_id: str, url: str) -> dict:
        """Parser de último recurso que lê elementos HTML diretamente."""
        data = {'_from_html_direct': True, '_url': url}

        # Nome do produto
        for sel in ['h1.product-intro__head-name', 'h1.goods-name', 'h1', '[itemprop="name"]']:
            el = soup.select_one(sel)
            if el:
                data['name'] = el.get_text(strip=True)
                break

        # Preço
        for sel in ['.product-intro__head-price .from', '.price-current', '[itemprop="price"]',
                    '.original-price', '.ProductPrice']:
            el = soup.select_one(sel)
            if el:
                price_text = el.get_text(strip=True)
                price_num  = re.sub(r'[^\d,.]', '', price_text).replace(',', '.')
                try:
                    data['price'] = float(price_num)
                except ValueError:
                    pass
                break

        # Preço antigo (riscado)
        for sel in ['.product-intro__head-price .del-price', '.price-del', '.original-price-crossed']:
            el = soup.select_one(sel)
            if el:
                old_text = el.get_text(strip=True)
                old_num  = re.sub(r'[^\d,.]', '', old_text).replace(',', '.')
                try:
                    data['price_old'] = float(old_num)
                except ValueError:
                    pass
                break

        # Imagens
        imgs = []
        for el in soup.select('.product-intro__thumbs-item img, .swiper-slide img, [data-src]'):
            src = el.get('data-src') or el.get('src', '')
            if src and 'shein' in src and src not in imgs:
                if src.startswith('//'):
                    src = 'https:' + src
                imgs.append(src)
        data['images'] = imgs[:MAX_IMAGENS]

        # Cores
        cores = []
        for el in soup.select('.product-intro__color-radio, [class*="color"] li, .color-item'):
            title = el.get('title') or el.get('aria-label') or el.get_text(strip=True)
            if title and title not in cores:
                cores.append(title.strip())
        data['colors'] = cores

        # Tamanhos
        tamanhos = []
        for el in soup.select('.product-intro__size-radio, .size-item, [class*="size"] li'):
            txt = el.get_text(strip=True)
            if txt and len(txt) <= 10 and txt not in tamanhos:
                tamanhos.append(txt)
        data['sizes'] = tamanhos

        # Descrição
        for sel in ['.product-intro__description', '.product-description', '.goods-desc']:
            el = soup.select_one(sel)
            if el:
                data['description'] = el.get_text(' ', strip=True)[:1000]
                break

        # Material
        for sel in ['.product-intro__description-table', '.goods-attr']:
            el = soup.select_one(sel)
            if el:
                text = el.get_text(' ', strip=True)
                mat_m = re.search(r'(?:material|composição|fabric)[:\s]+([^\n\|]+)', text, re.I)
                if mat_m:
                    data['material'] = mat_m.group(1).strip()[:150]

        data['goods_id'] = goods_id
        return data

    # ── parser de resposta da API ──────────────────────────────────────────────

    def _parse_api_response(self, raw: dict, goods_id: str) -> dict:
        """Normaliza a resposta JSON da API para um dict uniforme."""
        # A Shein tem várias versões da API — tentamos vários caminhos
        info = (
            raw.get('info')
            or raw.get('data', {}).get('detail')
            or raw.get('data', {}).get('goods_info')
            or raw.get('result', {})
            or {}
        )

        if not info:
            # Tenta o próprio raw como info
            info = raw

        def safe_float(val):
            try:
                return float(str(val).replace(',', '.'))
            except (TypeError, ValueError):
                return None

        parsed = {}

        # Nome
        parsed['name'] = (
            info.get('goods_name')
            or info.get('name')
            or info.get('title')
            or f'Produto Shein #{goods_id}'
        )

        # Preço (a Shein retorna em centavos OU com ponto decimal)
        price_raw = (
            info.get('retailPrice', {}).get('amount')
            or info.get('retailPrice', {}).get('amountWithSymbol', '').replace('R$', '').strip()
            or info.get('price')
            or info.get('sale_price', {}).get('amount')
            or 0
        )
        parsed['price'] = safe_float(price_raw) or 0.0

        price_old_raw = (
            info.get('originalPrice', {}).get('amount')
            or info.get('market_price', {}).get('amount')
            or info.get('original_price')
        )
        parsed['price_old'] = safe_float(price_old_raw)

        # Categoria
        cats = info.get('cat_id') or info.get('category_id') or ''
        parsed['category'] = (
            info.get('cateNamePath', '')
            or info.get('cat_name', '')
            or CATEGORIA_PADRAO
        )
        if isinstance(parsed['category'], list):
            parsed['category'] = ' > '.join(parsed['category'])

        # SKU / goods_id do fornecedor
        parsed['supplier_id'] = str(
            info.get('goods_id')
            or info.get('id')
            or info.get('sku_code')
            or goods_id
        )

        # Imagens
        img_list = (
            info.get('goods_imgs', [])
            or info.get('images', [])
            or info.get('detail_image', [])
            or []
        )
        images = []
        if isinstance(img_list, dict):
            img_list = list(img_list.values())

        for img in img_list:
            if isinstance(img, str):
                url = img
            elif isinstance(img, dict):
                url = img.get('src') or img.get('url') or img.get('medium_image') or ''
            else:
                continue
            if url:
                if url.startswith('//'):
                    url = 'https:' + url
                images.append(url)
        parsed['images'] = images[:MAX_IMAGENS]

        # Imagem principal (thumbnail)
        thumb = (
            info.get('goods_img')
            or info.get('thumbnail')
            or (images[0] if images else '')
        )
        if thumb and thumb.startswith('//'):
            thumb = 'https:' + thumb
        if thumb and thumb not in parsed['images']:
            parsed['images'] = [thumb] + parsed['images']
        parsed['images'] = parsed['images'][:MAX_IMAGENS]

        # Cores
        colors = []
        color_images_map = {}

        # Opção 1: skc_sale_attr (mais completo)
        for attr in info.get('skc_sale_attr', []):
            if 'color' in str(attr.get('attr_name', '')).lower():
                for v in attr.get('attr_value', []):
                    name = v.get('attr_value_name', '')
                    img  = v.get('attr_image', '') or v.get('attr_value_image', '')
                    if name and name not in colors:
                        colors.append(name)
                        if img:
                            if img.startswith('//'):
                                img = 'https:' + img
                            color_images_map[name] = img

        # Opção 2: color_list
        for c in info.get('color_list', []):
            name = c.get('color_name') or c.get('name', '')
            img  = c.get('color_image') or c.get('goods_color_image', '')
            if name and name not in colors:
                colors.append(name)
                if img:
                    if img.startswith('//'):
                        img = 'https:' + img
                    color_images_map[name] = img

        # Opção 3: sku_list
        seen_colors = set(colors)
        for sku in info.get('sku_list', []):
            for attr in sku.get('sku_sale_attr', []):
                if 'color' in str(attr.get('attr_name', '')).lower():
                    name = attr.get('attr_value_name', '')
                    if name and name not in seen_colors:
                        colors.append(name)
                        seen_colors.add(name)

        parsed['colors'] = colors
        parsed['color_images_map'] = color_images_map

        # Tamanhos
        sizes = []
        for attr in info.get('skc_sale_attr', []):
            if attr.get('attr_name', '').lower() in ('size', 'tamanho', 'taille'):
                for v in attr.get('attr_value', []):
                    sz = v.get('attr_value_name', '')
                    if sz and sz not in sizes:
                        sizes.append(sz)

        if not sizes:
            for sku in info.get('sku_list', []):
                for attr in sku.get('sku_sale_attr', []):
                    if attr.get('attr_name', '').lower() in ('size', 'tamanho', 'taille'):
                        sz = attr.get('attr_value_name', '')
                        if sz and sz not in sizes:
                            sizes.append(sz)
        parsed['sizes'] = sizes

        # Descrição
        desc_raw = (
            info.get('description')
            or info.get('goods_desc')
            or info.get('detail_desc')
            or ''
        )
        if isinstance(desc_raw, list):
            desc_raw = ' '.join(str(x) for x in desc_raw)
        # Remove tags HTML
        desc_clean = re.sub(r'<[^>]+>', ' ', desc_raw).strip()
        desc_clean = re.sub(r'\s+', ' ', desc_clean)
        parsed['description'] = desc_clean[:2000]

        # Material
        material = ''
        for detail in info.get('productDetails', []) + info.get('goods_detail_info', []):
            key = str(detail.get('attr_name', '')).lower()
            if any(k in key for k in ('material', 'fabric', 'composição', 'tecido')):
                material = str(detail.get('attr_value', ''))
                break
        if not material:
            mat_m = re.search(r'(?:material|composição|fabric)[:\s]+([^\n\|;.]+)', desc_clean, re.I)
            if mat_m:
                material = mat_m.group(1).strip()[:150]
        parsed['material'] = material

        # Peso (gramas)
        peso = None
        for detail in info.get('productDetails', []) + info.get('goods_detail_info', []):
            key = str(detail.get('attr_name', '')).lower()
            if 'weight' in key or 'peso' in key:
                val = str(detail.get('attr_value', ''))
                num = re.sub(r'[^\d.]', '', val)
                if num:
                    try:
                        kg   = float(num)
                        peso = int(kg * 1000) if kg < 100 else int(kg)
                    except ValueError:
                        pass
        parsed['weight_g'] = peso

        parsed['goods_id'] = goods_id
        return parsed

    # ── API de modo interativo ─────────────────────────────────────────────────

    @staticmethod
    def _manual_input(goods_id: str) -> dict:
        """
        Se o scraping falhar completamente, permite entrada manual dos dados.
        Útil para teste ou quando a Shein estiver bloqueando.
        """
        print(f"\n{'─'*60}")
        print(f"⚠️  Scraping falhou para ID {goods_id}.")
        print(f"    Abra: https://br.shein.com/produto-p-{goods_id}.html")
        print(f"    e insira os dados manualmente:\n")

        def ask(prompt, default=''):
            val = input(f"  {prompt} [{default}]: ").strip()
            return val if val else default

        name      = ask("Nome do produto", f"Produto Shein #{goods_id}")
        price_str = ask("Preço (R$, use ponto: 89.90)", "0")
        try:
            price = float(price_str)
        except ValueError:
            price = 0.0

        price_old_str = ask("Preço antigo/original (Enter para pular)", "")
        try:
            price_old = float(price_old_str) if price_old_str else None
        except ValueError:
            price_old = None

        colors_str  = ask("Cores disponíveis (vírgula: Preto,Branco)", "")
        sizes_str   = ask("Tamanhos disponíveis (vírgula: P,M,G,GG)", "")
        category    = ask("Categoria", CATEGORIA_PADRAO)
        description = ask("Descrição curta", "")
        material    = ask("Material", "")

        print(f"\n  Imagens: informe até {MAX_IMAGENS} URLs (Enter para parar)")
        images = []
        for i in range(MAX_IMAGENS):
            img = input(f"    Imagem {i+1} URL: ").strip()
            if not img:
                break
            images.append(img)

        return {
            'name':             name,
            'price':            price,
            'price_old':        price_old,
            'colors':           [c.strip() for c in colors_str.split(',') if c.strip()],
            'sizes':            [s.strip() for s in sizes_str.split(',') if s.strip()],
            'category':         category,
            'description':      description,
            'material':         material,
            'images':           images,
            'color_images_map': {},
            'weight_g':         None,
            'supplier_id':      goods_id,
            'goods_id':         goods_id,
            '_manual':          True,
        }

    # ── entry point principal ──────────────────────────────────────────────────

    def fetch(self, goods_id_or_url: str) -> dict:
        """
        Extrai todos os dados de um produto Shein.
        Retorna um dict normalizado pronto para importação.
        """
        goods_id = self.extract_id(goods_id_or_url)
        log.info(f"🔍  Buscando produto ID: {goods_id}")

        # Estratégia 1: API JSON
        raw_api = self._api_request(goods_id)
        if raw_api:
            try:
                return self._parse_api_response(raw_api, goods_id)
            except Exception as e:
                log.warning(f"  Falha ao parsear resposta da API: {e}")

        # Pequena pausa antes do fallback
        time.sleep(random.uniform(1, 3))

        # Estratégia 2: HTML scraping
        raw_html = self._html_request(goods_id)
        if raw_html:
            if raw_html.get('_from_html') and '_raw' in raw_html:
                try:
                    return self._parse_api_response(raw_html['_raw'], goods_id)
                except Exception:
                    pass
            if raw_html.get('_from_html_direct') or raw_html.get('_from_html'):
                # Normaliza o formato do HTML direto
                d = raw_html
                return {
                    'name':             d.get('name', f'Produto Shein #{goods_id}'),
                    'price':            d.get('price', 0.0),
                    'price_old':        d.get('price_old'),
                    'colors':           d.get('colors', []),
                    'sizes':            d.get('sizes', []),
                    'category':         CATEGORIA_PADRAO,
                    'description':      d.get('description', ''),
                    'material':         d.get('material', ''),
                    'images':           d.get('images', []),
                    'color_images_map': {},
                    'weight_g':         None,
                    'supplier_id':      goods_id,
                    'goods_id':         goods_id,
                }

        # Estratégia 3: entrada manual (modo interativo)
        log.warning(f"  Todas as estratégias de scraping falharam para {goods_id}")
        return self._manual_input(goods_id)


# ═════════════════════════════════════════════════════════════════════════════
# CALCULADORA DE PREÇO
# ═════════════════════════════════════════════════════════════════════════════

def calcular_preco(preco_shein: float, margem: Decimal = MARGEM_LUCRO) -> tuple[Decimal, Decimal]:
    """
    Calcula o preço de venda com margem de lucro.

    Returns:
        (preco_venda, preco_antigo)
        preco_antigo = preço original Shein (para mostrar riscado)
    """
    custo       = Decimal(str(preco_shein))
    preco_venda = custo + margem

    # Arredonda para .90 centavos: R$ 29,30 → R$ 29,90
    inteiro = int(preco_venda)
    preco_venda = Decimal(f"{inteiro}.90")

    # Se o arredondamento fez o preço ficar menor que custo+margem, sobe R$1
    if preco_venda < custo + margem:
        preco_venda = Decimal(f"{inteiro + 1}.90")

    # Preço "antigo" para exibir riscado (preço original da Shein arredondado)
    preco_antigo = Decimal(f"{int(custo)}.90") if custo > 0 else None

    return preco_venda, preco_antigo


# ═════════════════════════════════════════════════════════════════════════════
# DETECTOR DE TIPO
# ═════════════════════════════════════════════════════════════════════════════

def detectar_tipo(nome: str, categoria: str) -> str:
    """Detecta o tipo do produto com base no nome e categoria."""
    texto = (nome + ' ' + categoria).lower()
    texto = re.sub(r'[áàãâä]', 'a', texto)
    texto = re.sub(r'[éèê]',   'e', texto)
    texto = re.sub(r'[íì]',    'i', texto)
    texto = re.sub(r'[óòõô]',  'o', texto)
    texto = re.sub(r'[úùü]',   'u', texto)
    texto = re.sub(r'[ç]',     'c', texto)

    for keyword, tipo in TIPO_MAP.items():
        kw_norm = re.sub(r'[áàãâéèíóòúüç]', lambda m: {
            'á':'a','à':'a','ã':'a','â':'a','é':'e','è':'e',
            'í':'i','ó':'o','ò':'o','ú':'u','ü':'u','ç':'c'
        }.get(m.group(0), m.group(0)), keyword)
        if kw_norm in texto:
            return tipo
    return 'outro'


# ═════════════════════════════════════════════════════════════════════════════
# GERADOR DE SKU
# ═════════════════════════════════════════════════════════════════════════════

def gerar_sku(nome: str, goods_id: str) -> str:
    """Gera um SKU único baseado no nome e ID do produto."""
    slug  = slugify(nome, max_length=12, word_boundary=True, separator='').upper()[:8]
    sufixo = goods_id[-6:] if len(goods_id) >= 6 else goods_id.zfill(6)
    sku = f"SHN-{slug}-{sufixo}"
    # Verifica colisão
    if Produto.objects.filter(sku=sku).exists():
        hash4 = hashlib.md5(f"{nome}{goods_id}".encode()).hexdigest()[:4].upper()
        sku = f"SHN-{slug}-{sufixo}-{hash4}"
    return sku


# ═════════════════════════════════════════════════════════════════════════════
# DOWNLOADER DE IMAGENS
# ═════════════════════════════════════════════════════════════════════════════

def baixar_imagem(url: str, nome_produto: str, indice: int) -> ContentFile | None:
    """Faz download de uma imagem e retorna um ContentFile para o Django."""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Referer':    'https://br.shein.com/',
        }
        # Remove parâmetros de qualidade/resize da Shein para pegar imagem original
        clean_url = re.sub(r'(_[0-9]+x[0-9]+|thumbnail|small|medium)', '', url)

        r = requests.get(clean_url, headers=headers, timeout=15)
        if r.status_code != 200:
            r = requests.get(url, headers=headers, timeout=15)
        r.raise_for_status()

        # Valida e converte para JPEG via Pillow
        img = Image.open(BytesIO(r.content))
        img = img.convert('RGB')

        # Redimensiona se muito grande (mantém proporção)
        MAX_SIZE = (1200, 1200)
        img.thumbnail(MAX_SIZE, Image.LANCZOS)

        buf = BytesIO()
        img.save(buf, format='JPEG', quality=88, optimize=True)
        buf.seek(0)

        nome_slug = slugify(nome_produto, max_length=20)
        filename  = f"{nome_slug}_{indice}.jpg"

        return ContentFile(buf.getvalue(), name=filename)

    except Exception as e:
        log.warning(f"    Falha ao baixar imagem {indice} ({url[:60]}...): {e}")
        return None


# ═════════════════════════════════════════════════════════════════════════════
# IMPORTADOR DJANGO
# ═════════════════════════════════════════════════════════════════════════════

class MaverickImporter:
    """Cadastra produtos extraídos da Shein no banco Django."""

    def __init__(self, margem: Decimal = MARGEM_LUCRO, dry_run: bool = False):
        self.margem  = margem
        self.dry_run = dry_run
        self.scraper = SheinScraper()

    def importar(self, goods_id_or_url: str) -> Produto | None:
        """Importa um único produto."""
        try:
            dados = self.scraper.fetch(goods_id_or_url)
            return self._salvar(dados)
        except Exception as e:
            log.error(f"  ❌  Erro ao importar {goods_id_or_url}: {e}")
            return None

    def _salvar(self, dados: dict) -> Produto | None:
        """Salva ou atualiza o produto no banco Django."""
        goods_id = dados['goods_id']

        # Verifica se já existe pelo supplier_id
        existente = Produto.objects.filter(supplier_id=goods_id).first()
        if existente:
            log.info(f"  ↻  Produto {goods_id} já existe (SKU: {existente.sku}). Atualizando...")
            produto = existente
            modo    = 'atualizado'
        else:
            produto = Produto()
            modo    = 'criado'

        # Nome
        nome = dados.get('name', f'Produto Shein #{goods_id}').strip()
        # Remove prefixos genéricos da Shein
        nome = re.sub(r'^SHEIN\s+', '', nome, flags=re.I).strip()
        nome = re.sub(r'^EZwear\s+', '', nome, flags=re.I).strip()
        nome = nome[:200]
        produto.name = nome

        # SKU (só gera novo se for produto novo)
        if modo == 'criado':
            produto.sku = gerar_sku(nome, goods_id)

        # Preços
        preco_shein = dados.get('price', 0.0)
        if not preco_shein:
            log.warning(f"  ⚠️  Produto {goods_id} sem preço. Verifique manualmente.")
            preco_shein = 0.0

        preco_venda, preco_antigo = calcular_preco(preco_shein, self.margem)

        # Se a Shein já forneceu um preço antigo, usa ele como referência
        if dados.get('price_old') and dados['price_old'] > preco_shein:
            preco_antigo_shein = Decimal(str(dados['price_old']))
            # Soma a margem no preço antigo também para manter a lógica de desconto
            preco_antigo = calcular_preco(float(preco_antigo_shein), self.margem)[0]

        produto.price     = preco_venda
        produto.price_old = preco_antigo if BADGE_DESCONTO else None

        # Tipo e categoria
        categoria = dados.get('category', CATEGORIA_PADRAO)
        if isinstance(categoria, list):
            categoria = ' > '.join(categoria)
        produto.category = categoria[:100]
        produto.tipo     = detectar_tipo(nome, categoria)

        # Fornecedor
        produto.supplier_id = goods_id

        # Tamanhos e cores
        sizes  = dados.get('sizes', [])
        colors = dados.get('colors', [])
        produto.sizes_available  = ','.join(sizes[:30]) if sizes else ''
        produto.colors_available = ','.join(colors[:30]) if colors else ''

        # Mapa cor → imagem
        produto.color_images = dados.get('color_images_map', {})

        # Material
        produto.material = dados.get('material', '')[:200]

        # Peso
        produto.weight_g = dados.get('weight_g')

        # Descrições
        desc_raw = dados.get('description', '').strip()

        # Descrição curta (para card): primeiras 200 chars
        produto.description = desc_raw[:200] if desc_raw else (
            f"{nome}. Disponível em {len(colors)} cor(es) e {len(sizes)} tamanho(s)."
            if colors and sizes else nome
        )

        # Descrição completa: inclui tamanhos, cores, material
        full_parts = []
        if desc_raw:
            full_parts.append(desc_raw)
        if sizes:
            full_parts.append(f"\nTamanhos disponíveis: {', '.join(sizes)}")
        if colors:
            full_parts.append(f"Cores disponíveis: {', '.join(colors)}")
        if dados.get('material'):
            full_parts.append(f"Material: {dados['material']}")
        full_parts.append(
            "\nAtenção: produto importado. O prazo de entrega inclui processamento com o fornecedor (3–5 dias úteis)."
        )
        produto.description_full = '\n'.join(full_parts)

        # Badge
        if preco_antigo and preco_antigo > preco_venda:
            pct = int((1 - preco_venda / preco_antigo) * 100)
            if pct > 0:
                produto.badge = f"−{pct}%"

        produto.lead_time_days = 5   # 5 dias úteis de processamento com fornecedor
        produto.ativo          = True

        # Exibe resumo antes de salvar
        self._print_resumo(produto, preco_shein, dados)

        if self.dry_run:
            log.info("  [DRY-RUN] Produto NÃO foi salvo (--dry-run ativo)")
            return None

        # Salva sem imagens primeiro
        produto.save()
        log.info(f"  💾  Produto {modo}: {produto.sku}")

        # Baixa e vincula imagens
        if SALVAR_IMAGENS and dados.get('images'):
            self._salvar_imagens(produto, dados['images'])

        return produto

    def _salvar_imagens(self, produto: Produto, urls: list[str]):
        """Baixa e salva até MAX_IMAGENS imagens no produto."""
        campos = ['image', 'image2', 'image3', 'image4', 'image5']
        salvos = 0

        for i, url in enumerate(urls[:MAX_IMAGENS]):
            if not url:
                continue
            log.info(f"  📷  Baixando imagem {i+1}/{len(urls[:MAX_IMAGENS])}...")
            file_content = baixar_imagem(url, produto.name, i + 1)
            if file_content:
                campo = campos[salvos]
                getattr(produto, campo).save(file_content.name, file_content, save=False)
                salvos += 1
            time.sleep(random.uniform(0.5, 1.5))

        if salvos > 0:
            produto.save(update_fields=campos[:salvos])
            log.info(f"  ✅  {salvos} imagem(ns) salva(s)")
        else:
            log.warning(f"  ⚠️  Nenhuma imagem foi salva para {produto.sku}")

    @staticmethod
    def _print_resumo(produto: Produto, preco_shein: float, dados: dict):
        """Imprime um resumo visual do produto antes de salvar."""
        print(f"\n  {'─'*56}")
        print(f"  📦  {produto.name[:52]}")
        print(f"  {'─'*56}")
        print(f"  SKU          : {produto.sku}")
        print(f"  ID Shein     : {dados['goods_id']}")
        print(f"  Preço Shein  : R$ {preco_shein:.2f}")
        print(f"  Preço venda  : R$ {produto.price:.2f}  (+R$ {MARGEM_LUCRO:.2f} de lucro)")
        if produto.price_old:
            print(f"  Preço antigo : R$ {produto.price_old:.2f}  (aparece riscado)")
        print(f"  Tipo         : {produto.tipo}  |  Categoria: {produto.category}")
        if produto.sizes_available:
            print(f"  Tamanhos     : {produto.sizes_available}")
        if produto.colors_available:
            print(f"  Cores        : {produto.colors_available[:80]}")
        if produto.material:
            print(f"  Material     : {produto.material[:60]}")
        if produto.badge:
            print(f"  Badge        : {produto.badge}")
        print(f"  Imagens      : {len(dados.get('images', []))} encontrada(s)")
        print(f"  {'─'*56}\n")


# ═════════════════════════════════════════════════════════════════════════════
# CLI
# ═════════════════════════════════════════════════════════════════════════════

def main():
    parser = argparse.ArgumentParser(
        description='🛍  Importador de produtos Shein → MAVERICK GEAR',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Exemplos:
  python shein_importer.py 9603936 4567890
  python shein_importer.py https://br.shein.com/produto-p-9603936.html
  python shein_importer.py --margem 30 9603936
  python shein_importer.py --dry-run 9603936
  python shein_importer.py --arquivo lista_ids.txt
        """
    )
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
        metavar='REAIS',
        help=f'Margem de lucro por peça em R$ (padrão: {MARGEM_LUCRO})',
    )
    parser.add_argument(
        '--dry-run', '-n',
        action='store_true',
        help='Simula a importação sem salvar no banco',
    )
    parser.add_argument(
        '--sem-imagens',
        action='store_true',
        help='Não baixa imagens (mais rápido)',
    )
    parser.add_argument(
        '--arquivo', '-f',
        metavar='ARQUIVO.TXT',
        help='Arquivo .txt com um ID ou URL por linha',
    )
    parser.add_argument(
        '--delay',
        type=float,
        default=None,
        metavar='SEGUNDOS',
        help='Delay fixo entre produtos (padrão: aleatório entre 3–7s)',
    )

    args = parser.parse_args()

    # Coleta IDs da linha de comando + arquivo
    todos_ids = list(args.ids)

    if args.arquivo:
        arq = Path(args.arquivo)
        if not arq.exists():
            print(f"❌  Arquivo não encontrado: {arq}")
            sys.exit(1)
        with arq.open() as f:
            for linha in f:
                linha = linha.strip()
                if linha and not linha.startswith('#'):
                    todos_ids.append(linha)

    if not todos_ids:
        parser.print_help()
        print("\n⚠️  Informe ao menos um ID ou URL de produto Shein.")
        sys.exit(1)

    # Ajusta configurações globais
    global SALVAR_IMAGENS
    if args.sem_imagens:
        SALVAR_IMAGENS = False

    margem   = Decimal(str(args.margem))
    importer = MaverickImporter(margem=margem, dry_run=args.dry_run)

    print(f"\n{'═'*60}")
    print(f"  MAVERICK GEAR — Importador Shein")
    print(f"{'═'*60}")
    print(f"  Produtos   : {len(todos_ids)}")
    print(f"  Margem     : R$ {margem:.2f} por peça")
    print(f"  Imagens    : {'SIM' if SALVAR_IMAGENS else 'NÃO'}")
    print(f"  Dry-run    : {'SIM (nada será salvo)' if args.dry_run else 'NÃO'}")
    print(f"{'═'*60}\n")

    sucesso  = []
    falha    = []
    total    = len(todos_ids)

    for i, entry in enumerate(todos_ids, 1):
        print(f"[{i}/{total}]  Processando: {entry}")
        produto = importer.importar(entry)

        if produto:
            sucesso.append((entry, produto))
        else:
            if not args.dry_run:
                falha.append(entry)

        # Delay entre requisições
        if i < total:
            if args.delay is not None:
                delay = args.delay
            else:
                delay = random.uniform(*DELAY_ENTRE_ITENS)
            log.info(f"  ⏱  Aguardando {delay:.1f}s antes do próximo produto...")
            time.sleep(delay)

    # Relatório final
    print(f"\n{'═'*60}")
    print(f"  RELATÓRIO FINAL")
    print(f"{'═'*60}")
    print(f"  ✅  Importados com sucesso : {len(sucesso)}")
    print(f"  ❌  Falhas                 : {len(falha)}")

    if sucesso and not args.dry_run:
        print(f"\n  Produtos cadastrados:")
        for entry, p in sucesso:
            print(f"    • {p.sku}  —  {p.name[:40]}  —  R$ {p.price}")
        print(f"\n  Acesse o admin Django em: /admin/core/produto/")

    if falha:
        print(f"\n  IDs com falha:")
        for entry in falha:
            print(f"    • {entry}")
        print(f"\n  💡  Tente novamente mais tarde ou use --dry-run para depurar.")

    print(f"{'═'*60}\n")


if __name__ == '__main__':
    main()