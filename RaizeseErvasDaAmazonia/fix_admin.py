"""
Redefine a senha do admin e verifica autenticação.
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model, authenticate
from django.core.cache import cache

User = get_user_model()

# Limpa TODOS os caches de throttle
cache.clear()
print('[OK] Cache de throttle limpo')

# Garante que o admin existe e redefine a senha
email = 'admin@raizeservas.com.br'
user, created = User.objects.get_or_create(
    email=email,
    defaults={
        'username': 'admin',
        'first_name': 'Administrador',
        'is_staff': True,
        'is_superuser': True,
        'is_active': True,
        'is_admin_user': True,
    }
)

if created:
    print(f'[OK] Admin criado: {email}')
else:
    print(f'[OK] Admin encontrado: {email}')
    # Garante flags corretas
    user.is_staff = True
    user.is_superuser = True
    user.is_active = True
    user.is_admin_user = True

# Redefine a senha
NOVA_SENHA = 'Admin@123'
user.set_password(NOVA_SENHA)
user.save()
print(f'[OK] Senha redefinida para: {NOVA_SENHA}')

# Testa autenticação
result = authenticate(email=email, password=NOVA_SENHA)
if result:
    print(f'[OK] Autenticação OK! Usuário: {result.email}')
    print(f'     is_staff={result.is_staff}, is_superuser={result.is_superuser}, is_active={result.is_active}')
else:
    print('[ERRO] Autenticação falhou mesmo após redefinir senha!')

print('\n=== CREDENCIAIS PARA USO ===')
print(f'Email: {email}')
print(f'Senha: {NOVA_SENHA}')
print('URL:   http://localhost:3000/login')
