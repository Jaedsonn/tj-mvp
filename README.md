# TJ MVP Chat - Backend com PostgreSQL

Backend de chatbot geral usando Node.js, TypeScript, Express, PostgreSQL e Google Gemini AI.

## 🤖 **Funcionalidades**

- **Chat Geral**: Responde qualquer tipo de pergunta usando Google Gemini AI
- **Histórico de Conversa**: Mantém contexto das conversas anteriores
- **Armazenamento Persistente**: PostgreSQL para histórico de mensagens
- **API RESTful**: Endpoints simples e intuitivos
- **TypeScript**: Tipagem completa para maior segurança

## 🚀 Configuração Rápida

### 1. Pré-requisitos

- Node.js (versão 18+)
- Docker e Docker Compose
- Git

### 2. Instalação

```bash
# Clone e entre no diretório
cd /home/jaedson/Private/tj_mvp/chat

# Instale as dependências
npm install

# Configure o banco de dados
./setup-db.sh

# Configure as variáveis de ambiente
cp .env.example .env
# Edite o .env com suas configurações
```

### 3. Executar o Projeto

```bash
# Modo desenvolvimento
npm run dev

# Build para produção
npm run build
npm start
```

## 🗄️ Database Schema

### Tabelas Criadas

#### `conversations`

- `id` (UUID, PK) - ID único da conversa
- `session_id` (VARCHAR) - ID da sessão do usuário
- `current_node` (VARCHAR) - Estado atual da conversa
- `collected_data` (JSONB) - Dados coletados na conversa
- `created_at` (TIMESTAMP) - Data de criação
- `updated_at` (TIMESTAMP) - Última atualização

#### `messages`

- `id` (UUID, PK) - ID único da mensagem
- `conversation_id` (UUID, FK) - Referência à conversa
- `role` (VARCHAR) - Tipo da mensagem ('user' ou 'model')
- `content` (TEXT) - Conteúdo da mensagem
- `created_at` (TIMESTAMP) - Data de criação

## 📋 Variáveis de Ambiente

```bash
# API do Google Gemini
GOOGLE_API_KEY=sua_chave_aqui

# Configuração do Banco
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=tj_chat

# Servidor
PORT=3000
NODE_ENV=development
```

## 🔧 Comandos Úteis

### Docker/Database

```bash
# Iniciar banco
docker-compose up -d

# Parar banco
docker-compose down

# Ver logs do banco
docker-compose logs -f

# Acessar banco diretamente
docker exec -it tj_chat psql -U postgres -d tj_chat
```

### Aplicação

```bash
# Desenvolvimento com reload automático
npm run dev

# Build do TypeScript
npm run build

# Limpar build
npm run clean

# Produção
npm start
```

## 🗂️ Estrutura de Arquivos

```
src/
├── index.ts              # Entry point do servidor
├── types/                # Definições de tipos TypeScript
│   └── index.ts
├── config/               # Configurações
│   └── database.ts       # Configuração PostgreSQL
├── models/               # Modelos de dados
│   └── database.ts       # Models do banco
├── core/                 # Funcionalidades principais
│   ├── stateManager.ts   # Gerenciamento de estado
│   └── llmClient.ts      # Cliente da API Gemini
├── agents/               # Agentes de IA
│   ├── orchestrator.ts   # Orquestrador principal
│   └── dataCollector.ts  # Coletor de dados
└── routes/               # Rotas da API
    └── chat.ts           # Endpoints de chat
```

## 🌐 API Endpoints

### `POST /api/chat`

Endpoint principal para conversa com o chatbot.

**Request:**

```json
{
  "sessionId": "unique-session-id",
  "message": "Preciso decidir qual carro comprar"
}
```

**Response:**

```json
{
  "sessionId": "unique-session-id",
  "message": "Entendi que você precisa decidir sobre um carro. Qual é o seu orçamento?",
  "currentNode": "coletando_orcamento",
  "collectedData": {
    "objetivo": "decidir qual carro comprar"
  }
}
```

### `GET /api/chat/status/:sessionId`

Obter status atual da conversa.

### `GET /health`

Health check da aplicação.

## 🧠 Como Funciona

1. **Recebe Pergunta** → Usuário envia qualquer tipo de pergunta
2. **Contexto** → Sistema carrega histórico da conversa (opcional)
3. **Gemini AI** → Processa a pergunta usando Google Gemini
4. **Resposta** → Retorna resposta contextualizada
5. **Armazena** → Salva conversa no PostgreSQL para histórico

## 🔍 Troubleshooting

### Banco de dados não conecta

```bash
# Verificar se o Docker está rodando
docker ps

# Verificar logs do PostgreSQL
docker-compose logs postgres

# Testar conexão
docker exec tj_chat pg_isready -U postgres
```

### Erro de porta 5432 ocupada

```bash
# Ver o que está usando a porta
sudo lsof -i:5432

# Parar serviços PostgreSQL locais
sudo systemctl stop postgresql
```

### TypeScript compilation errors

```bash
# Limpar e rebuildar
npm run clean
npm install
npm run build
```

## 📝 Desenvolvimento

### Adicionando novos estados de conversa

1. Atualizar `ConversationNode` em `src/types/index.ts`
2. Adicionar transições em `src/agents/orchestrator.ts`
3. Implementar lógica no switch case em `src/routes/chat.ts`

### Testando a API

````bash
### Testando a API
```bash
# Teste pergunta geral
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"sessionId": "test123", "message": "Qual é a capital da França?"}'

# Teste com histórico
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"sessionId": "test123", "message": "E do Brasil?", "useHistory": true}'

# Verificar status
curl http://localhost:3000/api/chat/status/test123

# Ver histórico
curl http://localhost:3000/api/chat/history/test123
````

```

## 🔒 Segurança

- Rate limiting implementado (100 req/15min por IP)
- Validação de entrada com Zod
- Sanitização de dados para PostgreSQL
- Variáveis de ambiente para credenciais
- CORS configurado para desenvolvimento

## 📊 Monitoramento

- Logs estruturados no console
- Queries SQL logadas em desenvolvimento
- Health check endpoint
- Métricas de conexão com banco
```
