#!/bin/bash

# Database Setup Script for TJ Chat MVP
echo "🗄️ Setting up TJ Chat Database..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Stop existing containers if running
echo "🛑 Stopping existing containers..."
docker-compose down

# Start PostgreSQL container
echo "🚀 Starting PostgreSQL container..."
docker-compose up -d

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 10

# Check if PostgreSQL is accepting connections
until docker exec tj_chat pg_isready -U postgres > /dev/null 2>&1; do
    echo "⏳ Waiting for PostgreSQL to be ready..."
    sleep 2
done

echo "✅ PostgreSQL is ready!"
echo "📊 Database Details:"
echo "   Host: localhost"
echo "   Port: 5432"
echo "   Database: tj_chat"
echo "   User: postgres"
echo "   Password: postgres"

echo ""
echo "🔧 Next steps:"
echo "1. Copy .env.example to .env: cp .env.example .env"
echo "2. Install dependencies: npm install"
echo "3. Start the application: npm run dev"
echo ""
echo "🔍 To check database status: docker ps"
echo "🗄️ To access database directly: docker exec -it tj_chat psql -U postgres -d tj_chat"