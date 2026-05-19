"""
Script de configuração inicial.
Executa: python setup_inicial.py
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from core.models import Category

User = get_user_model()

# ── Superusuário admin ──────────────────────────────────────────────────────
if not User.objects.filter(email='admin@raizeservas.com.br').exists():
    admin = User.objects.create_superuser(
        username='admin',
        email='admin@raizeservas.com.br',
        password='Admin@123',
        first_name='Administrador',
    )
    admin.is_admin_user = True
    admin.save()
    print('[OK] Admin criado: admin@raizeservas.com.br / Admin@123')
else:
    print('[--] Admin ja existe')

# -- Categorias padrao -------------------------------------------------------
categorias = [
    ('Chas e Infusoes', 'chas-e-infusoes', 'Chas medicinais e infusoes da Amazonia'),
    ('Oleos Essenciais', 'oleos-essenciais', 'Oleos extraidos de plantas amazonicas'),
    ('Raizes e Cascas', 'raizes-e-cascas', 'Raizes e cascas com propriedades medicinais'),
    ('Suplementos Naturais', 'suplementos-naturais', 'Suplementos em capsulas e pos naturais'),
    ('Cosmeticos Naturais', 'cosmeticos-naturais', 'Cremes, oleos e produtos naturais para beleza'),
    ('Sementes e Graos', 'sementes-e-graos', 'Sementes e graos da biodiversidade amazonica'),
    ('Mel e Propolis', 'mel-e-propolis', 'Mel silvestre e propolis da floresta'),
    ('Xaropes e Tinturas', 'xaropes-e-tinturas', 'Preparados liquidos medicinais'),
]

ICONS = ['', '', '', '', '', '', '', '']

for i, (name, slug, desc) in enumerate(categorias):
    cat, created = Category.objects.get_or_create(
        slug=slug,
        defaults={'name': name, 'description': desc, 'order': i}
    )
    if created:
        print(f'[OK] Categoria criada: {name}')
    else:
        print(f'[--] Categoria ja existe: {name}')

print('\n[DONE] Setup concluido!')
print('[URL] Django Admin: http://localhost:8000/django-admin/')
print('[URL] API: http://localhost:8000/api/')
print('[URL] Frontend: http://localhost:3000/')
