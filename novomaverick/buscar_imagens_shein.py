# -*- coding: utf-8 -*-
"""
Script: buscar_imagens_shein.py
Consulta a API da Shein para obter URLs de imagens reais dos 11 produtos.
Roda direto: python buscar_imagens_shein.py
"""

import requests
import json
import time
import re

PRODUCT_IDS = [
    "68120027", "68725874", "65271318", "54282705", "16683806",
    "70718968", "415858413", "52529127", "225342940", "126651711", "216089972"
]

# URL real confirmada pelo browser para o produto 68120027
KNOWN_IMAGES = {
    "68120027": "https://img.ltwebstatic.com/images3_ccc/2024/10/11/e2/17286335102d816c381b69a07d03dab7b0da595bbc.webp",
}

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
    "Accept-Encoding": "gzip, deflate, br",
    "Referer": "https://us.shein.com/",
    "sec-ch-ua": '"Chromium";v="124", "Google Chrome";v="124"',
    "sec-fetch-dest": "document",
    "sec-fetch-mode": "navigate",
}

session = requests.Session()
session.headers.update(HEADERS)

results = dict(KNOWN_IMAGES)

print("=" * 60)
print("  BUSCANDO IMAGENS REAIS DA SHEIN API")
print("=" * 60)

for gid in PRODUCT_IDS:
    if gid in results:
        print(f"[OK]  {gid}: {results[gid][:70]}...")
        continue

    # Tenta API interna da Shein
    api_urls = [
        f"https://us.shein.com/product/info/?goods_id={gid}&currency=USD&lang=en&country=US",
        f"https://us.shein.com/api/productInfo/get?goods_id={gid}",
    ]

    found = False
    for api_url in api_urls:
        try:
            r = session.get(api_url, timeout=15, allow_redirects=True)
            text = r.text

            # Procura padrao de URL de imagem no HTML/JSON
            patterns = [
                r'https://img\.ltwebstatic\.com/images3_\w+/\d+/\d+/\d+/\w+/\w+\.webp',
                r'https://img\.ltwebstatic\.com/images3_\w+/\d+/\d+/\d+/\w+/\w+\.jpg',
                r'"origin_image"\s*:\s*"(https://img\.ltwebstatic[^"]+)"',
                r'"main_image"\s*:\s*"(https://img\.ltwebstatic[^"]+)"',
                r'"src"\s*:\s*"(https://img\.ltwebstatic[^"]+)"',
            ]

            for pattern in patterns:
                matches = re.findall(pattern, text)
                if matches:
                    img_url = matches[0]
                    # Limpa URL se vier de grupo de captura
                    if isinstance(img_url, tuple):
                        img_url = img_url[0]
                    results[gid] = img_url
                    print(f"[OK]  {gid}: {img_url[:70]}...")
                    found = True
                    break

            if found:
                break

        except Exception as e:
            print(f"[ERR] {gid} via {api_url[:50]}: {e}")

    if not found:
        # Fallback: tenta pagina HTML direto
        try:
            page_url = f"https://us.shein.com/p-{gid}.html"
            r = session.get(page_url, timeout=20, allow_redirects=True)
            text = r.text

            matches = re.findall(
                r'https://img\.ltwebstatic\.com/images3_[a-z]+/\d{4}/\d{2}/\d{2}/[a-z0-9]+/\d+[a-f0-9]+\.webp',
                text
            )
            if matches:
                results[gid] = matches[0]
                print(f"[HTML]{gid}: {matches[0][:70]}...")
                found = True
        except Exception as e:
            print(f"[ERR] HTML fallback {gid}: {e}")

    if not found:
        results[gid] = "NOT_FOUND"
        print(f"[---] {gid}: NAO ENCONTRADO")

    time.sleep(1.5)

print("\n" + "=" * 60)
print("  RESULTADO FINAL")
print("=" * 60)
for gid, url in results.items():
    status = "OK " if url != "NOT_FOUND" else "---"
    print(f"[{status}] {gid}: {url[:80]}")

# Salva resultado em JSON
with open("shein_images.json", "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, ensure_ascii=False)

print("\n[SALVO] shein_images.json")
