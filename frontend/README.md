# Clinora — frontend

React + TypeScript (Vite), Tailwind CSS v4, React Router, TanStack Query, recharts e lucide-react.

## Como rodar

```bash
cp .env.example .env      # ajuste VITE_API_URL se a API não estiver em http://localhost:8000/api
npm install
npm run dev               # http://localhost:5173
```

A API Django precisa estar rodando (veja `../backend`). O backend libera CORS para `http://localhost:5173`.
Se a porta 5173 estiver ocupada, rode em outra porta usando o proxy do Vite (sem CORS):

```bash
VITE_API_URL=/api npx vite --port 5180      # no Git Bash: MSYS_NO_PATHCONV=1 VITE_API_URL=/api ...
```

Login de demonstração (com o seed): `admin@clinora.dev` / `clinora123`.

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — checagem de tipos + build de produção (`dist/`)
- `npm run lint` — oxlint

## Estrutura

```
src/
  api/          cliente HTTP (JWT + refresh) e um módulo por área do backend
  types/        interfaces que espelham os serializers
  components/
    ui/         Button, Input, Select, Modal/Drawer, Card, Badge, Table, Tabs, Toast…
    appointments/ patients/ ai/   componentes de domínio compartilhados
  layouts/      AppLayout (trilho de módulos + menu lateral + barra superior), nav.ts, guards
  pages/<módulo>/  uma pasta por página, com subcomponentes em components/
  hooks/        useAuth/useCan, useAction (mutação + toast + invalidação), lookups
  lib/          format.ts (R$ a partir de centavos, datas pt-BR, telefone), labels
```

Páginas públicas: `/login`, `/cadastro`, `/agendar/:slug`, `/formulario/:token`, `/pesquisa/:token`.
Painel da TV (logado, sem menu): `/painel`.
