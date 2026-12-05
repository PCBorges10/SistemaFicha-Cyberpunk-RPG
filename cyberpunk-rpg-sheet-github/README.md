# NETSHELL.OS // Ficha Digital Cyberpunk RPG (100% Netlify Full-Stack)

Aplicação web full-stack em **Next.js (App Router) + TypeScript + Tailwind CSS + Netlify Identity + Netlify Database (PostgreSQL) + Netlify Functions** para gerenciamento de fichas de RPG Cyberpunk multiusuário com sincronização em tempo real e controle de acesso **Jogador (`player`)** e **Mestre (`gm`)**.

---

## Stack 100% Netlify

- **Autenticação & RBAC:** `@netlify/identity` + evento `netlify/functions/identity.mts` (atribui automaticamente a role `player` em todo novo cadastro, bloqueando escalação de privilégio no frontend).
- **Banco de Dados PostgreSQL:** `@netlify/database` com migração automática no deploy em `netlify/database/migrations/20261205164000_create_netshell_tables.sql`.
- **API Segura (Server-Side RBAC):** Netlify Functions v2 (`netlify/functions/api-*.mts`) verificando `getUser()` e `user.roles` em toda requisição HTTP.
- **Sincronização ao Vivo & Presença:** Atualizações otimistas + auto-save com debounce + sincronização contínua bidirecional com pulso visual neon, status `NETLINK // LIVE`, presença `ONLINE/OFFLINE`, aviso `GM AO VIVO` e **Feed de Telemetria ao Vivo** na Central GM.

---

## Como Publicar e Criar sua Conta Admin (`gm`) na Netlify

> **Importante:** O **Netlify Identity não funciona em `localhost` (`next dev` ou `netlify dev`)**. Todos os fluxos de login, cadastro e roles devem ser testados em um **deploy** ou **Deploy Preview** na Netlify.

### 1. Fazer o Deploy na Netlify
1. Suba este projeto para um repositório Git (GitHub/GitLab/Bitbucket) e conecte na Netlify — **ou** faça deploy direto via CLI (`netlify deploy`).
2. Como o pacote `@netlify/database` está instalado no `package.json`, a Netlify provisionará automaticamente o banco **Netlify Database (PostgreSQL)** e aplicará a migração em `netlify/database/migrations/20261205164000_create_netshell_tables.sql` durante o deploy.

### 2. Habilitar o Netlify Identity no Painel
1. Abra o painel do seu site na Netlify:
   `https://app.netlify.com/projects/SEU-SITE/identity`
2. Clique em **Enable Identity**.
3. *(Opcional, recomendado para testes rápidos com sua mesa)* Em **Registration / Emails**, marque **Autoconfirm** para permitir que jogadores entrem imediatamente sem aguardar e-mail de confirmação.

### 3. Criar sua Conta e Promover para Mestre / Admin (`gm`)
1. Abra a URL pública do seu site na Netlify e crie sua conta normalmente em `/register`.
   - Toda conta nova recebe automaticamente a role `player` via `netlify/functions/identity.mts`.
2. No painel da Netlify, vá em **Identity → Users** (`https://app.netlify.com/projects/SEU-SITE/identity?tab=users`).
3. Clique no seu usuário → **Edit settings**.
4. No campo **Roles**, adicione **`gm`** (ou `admin`) e clique em **Save**.
5. **Atenção:** Mudanças de role no Netlify Identity **não têm efeito imediato na sessão atual** (pois as roles ficam gravadas no JWT `nf_jwt`). **Saia e faça login novamente** (ou clique em **Atualizar Permissões** para renovar o token) — você será direcionado automaticamente para **`/gm` (Central de Comando do Mestre)**.

---

## Estrutura do Projeto

- `netlify.toml` — Configuração de build Next.js e diretório de Netlify Functions.
- `netlify/database/migrations/` — Migrações SQL aplicadas automaticamente no deploy do Netlify Database.
- `netlify/functions/identity.mts` — Event handler (`userSignup`) que define a role padrão `player`.
- `netlify/functions/api-characters.mts` — CRUD de personagens com validação server-side de `owner_id` ou role `gm`.
- `netlify/functions/api-gm.mts` — Endpoint restrito (`403` para não-GMs) da Central de Comando do Mestre.
- `netlify/functions/api-presence.mts` — Heartbeat de presença (`ONLINE / OFFLINE` e `GM AO VIVO`).
- `src/context/AuthContext.tsx` — Sessão `@netlify/identity`, `handleAuthCallback()`, `getSettings()` e `refreshSession()`.
- `src/hooks/useRealtimeCharacter.ts` & `src/hooks/useGMRealtimeRoster.ts` — Sincronização bidirecional ao vivo, pulso visual e feed de telemetria.
- `src/app/` — Rotas `/login`, `/register`, `/characters`, `/sheet/[id]`, `/gm` e `/unauthorized`.
