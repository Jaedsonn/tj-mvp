#!/bin/bash

# Test script for the general chat API
echo "🧪 Testing General Chat API..."

BASE_URL="http://localhost:3000"

echo ""
echo "1. Testing health endpoint..."
curl -s "${BASE_URL}/health" | jq '.'

echo ""
echo "2. Testing simple chat without history..."
curl -s -X POST "${BASE_URL}/api/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "test123",
    "message": "Qual é a capital do Brasil?",
    "useHistory": false
  }' | jq '.'

echo ""
echo "3. Testing chat with history..."
curl -s -X POST "${BASE_URL}/api/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "test123",
    "message": "E qual é a população dessa cidade?",
    "useHistory": true
  }' | jq '.'

echo ""
echo "4. Testing conversation status..."
curl -s "${BASE_URL}/api/chat/status/test123" | jq '.'

echo ""
echo "5. Testing conversation history..."
curl -s "${BASE_URL}/api/chat/history/test123" | jq '.'

echo ""
echo "✅ Test completed!"