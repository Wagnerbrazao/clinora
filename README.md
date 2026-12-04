# Clinora — gestão de clínicas com IA que trabalha junto com a equipe

SaaS multi-clínica: agenda, recepção, prontuário, financeiro, comercial (CRM), WhatsApp e uma IA que **propõe** ações
(confirmar, remarcar, cobrar, responder, encaixar) e as executa depois que alguém da equipe aprova — ou sozinha, se a clínica
liberar aquele tipo de ação.

| Camada | Tecnologia |
|---|---|
| Backend | Django 5.2 + Django REST Framework, JWT (simplejwt) |
| Banco | PostgreSQL 17 (Docker, porta 5544) |
| Frontend | React 19 + Vite + TypeScript + Tailwind v4 + TanStack Query |
| IA | Claude (`claude-opus-5-5`) via SDK oficial `anthropic`, com fallback por regras quando não há chave |

## Como rodar

```bash
# 1. Banco
docker compose up -d

# 2. Backend
cd backend
python -m venv .venv && .venv/Scripts/activate        # Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env                                     # coloque ANTHROPIC_API_KEY para ligar a IA de verdade
python manage.py migrate
python manage.py seed_demo                               # clínica de demonstração
python manage.py runserver 8000

# 3. Frontend
cd ../frontend
npm install
npm run dev                                              # http://localhost:5173 (ocupada? npx vite --port 5180)
```

Login de demonstração: **admin@clinora.dev / clinora123** (PIN de assinatura: **1234**). Para ver o que cada cargo enxerga, entre também com `recepcao@clinora.dev`, `profissional@clinora.dev` ou `financeiro@clinora.dev` (mesma senha).

- Testes do backend: `cd backend && python -m pytest`
- Teste ponta a ponta pela interface (Playwright, 26 fluxos): `python manage.py seed_demo --reset` e depois `cd frontend && npm run e2e`. As falhas ficam com print em `frontend/e2e/falhas/`.
- Automações proativas (agende no cron a cada 15 min): `python manage.py run_automations`
- Recriar a demo do zero: `python manage.py seed_demo --reset`
- Site comercial: `/site` · Agendamento público: `/agendar/clinica-vida-plena`

Sem `ANTHROPIC_API_KEY` tudo funciona: o atendente de WhatsApp usa regras por palavra-chave, o escriba usa um modelo por
palavras-chave e o assistente avisa que precisa da chave. WhatsApp e pagamentos rodam em modo *sandbox/console* até que
`WHATSAPP_*` / `ASAAS_*` sejam preenchidos.

## Arquitetura (MVC + SOLID)

```
backend/
  config/            settings, rotas (/api/...)
  apps/
    core/            base multi-tenant, permissões, auditoria, eventos, portas e adaptadores de integração
    accounts/        clínica, usuários, papéis, PIN
    patients/        pacientes, linha do tempo, retornos, aniversários
    scheduling/      profissionais, serviços, agenda (máquina de estados), lista de espera, recepção, painel de chamada
    clinical/        prontuário SOAP (assinado = imutável), documentos, fotos antes/depois
    finance/         lançamentos, caixa, cobranças Pix/boleto/link, repasses, notas fiscais
    inventory/       estoque com lote e validade
    commercial/      funil de leads, campanhas, orçamentos, pacotes de sessões
    messaging/       conversas de WhatsApp, base de conhecimento, webhook
    engagement/      anamnese com assinatura, NPS, agendamento online público
    dashboard/       indicadores do dia
    ai/              fila de aprovação, agentes, escriba, assistente, automações
frontend/            SPA React (a "View")
```

**MVC no Django/DRF**

| Papel | Onde |
|---|---|
| Model | `models.py` de cada app (dados e invariantes simples) |
| Controller | `views.py` (ViewSets DRF): só validam a entrada, checam permissão e chamam serviços |
| View | `serializers.py` (formato JSON) + o SPA React |
| Regras de negócio | `services.py`: as views ficam finas e as regras podem ser testadas sem HTTP |

**SOLID na prática**

- **S (responsabilidade única).** Cada app cuida de um domínio. `services.py` guarda as regras; views e serializers não decidem nada de negócio.
- **O (aberto/fechado).**
  - Novas ações da IA entram com `@handler("KIND")` em `apps/ai/actions.py`.
  - Novas automações entram com `@runner(Trigger)` em `apps/ai/automations.py`.
  - Novos provedores (WhatsApp, gateway, NF-e, vídeo) entram como adaptadores.
  - Em nenhum desses casos é preciso alterar o código que já existe.
- **L (substituição de Liskov).** `ClaudeWhatsAppAgent` e `RuleBasedWhatsAppAgent` são intercambiáveis, assim como `ClaudeScribe` e `TemplateScribe` e os adaptadores sandbox e reais.
- **I (segregação de interfaces).** As portas são pequenas e separadas (`MessagingProvider`, `PaymentGateway`, `InvoiceProvider`, `VideoProvider`) e ficam em `apps/core/integrations/ports.py`.
- **D (inversão de dependência).** Os serviços dependem das portas. `registry.messaging()` e `registry.payments()` escolhem a implementação pela configuração, e `registry.override()` troca a implementação nos testes.
- **Eventos de domínio.** Sinais em `apps/core/events.py` desacoplam os apps. Por exemplo, uma consulta concluída gera um lançamento financeiro e envia a pesquisa de satisfação sem que `scheduling` conheça `finance` ou `engagement`.

**Multi-tenant e segurança**

- Todo modelo herda de `TenantModel`.
- O `TenantMixin` filtra cada consulta pela clínica do usuário e grava a clínica automaticamente.
- Permissões são granulares por papel (Admin, Recepção, Profissional, Financeiro), com exceções por usuário.
- Ações sensíveis ficam na auditoria: abrir prontuário, assinar, ações da IA (ator = IA ou usuário).
- Prontuário assinado com PIN não pode mais ser editado.

**IA**

- Toda ação da IA vira um registro `AiAction` com raciocínio, modelo, tokens, custo e tempo.
- A autonomia é escolhida por tipo de ação em Configurações: *automático*, *pedir aprovação* ou *desligado*.
- As chamadas ao Claude usam *effort* baixo nos fluxos rápidos e saída estruturada por JSON Schema no escriba.

## Funcionalidades inspiradas na concorrência (já incluídas)

- Agendamento online público, com o horário vindo da agenda real.
- Anamnese pré-consulta com assinatura eletrônica e consentimento LGPD.
- Pesquisa NPS pós-consulta.
- Pacotes de sessões e orçamentos.
- Fotos antes e depois.
- Indicações e aniversariantes.
- Teleconsulta (Jitsi).
- Estoque com lote e validade.
- Régua de cobrança automática.
- Lista de espera com encaixe automático.
- Painel de chamada da recepção.
- Repasse a profissionais.
- Caixa diário.
- Resumo do dia.

## Próximos passos sugeridos

- Faturamento de convênios (TISS/TUSS).
- Prescrição digital com Memed e assinatura ICP-Brasil.
- Portal ou app do paciente.
- Consulta de crédito antes de parcelar.
- Fila de tarefas (Celery/RQ) para automações e envio em massa, no lugar do cron.
