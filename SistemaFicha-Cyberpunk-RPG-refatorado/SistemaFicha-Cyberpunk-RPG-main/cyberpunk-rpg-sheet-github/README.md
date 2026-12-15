# NETSHELL.OS // Ficha Digital Cyberpunk RPG

Aplicação full-stack em **Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (Auth & PostgreSQL)** para gerenciamento de fichas de RPG Cyberpunk multiusuário com controle de acesso **Jogador (`player`)** e **Mestre (`gm`)**.

---

## Arquitetura

- **`src/services/`** — Camada isolada de acesso a dados e APIs:
  - `supabase/` — Clients browser e server (`@supabase/ssr`).
  - `server/` — Pool PostgreSQL (`db.ts`), autenticação/RBAC (`auth.ts`) e queries SQL centralizadas (`characterQueries.ts`) separando listagens leves (sem `sheet_data`) de leitura completa por ID.
  - `client/` — Cliente HTTP tipado (`characterService.ts`) com validação pré-envio contra imagens Base64.
- **`src/lib/`** — Regras puras de domínio e utilitários:
  - `validation/imageUrl.ts` — Bloqueia `data:image` / Base64 e aceita apenas URLs `http://` ou `https://` (ou vazio).
  - `sheet/` — Cálculos derivados (`calculations.ts`), mutações puras (`mutations.ts`), normalização/importação/exportação JSON (`normalize.ts`) e templates (`defaultData.ts`).
- **`src/hooks/` & `src/context/`** — Gerenciamento de estado otimista com auto-save por **debounce (1,5s)** e flush automático ao sair da aba, sem polling agressivo (`setInterval`).
- **`src/components/`** — Componentes visuais Cyberpunk reutilizáveis (`CharacterAvatar` / `SafeCyberImage` com fallback automático para links quebrados, cards leves para Hub/GM e abas da ficha).

---

## Variáveis de Ambiente (`.env.local`)

Mantidas 100% compatíveis com o banco Supabase existente:

```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sua-chave-publica
DATABASE_URL=postgresql://...
```

---

## Scripts

```bash
npm install
npm run typecheck
npm run dev
npm run build
```
