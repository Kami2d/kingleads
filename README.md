# KingLeads — CRM Admin Panel

Painel administrativo de CRM e gestão de clientes com estética **Neumorphism (Soft UI)** e toques sutis de **Liquid Glass** nos gráficos. O nome da marca usa a fonte **Audiowide** (bundled via `@fontsource/audiowide`).

Os dados de negócio (leads, negócios, agendamentos, projetos, cobranças, atividades, notificações, automações e conversas) são persistidos no **Supabase**, com acesso restrito por usuário. O banco começa **vazio**: não há registros de demonstração.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Supabase** (Postgres + RLS + Auth) via `@supabase/supabase-js`
- **Tailwind CSS 3** com design tokens em CSS variables (tema claro/escuro)
- **Framer Motion**, **Recharts**, **Lucide React**
- **Audiowide** para a marca, **Inter Variable** para a interface

## Scripts

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # build de produção
npm run start    # serve o build de produção
npm run lint     # oxlint
```

## Configuração do Supabase

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Em **SQL Editor**, execute [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql). Ele cria as tabelas, índices, o vínculo `user_id` e as policies de RLS — sem inserir dados de exemplo.
   - Se você já executou uma versão antiga com acesso público, execute também [`0002_harden_auth.sql`](supabase/migrations/0002_harden_auth.sql) para remover registros sem dono e aplicar o endurecimento.
3. Em **Authentication → Providers → Email**, habilite o provedor de e-mail. Configure a confirmação de e-mail conforme sua política (se ativada, o usuário confirma o link antes de entrar).
4. Copie `.env.example` para `.env` (se ainda não existir) e preencha com os dados reais — placeholders como `SEU-PROJETO` e `SUA_ANON_KEY_AQUI` são ignorados pelo app:

   | Variável | Onde encontrar | Uso |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API → Project URL | Browser (segura) |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API → publishable key | Browser (respeita RLS) |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Opcional — anon key JWT legada (fallback) | Browser (respeita RLS) |
   | `NEXT_PUBLIC_API_URL` | Opcional | API própria, se existir |
   | `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API → service_role | **Somente servidor/CI — nunca no bundle** |
   | `DATABASE_URL` | Project Settings → Database → Connection string | Migrações/CLI |
   | `SUPABASE_PROJECT_REF` | Project Settings → Geral | Scripts de deploy |

   > Variáveis com prefixo `NEXT_PUBLIC_*` são embutidas no JavaScript do navegador. Apenas URL, publishable key (ou a anon legada) e API URL usam esse prefixo — **nunca** dê prefixo público à service role key, ao JWT secret ou às conexões Postgres.

5. Reinicie `npm run dev` e acesse `/cadastro` para criar a primeira conta.

### Login e sessão

- Rotas públicas: `/login` e `/cadastro` (e-mail + senha, mínimo de 8 caracteres com letras e números na interface).
- Todas as demais rotas exigem sessão ativa; usuários não autenticados são redirecionados para `/login`.
- Com **Lembrar de mim** marcado, os tokens do Supabase ficam em `localStorage` e a sessão é restaurada ao reabrir o navegador. Sem essa opção, eles ficam em `sessionStorage` e a sessão termina quando o navegador é fechado.
- O cliente usa `persistSession: true`, `detectSessionInUrl: false` e `flowType: 'implicit'`. Evite “Lembrar de mim” em computadores compartilhados.
- O tema claro/escuro é salvo em `localStorage` na chave `kingleads.theme` e aplicado antes da primeira pintura.
- Em **Configurações → Conta** é possível alterar a senha (`auth.updateUser`) e encerrar outras sessões (`signOut({ scope: 'others' })`).

### Como os dados são salvos

`AppDataContext` mantém o estado em memória e sincroniza automaticamente com o Supabase:

- **Inserções/edições** → `upsert` na tabela correspondente;
- **Exclusões** → `delete` pelo `id`;
- **Perfil, agente e preferências** → tabela `app_settings`, com chave `(user_id, key)`;
- Objetos aninhados (interações, notas, tarefas, mensagens) são gravados na coluna `data jsonb`.

A interface é otimista: as mudanças aparecem na hora e erros de sincronização são exibidos no topo da página.

### Segurança

- Todas as tabelas têm `user_id uuid not null default auth.uid()` com FK para `auth.users`.
- Cada policy usa `using (user_id = auth.uid()) with check (user_id = auth.uid())` — um usuário nunca lê ou altera registros de outro.
- O role `anon` não possui `usage` no schema `public` nem permissões em tabelas/funções; apenas `authenticated` acessa o banco.
- A chave de serviço (`SUPABASE_SERVICE_ROLE_KEY`) nunca recebe prefixo `VITE_` e não entra no bundle.
- Redirecionamentos pós-login aceitam apenas caminhos internos (`/...`), evitando open redirects.
- Mensagens de erro do Auth são traduzidas para textos genéricos, sem revelar se um e-mail está cadastrado.

## Publicação

O projeto é um app Next.js (App Router): `app/` contém as rotas e `src/views/` os componentes de página reaproveitados. A Vercel detecta o framework automaticamente — não é necessário rewrite de SPA.

```bash
npm run build
npm run start
```

Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (ou a anon key legada em `NEXT_PUBLIC_SUPABASE_ANON_KEY`) na plataforma de hospedagem (lidas durante o build) e cadastre as URLs de site e redirect em **Authentication → URL Configuration**.

## Páginas

| Rota | Página | Destaques |
| --- | --- | --- |
| `/login` | Entrar | E-mail e senha com validação |
| `/cadastro` | Criar conta | E-mail, senha e confirmação |
| `/` | Dashboard | KPIs, aquisição, conversão, origens, funil, atividades e agendamentos |
| `/leads` | Leads | Tabela/cards, filtros, drawer, CRUD e importação de CSV |
| `/crm` | CRM | Kanban com 7 etapas, scroll horizontal, drag & drop e previsão ponderada |
| `/agendamentos` | Agendamentos | Visões mês/semana/lista e CRUD |
| `/projetos` | Meus Projetos | Cards/lista, tarefas, progresso e notas |
| `/agente-ia` | Agente de IA | Visão geral, treinamento, automações e simulador de chat |
| `/cobrancas` | Cobrar Clientes | KPIs, tabela de cobranças e baixa de pagamento |
| `/configuracoes` | Configurações | Perfil, aparência, notificações, preferências e conta |

## Estrutura

```
src/
  components/   # UI, layout, gráficos e blocos do dashboard
  contexts/     # Tema, UI, toasts, autenticação e store sincronizado
  data/         # Catálogos e dados de referência da interface
  hooks/        # Hooks utilitários e sincronização com Supabase
  lib/          # Cliente Supabase (sessão persistente opcional)
  pages/        # Páginas e subcomponentes por módulo
  services/     # Acesso às tabelas do Supabase
  types/        # Tipagens compartilhadas
  utils/        # Formatação, CSV, classes e IDs
supabase/
  migrations/   # Schema seguro (sem seed) e migração de endurecimento
```

> Dashboard e "Performance da equipe" são calculados a partir dos registros reais do Supabase (leads, negócios e cobranças). Sem registros, os painéis exibem estado vazio. As métricas do agente em `src/data/referenceData.ts` ainda são estáticas.
