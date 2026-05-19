"""
core/admin_views.py
View auxiliar para upload de imagens de cor via AJAX.
Registrada nas URLs do admin em core/admin.py via get_urls().
"""

import os
from django.contrib.admin.views.decorators import staff_member_required
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile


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