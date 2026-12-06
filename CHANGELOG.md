# Changelog

## [2.0.0] - 2026-12-06 - Refatoração completa

### 🐛 Bugs corrigidos
- **Estado da conversa guiada só em memória** (`Map`): era perdido a cada restart e não funcionava com mais de uma instância. Agora fica em `conversations.current_node` / `collected_data`, como o README já descrevia.
- **Rate limit nunca aplicado**: o `apiLimiter` era criado, mas não registrado com `app.use`.
- **Shutdown duplicado**: handlers de SIGINT/SIGTERM em dois arquivos chamavam `pool.end()` duas vezes. O servidor HTTP também não era fechado.
- **Crash** `Cannot read properties of undefined (reading 'toLowerCase')` em `getOptionDetails` quando `selectedOption` era indefinido.
- **Classificação errada**: a primeira keyword por substring decidia ("pai" casava com "país") e tudo que não casava ia para "Danos Morais". Agora a classificação é por pontuação, com palavra inteira e sem acentos, usa o Gemini como reserva e, se ainda assim não identificar, pergunta ao usuário.
- **"sim" detectado por substring**: "assim", "simples", "não sei se é ok" avançavam para o plano de ação.
- **Escolha de opção**: qualquer número na frase virava escolha ("tenho 2 filhos" → opção 2), e palavras-chave podiam devolver opções de outra categoria.
- **Conversa travada** em ACTION_PLAN depois do plano; em DETAILS, um "não" regerava a mesma explicação.
- **Race condition** ao criar conversa (SELECT + INSERT) e ao atualizar o estado: agora há upsert atômico e lock otimista (`version`, HTTP 409).
- **Ordem de mensagens** ambígua: coluna `seq` (identity).
- `/status` retornava `lastActivity = agora` em vez da última atividade real.
- `llmClient` lançava exceção no import sem `GOOGLE_API_KEY`, derrubando a API inteira.
- O modo geral (`useGuidedMode: false`) documentado no README não existia.
- Dados da base: link do PROCON apontava para o consumidor.gov.br; o link do CEJUSC em Acidentes apontava para a página de notificação do CNJ; URLs tinham `utm_source=chatgpt.com`; "Ação Cível Pública" (termo incorreto) foi substituída por "Justiça Comum".

### ✨ Melhorias
- Arquitetura em camadas (domain / services / repositories / http / llm) com injeção de dependências.
- O LLM só humaniza o texto: listas, passos, custos e links são determinísticos. Fallback quando o LLM falha (`degraded: true`).
- Chamadas ao LLM em paralelo e com timeout. Migração para o SDK `@google/genai` (o `@google/generative-ai` foi descontinuado).
- Proteção contra prompt injection (instrução de sistema + delimitação da mensagem).
- Env validado com Zod; Helmet; CORS configurável; limite de payload; erros padronizados com `requestId`.
- Logs estruturados (pino) sem conteúdo das mensagens dos usuários (LGPD).
- `DELETE /api/chat/:sessionId` e `GET /health/ready`.
- Migrations versionadas com advisory lock.
- Express 5, TypeScript estrito, tsx, Dockerfile multi-stage e compose com volume e healthcheck.
- 60 testes (unitários, API e integração com Postgres).

### 🗑️ Removido
- `knowledge.ts`, `typeIdentifier.ts` e `agents/*.disabled` (código morto e duplicado).
- Dependências `dotenv` (usamos `process.loadEnvFile`) e `ts-node-dev` (sem manutenção).

## Histórico anterior

## [2025-10-12] - Cleanup Completo

### 🔧 Correções

- ✅ Removida função `handleGuidedConversation` duplicada em `src/routes/chat.ts`
- ✅ Corrigido erro de compilação TypeScript

### ✨ Melhorias - Sistema de Múltiplas Mensagens

#### Problema Anterior

As respostas eram muito longas e agressivas para o usuário. Exemplo:

- Uma única mensagem gigante com introdução + lista de opções
- Difícil de ler no frontend
- Ruim para UX em mobile

#### Solução Implementada

Sistema agora retorna **array de mensagens** ao invés de string única:

```json
{
  "success": true,
  "sessionId": "abc123",
  "messages": [
    "Para resolver isso de forma extrajudicial, você tem algumas opções:",
    "1. **Negociação Direta**\n2. **Consumidor.gov.br**\n3. **PROCON**\n4. **Defensoria Pública**\n\nQual dessas opções você quer conhecer melhor?"
  ],
  "stage": "OPTIONS",
  "needsUserInput": true
}
```

#### Arquivos Modificados

- `src/types/index.ts` - Mantido limpo
- `src/core/guidedConversation.ts`:
  - Interface `GuidedResponse` agora tem `messages: string[]` ao invés de `message: string`
  - Removidos comentários desnecessários
- `src/core/llmClient.ts`:

  - Função `generateGuidedResponse` agora retorna `Promise<string[]>`
  - Etapa OPTIONS dividida em 2 prompts:
    1. Mensagem de transição (introdução)
    2. Lista de opções + pergunta
  - Outras etapas podem retornar 1 ou mais mensagens conforme necessário

- `src/routes/chat.ts`:

  - Função `handleGuidedConversation` atualizada para trabalhar com arrays
  - Endpoint POST agora:
    - Salva cada mensagem do array no banco
    - Retorna `messages: string[]` na response
  - Removidos comentários JSDoc verbosos

- `src/config/database.ts`:
  - Removidos comentários JSDoc desnecessários
  - Código mantido limpo e legível

### 🎯 Benefícios para UX

1. **Mensagens Quebradas**: Frontend pode renderizar cada mensagem separadamente
2. **Melhor Timing**: Pode mostrar mensagens com delay entre elas (typing effect)
3. **Mobile-Friendly**: Mensagens menores são mais fáceis de ler em telas pequenas
4. **Flexibilidade**: Algumas etapas podem ter 1 mensagem, outras 2 ou mais

### 📦 Compatibilidade

- ✅ Todas as mensagens são salvas no banco de dados
- ✅ Histórico mantém todas as mensagens
- ✅ Backward compatible - endpoints antigos continuam funcionando

### 🧪 Como Testar

```bash
# Iniciar servidor
npm run dev

# Em outro terminal, rodar teste
./test-flow.sh

# Ou manualmente:
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Preciso de ajuda com cobrança indevida", "sessionId": "test123"}'
```

### 📊 Response Example

```json
{
  "success": true,
  "sessionId": "session_1697112000000_abc123",
  "messages": [
    "Entendi sua frustração. Cobrança indevida é um problema comum e tem solução.",
    "Para resolver de forma extrajudicial, você tem estas opções:\n\n1. **Negociação Direta**\n2. **Consumidor.gov.br**\n3. **PROCON**\n4. **Defensoria Pública**\n\nQual você gostaria de conhecer?"
  ],
  "stage": "OPTIONS",
  "needsUserInput": true,
  "timestamp": "2025-10-12T10:00:00.000Z"
}
```

### 🚀 Próximos Passos (Sugestões)

1. Frontend implementar renderização de múltiplas mensagens
2. Adicionar typing effect entre mensagens
3. Considerar adicionar delay configurável entre mensagens
4. Adicionar testes automatizados E2E
