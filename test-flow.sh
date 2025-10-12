#!/bin/bash

# Script para testar o fluxo completo de conversa guiada

BASE_URL="http://localhost:3000/api/chat"
SESSION_ID="test_session_$(date +%s)"

echo "🧪 Testando fluxo de conversa guiada"
echo "📋 Session ID: $SESSION_ID"
echo ""

# Etapa 1: CONFIRMATION
echo "1️⃣ ETAPA CONFIRMATION - Enviar problema inicial"
RESPONSE1=$(curl -s -X POST "$BASE_URL" \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"Oi, preciso de ajuda. Meu banco está me cobrando uma taxa indevida e já reclamei várias vezes mas eles não resolvem.\", \"sessionId\": \"$SESSION_ID\"}")

echo "Resposta:"
echo "$RESPONSE1" | jq -r '.messages[]'
echo ""
echo "Stage atual: $(echo "$RESPONSE1" | jq -r '.stage')"
echo ""
sleep 2

# Etapa 2: OPTIONS
echo "2️⃣ ETAPA OPTIONS - Selecionar opção"
RESPONSE2=$(curl -s -X POST "$BASE_URL" \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"Opção 2\", \"sessionId\": \"$SESSION_ID\"}")

echo "Resposta:"
echo "$RESPONSE2" | jq -r '.messages[]'
echo ""
echo "Stage atual: $(echo "$RESPONSE2" | jq -r '.stage')"
echo ""
sleep 2

# Etapa 3: DETAILS
echo "3️⃣ ETAPA DETAILS - Confirmar escolha"
RESPONSE3=$(curl -s -X POST "$BASE_URL" \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"Sim, faz sentido!\", \"sessionId\": \"$SESSION_ID\"}")

echo "Resposta:"
echo "$RESPONSE3" | jq -r '.messages[]'
echo ""
echo "Stage atual: $(echo "$RESPONSE3" | jq -r '.stage')"
echo ""
sleep 2

# Verificar histórico
echo "📜 Verificando histórico da conversa"
HISTORY=$(curl -s "$BASE_URL/history/$SESSION_ID")
echo "Total de mensagens: $(echo "$HISTORY" | jq -r '.messageCount')"
echo "Stage final: $(echo "$HISTORY" | jq -r '.currentStage')"
echo ""

echo "✅ Teste completo!"
