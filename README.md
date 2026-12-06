# TJ MVP Chat: Backend com PostgreSQL

Backend de chatbot de **orientação jurídica guiada** para pessoas em situação de vulnerabilidade, feito com Node.js, TypeScript, Express 5, PostgreSQL e Google Gemini.

## 🤖 Funcionalidades

- **Conversa guiada em 4 estágios** (CONFIRMATION → OPTIONS → DETAILS → ACTION_PLAN)
- **Conteúdo jurídico determinístico**: opções, passos, custos e links vêm da base de conhecimento, e o LLM só humaniza o texto (não inventa prazos nem links)
- **Funciona sem IA**: se o Gemini falhar ou não estiver configurado, o modo guiado usa textos de reserva
- **Chat geral** (`useGuidedMode: false`) com histórico da conversa
- **Estado persistido no PostgreSQL** (sobrevive a reinícios), com lock otimista contra requisições simultâneas
- **Segurança**: validação com Zod, rate limit, Helmet, CORS configurável, limite de payload, proteção contra prompt injection, sem conteúdo de usuário nos logs
- **LGPD**: endpoint para apagar todos os dados de uma sessão
- **Testes**: unitários, de API (supertest) e de integração com Postgres

## 🚀 Começando

Pré-requisitos: Node.js 20.12+ e Docker.

```bash
npm install
cp .env.example .env        # preencha GOOGLE_API_KEY (opcional)
docker compose up -d        # sobe o PostgreSQL
npm run dev                 # as migrations rodam sozinhas na inicialização
```

Sem Docker, para testar rapidamente: `STORAGE=memory npm run dev`.

Para subir API + banco em containers: `docker compose --profile app up -d --build`.

### Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Desenvolvimento com reload (tsx) |
| `npm run build` / `npm start` | Build e execução de produção |
| `npm test` | Testes (os de Postgres rodam se `TEST_DATABASE_URL` estiver definido) |
| `npm run typecheck` | Checagem de tipos de `src` e `tests` |

## 📋 Variáveis de ambiente

Veja [.env.example](.env.example). Todas são validadas na inicialização: um valor inválido faz o servidor falhar logo, com mensagem clara.

| Variável | Padrão | Descrição |
|---|---|---|
| `GOOGLE_API_KEY` | (vazio) | Chave do Gemini. Sem ela, o modo guiado usa textos de reserva e o modo geral retorna 503 |
| `GEMINI_MODEL` | `gemini-flash-latest` | Modelo usado |
| `LLM_TIMEOUT_MS` | `15000` | Timeout por chamada ao LLM |
| `DATABASE_URL` ou `DB_*` | localhost | Conexão com o PostgreSQL |
| `STORAGE` | `postgres` | `memory` para desenvolvimento sem banco |
| `CORS_ORIGIN` | `*` | Origens permitidas, separadas por vírgula |
| `TRUST_PROXY` | `0` | Nº de proxies à frente da API (necessário para o rate limit por IP funcionar atrás de proxy) |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` | `100` / 15 min | Rate limit por IP em `/api` |

## 🗂️ Arquitetura

```
src/
├── server.ts                 # Composition root: monta dependências, sobe o servidor, shutdown
├── config/env.ts             # Variáveis de ambiente validadas com Zod
├── lib/                      # logger (pino) e erros de aplicação
├── db/                       # pool do pg e migrations versionadas
├── domain/                   # Regras de negócio PURAS (sem I/O)
│   ├── knowledgeBase.ts      # Categorias, opções, passos, custos e links
│   ├── classifier.ts         # Classificação do problema por pontuação de keywords
│   ├── intent.ts             # Escolha de opção, sim/não, despedida
│   ├── guidedFlow.ts         # Máquina de estados da conversa guiada
│   ├── templates.ts          # Textos fixos e de reserva
│   └── prompts.ts            # Prompts do LLM
├── llm/                      # Interface LlmClient, Gemini e classificador híbrido
├── repositories/             # Interface + Postgres + memória
├── services/chatService.ts   # Orquestra fluxo, LLM e persistência
└── http/                     # App Express, rotas, schemas e middlewares
```

As dependências apontam para dentro: `http → services → domain`. O domínio não conhece Express, Postgres nem Gemini, e é isso que permite testá-lo sem banco nem rede.

## 🗄️ Banco de dados

`conversations`: `id` (UUID), `session_id` (único), `current_node` (estágio), `collected_data` (JSONB), `version` (lock otimista), `created_at`, `updated_at`

`messages`: `id` (UUID), `seq` (ordem garantida), `conversation_id` (FK com cascade), `role` (`user`/`model`), `content`, `created_at`

As migrations ficam em [src/db/migrate.ts](src/db/migrate.ts), são aplicadas automaticamente e usam um advisory lock (seguro com várias instâncias).

## 🌐 API

Erros sempre seguem o formato `{ "success": false, "error": { "code", "message", "details?" }, "requestId" }`.

### `POST /api/chat`

```json
{ "sessionId": "abc-123", "message": "Meu banco está me cobrando uma taxa que nunca contratei", "useGuidedMode": true }
```

- `sessionId` (opcional): 1 a 128 caracteres `[A-Za-z0-9_-]`. Se omitido, é gerado e devolvido.
- `message`: 1 a 2000 caracteres.
- `useGuidedMode` (padrão `true`).

```json
{
  "success": true,
  "sessionId": "abc-123",
  "mode": "guided",
  "messages": ["Entendi, sinto muito...", "Estas são as opções...\n1. **PROCON**..."],
  "response": "(as mensagens unidas, para compatibilidade)",
  "stage": "OPTIONS",
  "needsUserInput": true,
  "context": { "problemType": "dividas_consumo" },
  "degraded": false,
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

`degraded: true` indica que o LLM falhou e foram usados textos de reserva.

| Status | Quando |
|---|---|
| 400 | Corpo inválido ou JSON malformado |
| 409 | Duas mensagens da mesma sessão ao mesmo tempo: reenviar |
| 429 | Rate limit |
| 503 | Modo geral sem LLM disponível |

### Outros endpoints

| Método e rota | Descrição |
|---|---|
| `GET /api/chat/history/:sessionId?limit=100` | Histórico, estágio atual e contexto (404 se não existir) |
| `GET /api/chat/status/:sessionId` | Status, estágio e última atividade real |
| `POST /api/chat/reset/:sessionId` | Volta a conversa para CONFIRMATION (mantém o histórico) |
| `DELETE /api/chat/:sessionId` | Apaga conversa e mensagens (LGPD) |
| `GET /health` | Liveness |
| `GET /health/ready` | Readiness: checa banco e LLM |

## 🧭 Conversa guiada

1. **CONFIRMATION**: classifica o relato (keywords → Gemini como reserva). Se não identificar, mostra um menu de assuntos em vez de chutar uma categoria.
2. **OPTIONS**: lista as opções extrajudiciais da categoria. O usuário responde com número ("2", "a segunda", "opção 2") ou nome ("procon").
3. **DETAILS**: explica a opção. "sim" → plano; "não" → volta às opções; outra opção ("e o cartório?") → troca; pergunta ("quanto custa?") → responde e pergunta de novo.
4. **ACTION_PLAN**: passo a passo, links, custos e o caminho judicial se não resolver. Depois, "obrigado" encerra, "outras opções" volta à lista e um novo relato inicia um novo atendimento.

**Categorias**: Dívidas e Consumidor (cobrança indevida, garantia, negativação), Família (pensão, divórcio, guarda), Trabalhistas, Vizinhança (barulho, obras), Acidentes de Trânsito e Danos Morais.

**Personas**: Maria da Paz (45, microempreendedora, ensino fundamental), Lucas (22, estudante), Juliana (35, mãe solo) e Carlos (68, aposentado, pouca familiaridade com tecnologia). Por isso a linguagem é simples e o conteúdo crítico não depende do LLM.

### Adicionando uma categoria ou opção

Edite só [src/domain/knowledgeBase.ts](src/domain/knowledgeBase.ts): `keywords` para a classificação, `aliases` para reconhecer a opção pelo nome. Depois, adicione um caso em `tests/intent.test.ts`.

## 🧪 Testando

```bash
npm test

# Com integração no Postgres (use um banco descartável: as tabelas são recriadas)
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/tj_chat_test npm test
```

```bash
curl -X POST http://localhost:3000/api/chat -H "Content-Type: application/json" \
  -d '{"sessionId":"teste1","message":"Fui demitido e não recebi a rescisão"}'
```

## 🔍 Troubleshooting

- **Banco não conecta**: `docker compose ps`, `docker compose logs postgres`, `curl localhost:3000/health/ready`
- **Porta 5432 ocupada**: `sudo lsof -i:5432` e pare o Postgres local (`sudo systemctl stop postgresql`)
- **Respostas genéricas / `degraded: true`**: verifique `GOOGLE_API_KEY` e `GEMINI_MODEL` nos logs
