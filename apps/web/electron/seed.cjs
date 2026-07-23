// apps/web/electron/seed.cjs
// Clean seed for PayrollOS desktop app — admin user + minimal company only.
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('[seed] Wiping old data...');

  // Delete in dependency order
  const models = [
    'auditLog', 'notification', 'complianceFiling', 'document',
    'approvalStep', 'approvalWorkflow', 'holidayCalendar',
    'shift', 'leaveType', 'payrollRun', 'payrollPeriod',
    'compensationHistory', 'employeeGovernmentId', 'employeeProfile',
    'employee', 'user', 'company', 'reseller', 'platform',
  ];

  for (const m of models) {
    try {
      await prisma[m].deleteMany();
    } catch (_) {
      // model may not exist — ignore
    }
  }

  console.log('[seed] Creating minimal clean data...');

  // Platform
  const platform = await prisma.platform.create({
    data: { id: 'default-platform', name: 'PayrollOS' },
  });

  // Reseller
  const reseller = await prisma.reseller.create({
    data: { id: 'default-reseller', platformId: platform.id, name: 'Default' },
  });

  // Company
  const company = await prisma.company.create({
    data: {
      id: 'default-company',
      resellerId: reseller.id,
      name: 'My Company',
      countryCode: 'US',
      timezone: 'America/New_York',
      currency: 'USD',
    },
  });

  // Admin user
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  await prisma.user.create({
    data: {
      email: 'admin@payrollos.app',
      hashedPassword: adminPassword,
      role: 'COMPANY_ADMIN',
      companyId: company.id,
    },
  });

  console.log('[seed] Done — admin user + company created.');
  console.log('  Email: admin@payrollos.app');
  console.log('  Password: Admin123!');
}

main()
  .catch((e) => {
    console.error('[seed] Error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
