# TJ MVP Chat - Backend com PostgreSQL

Backend de chatbot jurídico com sistema de conversa guiada usando Node.js, TypeScript, Express, PostgreSQL e Google Gemini AI.

## 🤖 **Funcionalidades**

- **Conversa Guiada**: Sistema de 4 estágios para orientação jurídica empática
- **Chat Geral**: Responde qualquer tipo de pergunta usando Google Gemini AI
- **Personas Específicas**: Otimizado para atender vulneráveis sociais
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

**Request (Modo Guiado):**

```json
{
  "sessionId": "unique-session-id",
  "message": "Meu banco está me cobrando uma taxa que nunca contratei",
  "useGuidedMode": true
}
```

**Response (Modo Guiado):**

```json
{
  "success": true,
  "sessionId": "unique-session-id",
  "response": "Entendo que você está enfrentando uma cobrança indevida do banco. Isso é realmente frustrante e você tem direitos que podem te ajudar. Vamos resolver isso juntos, passo a passo...",
  "stage": "OPTIONS",
  "needsUserInput": true,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**Request (Modo Geral):**

```json
{
  "sessionId": "unique-session-id",
  "message": "Qual é a capital da França?",
  "useGuidedMode": false
}
```

**Response (Modo Geral):**

```json
{
  "success": true,
  "sessionId": "unique-session-id",
  "response": "A capital da França é Paris.",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### `GET /api/chat/history/:sessionId`

Obtém o histórico completo da conversa com informações do estágio atual.

**Response:**

```json
{
  "success": true,
  "sessionId": "unique-session-id",
  "history": [...],
  "messageCount": 4,
  "currentStage": "DETAILS",
  "context": {
    "problemType": "cobrança_indevida",
    "selectedOption": "procon"
  }
}
```

### `GET /api/chat/status/:sessionId`

Obtém o status atual da conversa.

### `POST /api/chat/reset/:sessionId`

Reseta uma conversa guiada para o estágio inicial.

**Response:**

```json
{
  "success": true,
  "message": "Conversa guiada resetada com sucesso",
  "sessionId": "unique-session-id",
  "newStage": "CONFIRMATION"
}
```

### `GET /health`

Health check da aplicação.

## 🧭 Sistema de Conversa Guiada

O chatbot implementa um sistema de conversa guiada em 4 estágios:

### Estágios da Conversa

1. **CONFIRMATION**

   - Confirma e contextualiza o problema do usuário
   - Oferece empatia e validação
   - Identifica o tipo de problema automaticamente

2. **OPTIONS**

   - Apresenta 4 opções de resolução disponíveis:
     1. Negociação direta
     2. Consumidor.gov.br
     3. Procon
     4. Defensoria Pública

3. **DETAILS**

   - Explica detalhes da opção escolhida
   - Fornece informações específicas sobre custos, prazos e processos
   - Adaptado para o nível de educação da persona

4. **ACTION_PLAN**
   - Fornece um plano de ação passo a passo
   - Orientações práticas e diretas
   - Links e contatos quando necessário

### Personas Atendidas

O sistema foi otimizado para personas vulneráveis:

- **Maria da Paz**: Microempreendedora, 45 anos, ensino fundamental
- **Lucas**: Estudante, 22 anos, ensino médio
- **Juliana**: Mãe solteira, 35 anos, ensino médio
- **Carlos**: Aposentado, 68 anos, pouca familiaridade com tecnologia

### Tipos de Problemas Reconhecidos

O sistema identifica automaticamente:

- **Cobrança indevida**: Bancos, cartões, taxas não contratadas
- **Problemas de garantia**: Produtos defeituosos, assistência técnica
- **Pensão alimentícia**: Pagamento, execução, revisão
- **Perturbação do sossego**: Vizinhos, som alto, barulho
- **Direitos trabalhistas**: Demissão, rescisão, FGTS
- **Negativação indevida**: CPF sujo sem motivo, limpar nome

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
