# GoFix Today — CRM + Chat IA

Stack: React + Vite · Supabase (banco) · Vercel (hospedagem) · Anthropic API (IA)
Custo mensal: $0 (dentro dos planos gratuitos)

---

## Uso restrito a demonstração local

Use apenas dados fictícios em um projeto isolado. Não publique esta versão nem conecte clientes reais. A interface atual não autentica operadores e o endpoint de IA precisa de controle de acesso e limites de uso antes de qualquer implantação.

Mantenha o repositório privado. Nunca coloque dados de clientes, dumps ou segredos em arquivos versionados. Variáveis VITE_ ficam visíveis no navegador. A chave de serviço do Supabase e a chave do provedor de IA pertencem exclusivamente ao servidor.

## Banco existente

A alteração deste guia não modifica nenhum banco. Se o exemplo anterior foi usado, revise os acessos no Supabase. Confira políticas, privilégios, funções e logs. A consulta abaixo lê somente a configuração.

```sql
select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies where schemaname = 'public' and tablename = 'leads';
```

Se a tabela existir e precisar de contenção, o administrador pode aplicar a migração abaixo após verificar o impacto. Ela bloqueia inclusive a interface antiga que depende de acesso direto. Não apaga registros.

```sql
begin;
alter table public.leads enable row level security;
drop policy if exists "allow_all" on public.leads;
revoke all privileges on table public.leads from public, anon, authenticated;
commit;
```

Antes de liberar acesso, implemente autenticação, autorização por organização e função, privilégios mínimos e testes de isolamento. Confirme que usuários anônimos não conseguem ler nem alterar dados e que operadores de organizações diferentes não conseguem acessar registros uns dos outros.

[Documentação sobre RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
