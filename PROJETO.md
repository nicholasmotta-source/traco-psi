# Traço Psi — Contexto do Projeto

> Cuidado, prontuários e gestão simples para a clínica psi.

## Links & Infraestrutura
- **App (PWA em produção):** https://traco-psi.vercel.app
- **Instalação mobile:** https://traco-psi.vercel.app/instalar
- **Questionário:** https://traco-psi.vercel.app/questionario
- **Centro de Operações (Admin):** https://traco-psi.vercel.app/centrodeoperacoes
- **Privacidade (LGPD):** https://traco-psi.vercel.app/privacidade
- **Termos de Uso:** https://traco-psi.vercel.app/termos
- **GitHub (deploy automático na Vercel):** https://github.com/nicholasmotta-source/traco-psi (branch `main`)
- **Vercel:** projeto `traco-psi` (team `sr-t1`), conectado ao GitHub
- **Supabase:** projeto `sxivyguwimnqvkicftpd` (`https://sxivyguwimnqvkicftpd.supabase.co`)
- **Admin principal:** `nicholas.motta@gmail.com`

## Variáveis de Ambiente (não versionadas)
- `NEXT_PUBLIC_SUPABASE_URL` (Vercel + `.env.local`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Vercel + `.env.local`)
- `ENCRYPTION_KEY` (apenas servidor Vercel Secret — chave mestra AES-256-GCM; backup salvo pelo usuário no Bitwarden)

## Stack & Organização
- **Next.js 15 (App Router) + TypeScript + Tailwind CSS + Lucide + SheetJS (`xlsx`)**
- `src/components/`:
  - `ConsultorioApp.tsx` — shell principal, navegação, sync em nuvem e estado global
  - `AuthGate.tsx` — login/cadastro, recuperação de senha, trava de 3/5 tentativas (5 min)
  - `TodayView.tsx` + `SessionAlertsBanner.tsx` — resumo do dia, alertas de sessão próxima e sem baixa
  - `ScheduleView.tsx` — grade semanal, visão Mês e Lista com projeção automática de recorrências semanais/quinzenais
  - `PatientsView.tsx` — cadastro completo, edição, lista de espera, prontuário e horário fixo no cadastro
  - `SessionRecordModal.tsx` — registro estruturado de sessão (sem IA em nuvem) com ditado por voz
  - `FinanceView.tsx` — fechamento mensal/avulso, cobranças em aberto, CSV Receita Saúde v2.1 com validação real de CPF
  - `DocumentsView.tsx` — modelos prontos e personalizados com impressão/PDF
  - `ReportsView.tsx` — análise mensal/anual (faturamento, ticket médio, idade, gênero, origem)
  - `ImportModal.tsx` — importador `.xlsx/.xls/.csv`/colar em 2 etapas com múltiplas abas
  - `SettingsModal.tsx` — dados do consultório, CPF/CRP/Cidade, mensagens automáticas WhatsApp, sala compartilhada, backup `.json` e suporte
- `src/app/api/workspace/route.ts` + `src/lib/serverCrypto.ts` — criptografia **AES-256-GCM** em repouso + trava anti-sobrescrita vazia (`HTTP 409`)
- `src/lib/receitaSaude.ts` — gerador CSV oficial de 16 colunas do Manual Receita Saúde v2.1 (ocupação `255`)
- `supabase/schema.sql` — schema SQL com RLS, constraints e funções admin (`psico_is_admin`, `psico_admin_stats`)

## Pendências / Próximos passos opcionais
- Revisão jurídica de `/privacidade` e `/termos` antes de venda comercial
- Custom SMTP no Supabase (para personalizar remetente e templates de e-mail)
- Supabase Pro (US$ 25/mês) quando entrar em operação comercial (backups diários automáticos)
- Login com Google (quando criar conta Google dedicada do Traço Psi)
- Travar salvamento de CPF inválido no inline `"Inserir CPF agora"` em `FinanceView.tsx`
- Limpar arquivos antigos não usados (`src/lib/googleDrive.ts`, `src/lib/sessionExtractor.ts`)
