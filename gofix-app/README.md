# GoFix Today — CRM + Chat IA

Stack: React + Vite · Supabase (banco) · Vercel (hospedagem) · Anthropic API (IA)
Custo mensal: $0 (dentro dos planos gratuitos)

---

## PASSO 1 — Criar conta no Supabase (banco de dados)

1. Acesse https://supabase.com e crie conta grátis
2. Clique em "New Project" → dê um nome (ex: gofix-crm)
3. Guarde a senha do banco (não precisa usar agora)
4. Quando o projeto carregar, vá em: Settings → API
5. Copie:
   - Project URL → vai virar VITE_SUPABASE_URL
   - anon public key → vai virar VITE_SUPABASE_ANON_KEY
6. Vá em SQL Editor → clique em "New query" → cole e rode isso:

```sql
create table leads (
  id bigserial primary key,
  created_at timestamptz default now(),
  date text,
  name text,
  phone text,
  model text default 'Prius',
  year text,
  symptom text,
  source text,
  service text,
  quote_value numeric,
  final_value numeric,
  status text default 'Lead',
  mechanic text,
  rework boolean default false,
  review boolean default false,
  notes text,
  chat_history jsonb default '[]'::jsonb
);

alter table leads enable row level security;
create policy "allow_all" on leads for all using (true) with check (true);
```

---

## PASSO 2 — Subir o código no GitHub

1. Crie conta em https://github.com se não tiver
2. Clique em "New repository" → nome: gofix-app → Public → Create
3. No seu computador, abra terminal nessa pasta e rode:

```bash
git init
git add .
git commit -m "GoFix CRM inicial"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/gofix-app.git
git push -u origin main
```

---

## PASSO 3 — Deploy no Vercel

1. Acesse https://vercel.com e faça login com sua conta GitHub
2. Clique em "Add New Project"
3. Importe o repositório "gofix-app"
4. Antes de clicar em Deploy, vá em "Environment Variables" e adicione:

   | Nome                    | Valor                          |
   |-------------------------|--------------------------------|
   | VITE_SUPABASE_URL       | https://xxxx.supabase.co       |
   | VITE_SUPABASE_ANON_KEY  | eyJhbG... (a chave anon)       |
   | ANTHROPIC_API_KEY       | sk-ant-... (sua chave Anthropic)|

5. Clique em Deploy
6. Em ~2 minutos você terá uma URL tipo: https://gofix-app.vercel.app

Sua chave da Anthropic: https://console.anthropic.com/settings/keys

---

## PASSO 4 — Usar no celular

Acesse a URL do Vercel no seu iPhone/Android.
Para instalar como app: Safari → compartilhar → "Adicionar à Tela de Início"

---

## Como funciona integrado

- CRM: registra todos os leads manualmente com status, valor, mecânico, etc.
- Chat IA: simula (e futuramente recebe) conversas de clientes
- Quando cliente conversa no chat → lead é criado automaticamente no banco
- Tudo visível no CRM em tempo real

## Próximo passo: SMS real via OpenPhone

1. Crie conta em https://www.openphone.com (~$10/mês)
2. Configure webhook apontando para: https://seu-app.vercel.app/api/chat
3. Clientes que mandarem SMS recebem resposta da IA automaticamente
4. Lead cai no CRM sem você fazer nada

---

## Estrutura dos arquivos

```
gofix-app/
├── api/
│   └── chat.js          ← Serverless function (protege sua API key)
├── src/
│   ├── components/
│   │   ├── CRM.jsx      ← Painel de leads
│   │   └── Chat.jsx     ← Chat com IA
│   ├── lib/
│   │   └── supabase.js  ← Conexão com banco
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
├── vite.config.js
└── vercel.json
```
