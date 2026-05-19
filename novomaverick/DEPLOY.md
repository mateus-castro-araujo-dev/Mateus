# Deploy MAVERICK GEAR no PythonAnywhere

## 1. Criar conta
- Acesse pythonanywhere.com e crie conta com username `maverick`

## 2. Upload do projeto
```bash
# No console Bash do PythonAnywhere:
git clone <seu-repo> ~/Maverick
# OU faça upload via Files
```

## 3. Virtualenv
```bash
mkvirtualenv --python=/usr/bin/python3.10 maverickenv
pip install -r ~/Maverick/requirements.txt
```

## 4. Variáveis de ambiente
Crie `~/Maverick/.env` baseado no `.env.example`:
```
DJANGO_DEBUG=False
DJANGO_SECRET_KEY=gere-uma-chave-com-python-c-"from django.core.crypto import get_random_string; print(get_random_string(50))"
ALLOWED_HOSTS=maverick.pythonanywhere.com
MP_ACCESS_TOKEN=seu-token-producao
MP_PUBLIC_KEY=sua-public-key
EMAIL_HOST_PASSWORD=sua-senha-de-app
```

## 5. Static files
```bash
cd ~/Maverick
python manage.py collectstatic --noinput
```

## 6. Database
```bash
python manage.py migrate
python manage.py createsuperuser
```

## 7. Configurar Web App
- Web tab → Add new web app → Manual config → Python 3.10
- Source code: `/home/maverick/Maverick`
- Virtualenv: `/home/maverick/.virtualenvs/maverickenv`

### WSGI file (`/var/www/maverick_pythonanywhere_com_wsgi.py`):
```python
import os, sys
path = '/home/maverick/Maverick'
if path not in sys.path:
    sys.path.append(path)
os.environ['DJANGO_SETTINGS_MODULE'] = 'config.settings'
from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
```

## 8. Static Files (Web tab)
| URL | Directory |
|-----|-----------|
| `/static/` | `/home/maverick/Maverick/staticfiles` |
| `/media/` | `/home/maverick/Maverick/media` |

## 9. Reload
Clique "Reload" na Web tab. Acesse `maverick.pythonanywhere.com` 🎉
