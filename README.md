# KingLeads — CRM Admin Panel (MVP Front-end)

Painel administrativo premium de CRM e gestão de clientes, construído com estética **Neumorphism (Soft UI)** e toques sutis de **Liquid Glass** nos gráficos.

O projeto é um **MVP front-end**: todos os dados são mockados em memória (com ações de CRUD reais na sessão), sem backend ou banco de dados.

## Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS 3** com design tokens em CSS variables (tema claro/escuro)
- **Framer Motion** para transições e microinterações
- **Recharts** para gráficos
- **Lucide React** para ícones
- **React Router 6** com rotas lazy-loaded

## Scripts

```bash
npm install
npm run dev      # servidor local em http://localhost:5173
npm run build    # type-check + build de produção (dist/)
npm run preview  # serve o build de produção
npm run lint     # oxlint
```

## Páginas

| Rota | Página | Destaques |
| --- | --- | --- |
| `/` | Dashboard | KPIs com sparklines, aquisição, conversão, origens, funil, atividades e próximos agendamentos |
| `/leads` | Leads | Tabela/cards, busca e filtros, drawer de detalhes, criar/editar/excluir, importar CSV e exportar |
| `/crm` | CRM | Kanban com 7 etapas, drag & drop nativo, drawer com progresso do funil e previsão ponderada |
| `/agendamentos` | Agendamentos | Visões mês/semana/lista, CRUD completo e vínculo opcional com lead |
| `/projetos` | Meus Projetos | Cards/lista, filtros, drawer com tarefas, progresso e notas com autosave |
| `/agente-ia` | Agente de IA | Visão geral, treinamento, automações e simulador de chat com respostas automáticas |
| `/cobrancas` | Cobrar Clientes | KPIs de faturamento, tabela de cobranças, criação, detalhe e baixa de pagamento |
| `/configuracoes` | Configurações | Abas Perfil, Aparência, Notificações, Preferências e Conta (sincronizadas na URL) |

## Recursos transversais

- Sidebar colapsável com tooltips e drawer no mobile
- Header com breadcrumb, busca global (`Ctrl/⌘ + K` ou `/`), notificações, perfil e alternância de tema
- Tema claro/escuro persistido, com transições suaves
- Toasts, modais, drawers, skeletons e estados vazios reutilizáveis
- Layout responsivo para desktop, tablet e mobile
- Dados centralizados em `AppDataContext` e stubs tipados em `services/api.ts`, prontos para troca por uma API real

## Estrutura

```
src/
  components/   # UI, layout, gráficos e blocos do dashboard
  contexts/     # Tema, UI, toasts e store de dados da aplicação
  data/         # Mock data e catálogos (status, opções, sidebar)
  hooks/        # Hooks utilitários (localStorage, media query, click outside)
  pages/        # Páginas e subcomponentes por módulo
  services/     # Contratos/stubs de API para integração futura
  types/        # Tipagens compartilhadas
  utils/        # Formatação (BRL, datas), CSV, classes e IDs
```

## Design tokens

As cores e sombras ficam em `src/index.css` e são expostas ao Tailwind em `tailwind.config.js`:

- Fundo/sidebar/superfícies: `#E9EDF2` (claro) · `#20242C` (escuro)
- Texto: `#252A34` · `#F0F2F5`
- Texto secundário: `#858D9B` · `#929BAA`
- Accent: `#5279C7` · `#7898D4`
- Sucesso `#5AAB86` · Perigo `#D97979` · Alerta `#D5A858`
