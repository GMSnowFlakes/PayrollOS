#!/usr/bin/env bash
set -e

echo "→ Setting up PostgreSQL database..."
createdb payrollos 2>/dev/null || true

echo "→ Configuring environment..."
CODESPACE_URL="https://${CODESPACE_NAME}-3000.app.github.dev"
SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")

cat > apps/web/.env << EOF
DATABASE_URL=postgresql://postgres@localhost/payrollos
REDIS_URL=redis://localhost:6379
NEXTAUTH_SECRET=${SECRET}
NEXTAUTH_URL=${CODESPACE_URL}
EOF

echo "→ Installing dependencies..."
pnpm install

echo "→ Generating Prisma client..."
cd packages/db && pnpm db:generate && cd ../..

echo "→ Pushing database schema..."
cd packages/db && pnpm db:push && cd ../..

echo "→ Seeding demo data..."
cd packages/db && pnpm db:seed && cd ../..

echo "→ Building app..."
cd apps/web && pnpm build && cd ../..

echo ""
echo "✅ PayrollOS is ready!"
echo "   Super Admin : superadmin@demo.com / Admin123!"
echo "   Company Admin: admin@demo.com / Admin123!"
echo "   URL: ${CODESPACE_URL}"
cd apps/web && pnpm start
