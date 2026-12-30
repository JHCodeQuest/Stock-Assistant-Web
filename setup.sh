#!/bin/bash
set -euo pipefail

DB_USER="${DB_USER:-joe}"
if [ -z "${DB_PASSWORD:-}" ]; then
  read -rsp "Enter PostgreSQL password for ${DB_USER}: " DB_PASSWORD
  echo
fi
if [ -z "${DB_PASSWORD}" ]; then
  echo "Error: DB_PASSWORD is required." >&2
  exit 1
fi

# 1. Setup PostgreSQL (least-privilege role owning stock_inventory)
echo "Setting up PostgreSQL..."
sudo -u postgres psql -v ON_ERROR_STOP=1 -v db_user="${DB_USER}" -v db_password="${DB_PASSWORD}" <<'SQL'
CREATE ROLE :"db_user" WITH LOGIN PASSWORD :'db_password';
SQL
sudo -u postgres createdb -O "${DB_USER}" stock_inventory

# 2. Setup Backend
echo "Setting up backend..."
cd backend
npm install
cp .env.example .env

# 3. Setup Frontend
echo "Setting up frontend..."
cd ../frontend
npm install

echo "Setup complete!"
echo "1. Start PostgreSQL: sudo service postgresql start"
echo "2. Start backend: cd backend && npm run dev"
echo "3. Start frontend: cd frontend && npm start"
