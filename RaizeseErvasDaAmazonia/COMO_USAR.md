# Raízes e Ervas da Amazônia — Guia de Uso

## Requisitos
- Python 3.10+ (já instalado no venv)
- Node.js 18+ → baixe em https://nodejs.org

---

## 1. Iniciar o Backend (Django)

```bash
# Na pasta do projeto:
.\venv\Scripts\python.exe manage.py runserver
```
Backend disponível em: **http://localhost:8000**

---

## 2. Iniciar o Frontend (React)

```bash
cd frontend
npm install        # apenas na primeira vez
npm run dev
```
Frontend disponível em: **http://localhost:3000**

---

## 3. Acessos

| Área | URL | Credenciais |
|------|-----|-------------|
| Site (cliente) | http://localhost:3000 | Criar conta |
| Painel Admin | http://localhost:3000/admin | admin@raizeservas.com.br / Admin@123 |
| Django Admin | http://localhost:8000/django-admin | admin / Admin@123 |
| API REST | http://localhost:8000/api | — |

---

## 4. Adicionar Produtos (Admin Panel)

1. Acesse http://localhost:3000/admin/produtos
2. Clique em **"Novo Produto"**
3. Preencha: nome, categoria, preço, estoque e foto
4. Salvar — aparece instantaneamente no site!

---

## 5. Estrutura do Projeto

```
RaizeseErvasDaAmazonia/
├── backend/
│   ├── core/           # Models, Views, Serializers, Admin
│   ├── config/         # Settings, URLs
│   └── manage.py
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── LandingPage.jsx   # Página inicial
│       │   ├── HomePage.jsx      # Listagem de produtos
│       │   ├── CartPage.jsx      # Carrinho
│       │   ├── CheckoutPage.jsx  # Finalizar compra
│       │   ├── LoginPage.jsx     # Login
│       │   ├── RegisterPage.jsx  # Cadastro
│       │   └── admin/            # Painel administrativo
│       ├── context/              # Auth, Cart, Theme
│       └── services/api.js       # Integração com API
└── setup_inicial.py   # Cria admin e categorias padrão
```

---

## 6. Funcionalidades

### Para o Cliente
- Landing page com animações e categorias
- Catálogo de produtos com busca e filtros
- Carrinho de compras com contagem em tempo real
- Checkout com endereços e formas de pagamento (PIX, Cartão, Boleto)
- Tema claro/escuro
- Layout 100% responsivo (mobile e desktop)

### Para o Admin
- **Dashboard**: pedidos hoje, receita, clientes, estoque baixo
- **Produtos**: adicionar/editar/excluir com upload de foto
- **Pedidos**: acompanhar e atualizar status (pendente → confirmado → enviado → entregue)
- **Clientes**: ver histórico de compras, ativar/desativar
- **Entregas**: código de rastreamento, transportadora, previsão
- **Financeiro**: gráficos de receita, formas de pagamento

### Segurança
- CPF e telefone criptografados com Fernet (AES-256)
- JWT com refresh automático
- HTTPS ready (configurar em produção)
- CORS configurado

---

## 7. Personalizar

Para adicionar a logo: salve o arquivo como `frontend/public/logo.png`
