#!/bin/bash
# Rice Mill ERP Backend - Quick Start Guide

echo "🚀 Rice Mill ERP - Backend Server Setup"
echo "======================================="
echo ""

# Step 1: Check Node.js
echo "✅ Checking Node.js installation..."
node --version
npm --version
echo ""

# Step 2: Check if node_modules exists
if [ ! -d "backend/node_modules" ]; then
    echo "⚠️  Node modules not found. Installing..."
    cd backend
    npm install --registry https://registry.npmmirror.com
    cd ..
else
    echo "✅ Node modules found"
fi
echo ""

# Step 3: Check if dist exists
if [ ! -d "backend/dist" ]; then
    echo "⚠️  Build directory not found. Building..."
    cd backend
    npm run build
    cd ..
else
    echo "✅ Build directory found"
fi
echo ""

# Step 4: Database setup options
echo "📦 Database Options:"
echo "  Option 1: Run with Docker (recommended)"
echo "    docker-compose up -d"
echo ""
echo "  Option 2: MySQL already running on localhost:3306"
echo "    Continue below"
echo ""

# Step 5: Start the server
echo "🎯 Starting backend server..."
echo ""
echo "To start the server, run:"
echo ""
echo "  cd backend"
echo "  npm start          # Production mode"
echo "  npm run start:dev  # Development mode (auto-reload)"
echo ""
echo "Server will start on: http://localhost:3000"
echo ""

# Step 6: Test the API
echo "🧪 Test the API:"
echo ""
echo "  curl http://localhost:3000"
echo ""

# Step 7: Available endpoints
echo "📋 Available Endpoints (Phase 1):"
echo ""
echo "  Company Management:"
echo "    POST   /companies           - Create company"
echo "    GET    /companies           - List companies"
echo "    GET    /companies/:id       - Get company"
echo "    PATCH  /companies/:id       - Update company"
echo ""
echo "  Mill Management:"
echo "    POST   /mills              - Create mill"
echo "    GET    /mills/:companyId   - List mills"
echo ""
echo "  Role Management:"
echo "    POST   /roles              - Create role"
echo "    GET    /roles/:companyId   - List roles"
echo "    GET    /roles/:id          - Get role"
echo ""
echo "  Employee Management:"
echo "    POST   /employees          - Create employee"
echo "    GET    /employees/:companyId - List employees"
echo ""
echo "  Permission Management:"
echo "    GET    /permissions        - List permissions"
echo "    POST   /permissions        - Create permission"
echo ""

echo "✅ Setup complete! Ready to start the server."
echo ""
