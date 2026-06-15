# PayrollOS Global — Phase 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Scaffold the Turborepo monorepo, install all dependencies, configure TypeScript, and set up the PostgreSQL database with the complete Prisma schema.

**Architecture:** Turborepo monorepo with `apps/web` (Next.js 14) and `packages/` (db, core, worker, compliance-packs). PostgreSQL via Prisma with UUID PKs, soft deletes, and full audit support.

**Tech Stack:** Node.js 20, pnpm, Turborepo, Next.js 14, TypeScript 5, Prisma 5, PostgreSQL 16, Redis, BullMQ, NextAuth.js v5, Tailwind CSS, shadcn/ui, Resend, Twilio, Cloudflare R2

---

### Task 1: Initialize Turborepo Monorepo

**Files:**
- Create: `payrollos/package.json`
- Create: `payrollos/turbo.json`
- Create: `payrollos/pnpm-workspace.yaml`
- Create: `payrollos/.gitignore`
- Create: `payrollos/tsconfig.base.json`

- [ ] **Step 1: Initialize repo**

```bash
cd "C:\Users\marcp\Downloads\Crams Creatives"
mkdir payrollos && cd payrollos
git init
pnpm init
```

- [ ] **Step 2: Install Turborepo**

```bash
pnpm add -D turbo
```

- [ ] **Step 3: Create pnpm-workspace.yaml**

```yaml
# pnpm-workspace.yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

- [ ] **Step 4: Create turbo.json**

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {},
    "type-check": {
      "dependsOn": ["^build"]
    },
    "test": {
      "dependsOn": ["^build"]
    },
    "db:generate": {
      "cache": false
    },
    "db:push": {
      "cache": false
    },
    "db:migrate": {
      "cache": false
    }
  }
}
```

- [ ] **Step 5: Create root package.json**

```json
{
  "name": "payrollos",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "turbo build",
    "dev": "turbo dev",
    "lint": "turbo lint",
    "type-check": "turbo type-check",
    "test": "turbo test",
    "db:generate": "turbo db:generate",
    "db:push": "turbo db:push",
    "db:migrate": "turbo db:migrate",
    "format": "prettier --write \"**/*.{ts,tsx,md,json}\""
  },
  "devDependencies": {
    "turbo": "latest",
    "prettier": "^3.0.0",
    "typescript": "^5.3.0"
  },
  "engines": {
    "node": ">=20.0.0",
    "pnpm": ">=8.0.0"
  }
}
```

- [ ] **Step 6: Create tsconfig.base.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "strictNullChecks": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

- [ ] **Step 7: Create .gitignore**

```
node_modules/
.next/
dist/
.turbo/
*.env
*.env.local
.env.*
!.env.example
.DS_Store
*.log
prisma/migrations/dev/
```

- [ ] **Step 8: Commit**

```bash
git add .
git commit -m "chore: initialize turborepo monorepo"
```

---

### Task 2: Create packages/db (Prisma)

**Files:**
- Create: `packages/db/package.json`
- Create: `packages/db/tsconfig.json`
- Create: `packages/db/prisma/schema.prisma`
- Create: `packages/db/src/index.ts`
- Create: `packages/db/src/client.ts`

- [ ] **Step 1: Scaffold db package**

```bash
mkdir -p packages/db/src packages/db/prisma
```

- [ ] **Step 2: Create packages/db/package.json**

```json
{
  "name": "@payrollos/db",
  "version": "0.1.0",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate deploy",
    "db:studio": "prisma studio"
  },
  "dependencies": {
    "@prisma/client": "^5.8.0"
  },
  "devDependencies": {
    "prisma": "^5.8.0",
    "typescript": "^5.3.0"
  }
}
```

- [ ] **Step 3: Create packages/db/tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 4: Create the full Prisma schema**

```prisma
// packages/db/prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── TENANCY ─────────────────────────────────────────────────────────────────

model Platform {
  id        String    @id @default(uuid())
  name      String
  config    Json      @default("{}")
  createdAt DateTime  @default(now()) @map("created_at")
  updatedAt DateTime  @updatedAt @map("updated_at")
  resellers Reseller[]
  @@map("platforms")
}

model Reseller {
  id          String    @id @default(uuid())
  platformId  String    @map("platform_id")
  name        String
  domain      String?   @unique
  brandingJson Json     @default("{}") @map("branding_json")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")
  deletedAt   DateTime? @map("deleted_at")
  platform    Platform  @relation(fields: [platformId], references: [id])
  companies   Company[]
  @@map("resellers")
}

model Company {
  id                    String    @id @default(uuid())
  resellerId            String?   @map("reseller_id")
  name                  String
  countryCode           String    @map("country_code")
  compliancePackVersion String    @default("latest") @map("compliance_pack_version")
  timezone              String    @default("UTC")
  currency              String    @default("USD")
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")
  deletedAt             DateTime? @map("deleted_at")
  reseller              Reseller? @relation(fields: [resellerId], references: [id])
  users                 User[]
  employees             Employee[]
  payrollPeriods        PayrollPeriod[]
  leaveTypes            LeaveType[]
  shifts                Shift[]
  holidayCalendars      HolidayCalendar[]
  approvalWorkflows     ApprovalWorkflow[]
  documents             Document[]
  complianceFilings     ComplianceFiling[]
  auditLogs             AuditLog[]
  notifications         Notification[]
  @@index([countryCode])
  @@map("companies")
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────

enum UserRole {
  SUPER_ADMIN
  RESELLER_ADMIN
  COMPANY_ADMIN
  PAYROLL_MANAGER
  HR_MANAGER
  MANAGER
  ACCOUNTANT
  EMPLOYEE
}

model User {
  id             String    @id @default(uuid())
  companyId      String?   @map("company_id")
  resellerId     String?   @map("reseller_id")
  email          String    @unique
  hashedPassword String?   @map("hashed_password")
  role           UserRole  @default(EMPLOYEE)
  mfaEnabled     Boolean   @default(false) @map("mfa_enabled")
  mfaSecret      String?   @map("mfa_secret")
  createdAt      DateTime  @default(now()) @map("created_at")
  updatedAt      DateTime  @updatedAt @map("updated_at")
  deletedAt      DateTime? @map("deleted_at")
  company        Company?  @relation(fields: [companyId], references: [id])
  employee       Employee?
  approvalSteps  ApprovalStep[]
  auditLogs      AuditLog[]
  @@index([companyId])
  @@index([email])
  @@map("users")
}

// ─── EMPLOYEES ────────────────────────────────────────────────────────────────

enum EmployeeStatus {
  ACTIVE
  INACTIVE
  ON_LEAVE
  TERMINATED
}

model Employee {
  id                  String          @id @default(uuid())
  companyId           String          @map("company_id")
  userId              String?         @unique @map("user_id")
  employeeNumber      String          @map("employee_number")
  status              EmployeeStatus  @default(ACTIVE)
  hireDate            DateTime        @map("hire_date")
  terminationDate     DateTime?       @map("termination_date")
  departmentId        String?         @map("department_id")
  managerId           String?         @map("manager_id")
  createdAt           DateTime        @default(now()) @map("created_at")
  updatedAt           DateTime        @updatedAt @map("updated_at")
  deletedAt           DateTime?       @map("deleted_at")
  company             Company         @relation(fields: [companyId], references: [id])
  user                User?           @relation(fields: [userId], references: [id])
  profile             EmployeeProfile?
  contacts            EmployeeContact[]
  compensationHistory CompensationHistory[]
  bankAccounts        BankAccount[]
  governmentIds       GovernmentId[]
  payrollEntries      PayrollEntry[]
  leaveBalances       LeaveBalance[]
  leaveRequests       LeaveRequest[]
  attendanceRecords   AttendanceRecord[]
  shiftAssignments    ShiftAssignment[]
  expenseClaims       ExpenseClaim[]
  documents           Document[]
  approvalRequests    ApprovalRequest[]
  @@unique([companyId, employeeNumber])
  @@index([companyId])
  @@index([status])
  @@map("employees")
}

model EmployeeProfile {
  id          String    @id @default(uuid())
  employeeId  String    @unique @map("employee_id")
  firstName   String    @map("first_name")
  lastName    String    @map("last_name")
  middleName  String?   @map("middle_name")
  dob         DateTime?
  nationality String?
  gender      String?
  addressJson Json      @default("{}") @map("address_json")
  photoUrl    String?   @map("photo_url")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")
  employee    Employee  @relation(fields: [employeeId], references: [id])
  @@map("employee_profiles")
}

model EmployeeContact {
  id          String   @id @default(uuid())
  employeeId  String   @map("employee_id")
  type        String   // 'emergency' | 'personal'
  contactJson Json     @map("contact_json")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")
  employee    Employee @relation(fields: [employeeId], references: [id])
  @@index([employeeId])
  @@map("employee_contacts")
}

enum PayFrequency {
  WEEKLY
  BIWEEKLY
  SEMIMONTHLY
  MONTHLY
}

model CompensationHistory {
  id            String       @id @default(uuid())
  employeeId    String       @map("employee_id")
  effectiveDate DateTime     @map("effective_date")
  baseSalary    Decimal      @map("base_salary") @db.Decimal(15, 2)
  currency      String       @default("USD")
  payFrequency  PayFrequency @map("pay_frequency")
  notes         String?
  createdAt     DateTime     @default(now()) @map("created_at")
  updatedAt     DateTime     @updatedAt @map("updated_at")
  employee      Employee     @relation(fields: [employeeId], references: [id])
  @@index([employeeId, effectiveDate])
  @@map("compensation_history")
}

model BankAccount {
  id            String   @id @default(uuid())
  employeeId    String   @map("employee_id")
  bankName      String   @map("bank_name")
  accountNumber String   @map("account_number")
  accountName   String   @map("account_name")
  routingNumber String?  @map("routing_number")
  isPrimary     Boolean  @default(false) @map("is_primary")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")
  deletedAt     DateTime? @map("deleted_at")
  employee      Employee @relation(fields: [employeeId], references: [id])
  @@index([employeeId])
  @@map("bank_accounts")
}

model GovernmentId {
  id         String   @id @default(uuid())
  employeeId String   @map("employee_id")
  idType     String   @map("id_type")
  idNumber   String   @map("id_number")
  countryCode String  @map("country_code")
  expiryDate DateTime? @map("expiry_date")
  createdAt  DateTime @default(now()) @map("created_at")
  updatedAt  DateTime @updatedAt @map("updated_at")
  employee   Employee @relation(fields: [employeeId], references: [id])
  @@unique([employeeId, idType])
  @@map("government_ids")
}

// ─── PAYROLL ──────────────────────────────────────────────────────────────────

enum PayrollPeriodStatus {
  OPEN
  LOCKED
  CLOSED
}

model PayrollPeriod {
  id          String              @id @default(uuid())
  companyId   String              @map("company_id")
  startDate   DateTime            @map("start_date")
  endDate     DateTime            @map("end_date")
  frequency   PayFrequency
  status      PayrollPeriodStatus @default(OPEN)
  createdAt   DateTime            @default(now()) @map("created_at")
  updatedAt   DateTime            @updatedAt @map("updated_at")
  company     Company             @relation(fields: [companyId], references: [id])
  payrollRuns PayrollRun[]
  @@index([companyId, startDate])
  @@map("payroll_periods")
}

enum PayrollRunStatus {
  PENDING
  PROCESSING
  PREVIEW
  AWAITING_APPROVAL
  APPROVED
  FINALIZED
  FAILED
  CANCELLED
}

model PayrollRun {
  id              String           @id @default(uuid())
  payrollPeriodId String           @map("payroll_period_id")
  status          PayrollRunStatus @default(PENDING)
  initiatedBy     String           @map("initiated_by")
  approvedBy      String?          @map("approved_by")
  finalizedAt     DateTime?        @map("finalized_at")
  errorMessage    String?          @map("error_message")
  jobId           String?          @map("job_id")
  createdAt       DateTime         @default(now()) @map("created_at")
  updatedAt       DateTime         @updatedAt @map("updated_at")
  payrollPeriod   PayrollPeriod    @relation(fields: [payrollPeriodId], references: [id])
  entries         PayrollEntry[]
  @@index([payrollPeriodId])
  @@map("payroll_runs")
}

model PayrollEntry {
  id               String             @id @default(uuid())
  payrollRunId     String             @map("payroll_run_id")
  employeeId       String             @map("employee_id")
  grossPay         Decimal            @map("gross_pay") @db.Decimal(15, 2)
  netPay           Decimal            @map("net_pay") @db.Decimal(15, 2)
  currency         String             @default("USD")
  workingDays      Int                @map("working_days")
  createdAt        DateTime           @default(now()) @map("created_at")
  updatedAt        DateTime           @updatedAt @map("updated_at")
  payrollRun       PayrollRun         @relation(fields: [payrollRunId], references: [id])
  employee         Employee           @relation(fields: [employeeId], references: [id])
  lineItems        PayrollLineItem[]
  contributions    ComplianceContribution[]
  taxComputation   TaxComputation?
  payslip          Payslip?
  @@unique([payrollRunId, employeeId])
  @@index([employeeId])
  @@map("payroll_entries")
}

enum LineItemDirection {
  ADD
  DEDUCT
}

model PayrollLineItem {
  id             String            @id @default(uuid())
  payrollEntryId String            @map("payroll_entry_id")
  type           String
  label          String
  amount         Decimal           @db.Decimal(15, 2)
  direction      LineItemDirection
  createdAt      DateTime          @default(now()) @map("created_at")
  payrollEntry   PayrollEntry      @relation(fields: [payrollEntryId], references: [id])
  @@index([payrollEntryId])
  @@map("payroll_line_items")
}

model Payslip {
  id             String       @id @default(uuid())
  payrollEntryId String       @unique @map("payroll_entry_id")
  fileUrl        String       @map("file_url")
  generatedAt    DateTime     @default(now()) @map("generated_at")
  deliveredAt    DateTime?    @map("delivered_at")
  payrollEntry   PayrollEntry @relation(fields: [payrollEntryId], references: [id])
  @@map("payslips")
}

// ─── COMPLIANCE ───────────────────────────────────────────────────────────────

model ComplianceContribution {
  id              String       @id @default(uuid())
  payrollEntryId  String       @map("payroll_entry_id")
  contributionType String      @map("contribution_type")
  employeeShare   Decimal      @map("employee_share") @db.Decimal(15, 2)
  employerShare   Decimal      @map("employer_share") @db.Decimal(15, 2)
  basis           Decimal      @db.Decimal(15, 2)
  createdAt       DateTime     @default(now()) @map("created_at")
  payrollEntry    PayrollEntry @relation(fields: [payrollEntryId], references: [id])
  @@index([payrollEntryId])
  @@map("compliance_contributions")
}

model TaxComputation {
  id              String       @id @default(uuid())
  payrollEntryId  String       @unique @map("payroll_entry_id")
  taxableIncome   Decimal      @map("taxable_income") @db.Decimal(15, 2)
  taxWithheld     Decimal      @map("tax_withheld") @db.Decimal(15, 2)
  taxTableRef     String       @map("tax_table_ref")
  breakdownJson   Json         @default("{}") @map("breakdown_json")
  createdAt       DateTime     @default(now()) @map("created_at")
  payrollEntry    PayrollEntry @relation(fields: [payrollEntryId], references: [id])
  @@map("tax_computations")
}

model ComplianceFiling {
  id          String    @id @default(uuid())
  companyId   String    @map("company_id")
  period      String
  filingType  String    @map("filing_type")
  status      String    @default("pending")
  submittedAt DateTime? @map("submitted_at")
  fileUrl     String?   @map("file_url")
  notes       String?
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")
  company     Company   @relation(fields: [companyId], references: [id])
  @@index([companyId, period])
  @@map("compliance_filings")
}

// ─── TIME & ATTENDANCE ────────────────────────────────────────────────────────

model AttendanceRecord {
  id         String   @id @default(uuid())
  employeeId String   @map("employee_id")
  date       DateTime @db.Date
  clockIn    DateTime? @map("clock_in")
  clockOut   DateTime? @map("clock_out")
  source     String   @default("manual")
  hoursWorked Decimal? @map("hours_worked") @db.Decimal(5, 2)
  createdAt  DateTime @default(now()) @map("created_at")
  updatedAt  DateTime @updatedAt @map("updated_at")
  employee   Employee @relation(fields: [employeeId], references: [id])
  @@unique([employeeId, date])
  @@index([employeeId, date])
  @@map("attendance_records")
}

model Shift {
  id          String    @id @default(uuid())
  companyId   String    @map("company_id")
  name        String
  startTime   String    @map("start_time")
  endTime     String    @map("end_time")
  daysJson    Json      @map("days_json")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")
  deletedAt   DateTime? @map("deleted_at")
  company     Company   @relation(fields: [companyId], references: [id])
  assignments ShiftAssignment[]
  @@index([companyId])
  @@map("shifts")
}

model ShiftAssignment {
  id            String   @id @default(uuid())
  employeeId    String   @map("employee_id")
  shiftId       String   @map("shift_id")
  effectiveDate DateTime @map("effective_date")
  createdAt     DateTime @default(now()) @map("created_at")
  employee      Employee @relation(fields: [employeeId], references: [id])
  shift         Shift    @relation(fields: [shiftId], references: [id])
  @@index([employeeId])
  @@map("shift_assignments")
}

model LeaveType {
  id              String        @id @default(uuid())
  companyId       String        @map("company_id")
  name            String
  paid            Boolean       @default(true)
  accrualRulesJson Json         @default("{}") @map("accrual_rules_json")
  createdAt       DateTime      @default(now()) @map("created_at")
  updatedAt       DateTime      @updatedAt @map("updated_at")
  deletedAt       DateTime?     @map("deleted_at")
  company         Company       @relation(fields: [companyId], references: [id])
  balances        LeaveBalance[]
  requests        LeaveRequest[]
  @@index([companyId])
  @@map("leave_types")
}

model LeaveBalance {
  id           String    @id @default(uuid())
  employeeId   String    @map("employee_id")
  leaveTypeId  String    @map("leave_type_id")
  balance      Decimal   @db.Decimal(6, 2)
  year         Int
  createdAt    DateTime  @default(now()) @map("created_at")
  updatedAt    DateTime  @updatedAt @map("updated_at")
  employee     Employee  @relation(fields: [employeeId], references: [id])
  leaveType    LeaveType @relation(fields: [leaveTypeId], references: [id])
  @@unique([employeeId, leaveTypeId, year])
  @@map("leave_balances")
}

enum LeaveRequestStatus {
  PENDING
  APPROVED
  REJECTED
  CANCELLED
}

model LeaveRequest {
  id          String             @id @default(uuid())
  employeeId  String             @map("employee_id")
  leaveTypeId String             @map("leave_type_id")
  startDate   DateTime           @map("start_date")
  endDate     DateTime           @map("end_date")
  days        Decimal            @db.Decimal(5, 2)
  reason      String?
  status      LeaveRequestStatus @default(PENDING)
  createdAt   DateTime           @default(now()) @map("created_at")
  updatedAt   DateTime           @updatedAt @map("updated_at")
  employee    Employee           @relation(fields: [employeeId], references: [id])
  leaveType   LeaveType          @relation(fields: [leaveTypeId], references: [id])
  @@index([employeeId, startDate])
  @@map("leave_requests")
}

model HolidayCalendar {
  id          String   @id @default(uuid())
  companyId   String   @map("company_id")
  countryCode String   @map("country_code")
  year        Int
  holidaysJson Json    @map("holidays_json")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")
  company     Company  @relation(fields: [companyId], references: [id])
  @@unique([companyId, year])
  @@map("holiday_calendars")
}

// ─── APPROVALS ────────────────────────────────────────────────────────────────

model ApprovalWorkflow {
  id        String            @id @default(uuid())
  companyId String            @map("company_id")
  type      String
  stepsJson Json              @map("steps_json")
  active    Boolean           @default(true)
  createdAt DateTime          @default(now()) @map("created_at")
  updatedAt DateTime          @updatedAt @map("updated_at")
  company   Company           @relation(fields: [companyId], references: [id])
  requests  ApprovalRequest[]
  @@index([companyId, type])
  @@map("approval_workflows")
}

enum ApprovalRequestStatus {
  PENDING
  IN_PROGRESS
  APPROVED
  REJECTED
  CANCELLED
}

model ApprovalRequest {
  id             String                @id @default(uuid())
  workflowId     String                @map("workflow_id")
  requesterId    String                @map("requester_id")
  resourceType   String                @map("resource_type")
  resourceId     String                @map("resource_id")
  status         ApprovalRequestStatus @default(PENDING)
  createdAt      DateTime              @default(now()) @map("created_at")
  updatedAt      DateTime              @updatedAt @map("updated_at")
  workflow       ApprovalWorkflow      @relation(fields: [workflowId], references: [id])
  requester      Employee              @relation(fields: [requesterId], references: [id])
  steps          ApprovalStep[]
  @@index([resourceType, resourceId])
  @@map("approval_requests")
}

enum ApprovalStepStatus {
  PENDING
  APPROVED
  REJECTED
}

model ApprovalStep {
  id                String             @id @default(uuid())
  approvalRequestId String             @map("approval_request_id")
  stepOrder         Int                @map("step_order")
  approverId        String             @map("approver_id")
  status            ApprovalStepStatus @default(PENDING)
  notes             String?
  actedAt           DateTime?          @map("acted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  approvalRequest   ApprovalRequest    @relation(fields: [approvalRequestId], references: [id])
  approver          User               @relation(fields: [approverId], references: [id])
  @@index([approvalRequestId])
  @@map("approval_steps")
}

// ─── DOCUMENTS & EXPENSES ─────────────────────────────────────────────────────

model Document {
  id          String    @id @default(uuid())
  companyId   String    @map("company_id")
  employeeId  String?   @map("employee_id")
  type        String
  name        String
  fileUrl     String    @map("file_url")
  uploadedBy  String    @map("uploaded_by")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")
  deletedAt   DateTime? @map("deleted_at")
  company     Company   @relation(fields: [companyId], references: [id])
  employee    Employee? @relation(fields: [employeeId], references: [id])
  @@index([companyId, employeeId])
  @@map("documents")
}

enum ExpenseStatus {
  DRAFT
  SUBMITTED
  APPROVED
  REJECTED
  REIMBURSED
}

model ExpenseClaim {
  id            String        @id @default(uuid())
  employeeId    String        @map("employee_id")
  category      String
  amount        Decimal       @db.Decimal(15, 2)
  currency      String        @default("USD")
  description   String?
  receiptUrl    String?       @map("receipt_url")
  status        ExpenseStatus @default(DRAFT)
  createdAt     DateTime      @default(now()) @map("created_at")
  updatedAt     DateTime      @updatedAt @map("updated_at")
  employee      Employee      @relation(fields: [employeeId], references: [id])
  reimbursement Reimbursement?
  @@index([employeeId, status])
  @@map("expense_claims")
}

model Reimbursement {
  id             String       @id @default(uuid())
  expenseClaimId String       @unique @map("expense_claim_id")
  approvedBy     String       @map("approved_by")
  paidAt         DateTime?    @map("paid_at")
  payrollEntryId String?      @map("payroll_entry_id")
  createdAt      DateTime     @default(now()) @map("created_at")
  expenseClaim   ExpenseClaim @relation(fields: [expenseClaimId], references: [id])
  @@map("reimbursements")
}

// ─── NOTIFICATIONS & AUDIT ────────────────────────────────────────────────────

model Notification {
  id          String    @id @default(uuid())
  companyId   String    @map("company_id")
  userId      String    @map("user_id")
  type        String
  channel     String    @default("email")
  payloadJson Json      @map("payload_json")
  sentAt      DateTime? @map("sent_at")
  readAt      DateTime? @map("read_at")
  createdAt   DateTime  @default(now()) @map("created_at")
  company     Company   @relation(fields: [companyId], references: [id])
  @@index([userId, readAt])
  @@map("notifications")
}

model AuditLog {
  id           String   @id @default(uuid())
  companyId    String   @map("company_id")
  userId       String   @map("user_id")
  action       String
  resourceType String   @map("resource_type")
  resourceId   String   @map("resource_id")
  diffJson     Json     @default("{}") @map("diff_json")
  ipAddress    String?  @map("ip_address")
  createdAt    DateTime @default(now()) @map("created_at")
  company      Company  @relation(fields: [companyId], references: [id])
  user         User     @relation(fields: [userId], references: [id])
  @@index([companyId, createdAt])
  @@index([resourceType, resourceId])
  @@map("audit_logs")
}
```

- [ ] **Step 5: Create packages/db/src/client.ts**

```typescript
// packages/db/src/client.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development'
      ? ['query', 'error', 'warn']
      : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
```

- [ ] **Step 6: Create packages/db/src/index.ts**

```typescript
// packages/db/src/index.ts
export { prisma } from './client'
export * from '@prisma/client'
```

- [ ] **Step 7: Install deps and generate**

```bash
cd packages/db
pnpm install
pnpm db:generate
```

- [ ] **Step 8: Commit**

```bash
cd ../..
git add packages/db
git commit -m "feat(db): add prisma schema with full payrollos entity model"
```

---

### Task 3: Create packages/compliance-packs/interface

**Files:**
- Create: `packages/compliance-packs/interface/package.json`
- Create: `packages/compliance-packs/interface/tsconfig.json`
- Create: `packages/compliance-packs/interface/src/index.ts`

- [ ] **Step 1: Scaffold**

```bash
mkdir -p packages/compliance-packs/interface/src
```

- [ ] **Step 2: Create package.json**

```json
{
  "name": "@payrollos/compliance-interface",
  "version": "0.1.0",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts"
}
```

- [ ] **Step 3: Create the full CompliancePack interface**

```typescript
// packages/compliance-packs/interface/src/index.ts

export interface ContributionInput {
  employeeId: string
  grossPay: number
  currency: string
  payFrequency: 'WEEKLY' | 'BIWEEKLY' | 'SEMIMONTHLY' | 'MONTHLY'
  ytdGross: number
  governmentIds: Record<string, string>
  age?: number
  employmentType?: 'REGULAR' | 'CASUAL' | 'CONTRACTUAL'
}

export interface ContributionLine {
  type: string
  label: string
  employeeShare: number
  employerShare: number
  basis: number
}

export interface ContributionResult {
  lines: ContributionLine[]
  totalEmployeeDeduction: number
  totalEmployerContribution: number
}

export interface TaxInput {
  employeeId: string
  grossPay: number
  currency: string
  payFrequency: 'WEEKLY' | 'BIWEEKLY' | 'SEMIMONTHLY' | 'MONTHLY'
  ytdGross: number
  ytdTaxWithheld: number
  totalDeductions: number
  exemptions?: number
  filingStatus?: string
  stateCode?: string
}

export interface TaxResult {
  taxableIncome: number
  taxWithheld: number
  taxTableRef: string
  breakdownJson: Record<string, number>
}

export interface EmployeeComplianceData {
  employeeId: string
  governmentIds: Record<string, string>
  nationality?: string
  employmentType?: string
  age?: number
}

export interface CompanyComplianceData {
  companyId: string
  registrationNumbers: Record<string, string>
  countryCode: string
}

export interface ValidationError {
  field: string
  message: string
  severity: 'error' | 'warning'
}

export interface FilingDeadline {
  filingType: string
  label: string
  dueDate: Date
  period: string
  description: string
}

export interface PayrollPeriodInput {
  id: string
  startDate: Date
  endDate: Date
  frequency: string
}

export interface PayrollEntryInput {
  employeeId: string
  grossPay: number
  netPay: number
  contributions: ContributionResult
  taxComputation: TaxResult
  lineItems: Array<{
    type: string
    label: string
    amount: number
    direction: 'ADD' | 'DEDUCT'
  }>
}

export interface FilingReport {
  filingType: string
  period: string
  generatedAt: Date
  dataJson: Record<string, unknown>
  fileFormat: 'json' | 'xml' | 'csv'
}

export interface ContributionLabel {
  type: string
  label: string
  description: string
  paidBy: 'employee' | 'employer' | 'both'
}

export interface TaxLabel {
  type: string
  label: string
  description: string
}

export interface CompliancePack {
  countryCode: string
  version: string
  effectiveDate: Date

  computeContributions(input: ContributionInput): ContributionResult
  computeTax(input: TaxInput): TaxResult
  computeNetPay(
    gross: number,
    contributions: ContributionResult,
    tax: TaxResult,
    otherDeductions?: number,
    otherAdditions?: number
  ): number

  validateEmployee(employee: EmployeeComplianceData): ValidationError[]
  validateCompany(company: CompanyComplianceData): ValidationError[]

  getFilingDeadlines(year: number): FilingDeadline[]
  generateFilingReport(
    period: PayrollPeriodInput,
    entries: PayrollEntryInput[]
  ): FilingReport

  getContributionLabels(): ContributionLabel[]
  getTaxLabels(): TaxLabel[]
}
```

- [ ] **Step 4: Commit**

```bash
git add packages/compliance-packs/interface
git commit -m "feat(compliance): add CompliancePack shared TypeScript interface"
```

---

### Task 4: Scaffold apps/web (Next.js 14)

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/next.config.ts`
- Create: `apps/web/tailwind.config.ts`
- Create: `apps/web/app/layout.tsx`
- Create: `apps/web/app/(auth)/login/page.tsx`
- Create: `apps/web/app/(dashboard)/layout.tsx`
- Create: `apps/web/.env.example`

- [ ] **Step 1: Create apps/web with Next.js**

```bash
mkdir -p apps/web
cd apps/web
pnpm create next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*"
```

- [ ] **Step 2: Add workspace dependencies**

```bash
pnpm add @payrollos/db @payrollos/compliance-interface
pnpm add next-auth@beta @auth/prisma-adapter
pnpm add @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-select
pnpm add bullmq ioredis
pnpm add resend
pnpm add twilio
pnpm add @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
pnpm add react-hook-form @hookform/resolvers zod
pnpm add date-fns
pnpm add lucide-react
pnpm add clsx tailwind-merge
pnpm add class-variance-authority
pnpm add @tanstack/react-query @tanstack/react-query-devtools
pnpm add recharts
pnpm add react-pdf @react-pdf/renderer
pnpm add -D @types/node
```

- [ ] **Step 3: Create .env.example**

```bash
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/payrollos"

# Redis
REDIS_URL="redis://localhost:6379"

# Auth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-here"

# Email
RESEND_API_KEY="re_..."

# SMS
TWILIO_ACCOUNT_SID="AC..."
TWILIO_AUTH_TOKEN="..."
TWILIO_PHONE_NUMBER="+1..."

# Storage
R2_ACCOUNT_ID="..."
R2_ACCESS_KEY_ID="..."
R2_SECRET_ACCESS_KEY="..."
R2_BUCKET_NAME="payrollos-files"
R2_PUBLIC_URL="https://files.payrollos.com"
```

- [ ] **Step 4: Update next.config.ts**

```typescript
// apps/web/next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@payrollos/db', '@payrollos/compliance-interface'],
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client'],
  },
}

export default nextConfig
```

- [ ] **Step 5: Create root layout**

```typescript
// apps/web/app/layout.tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'PayrollOS Global',
  description: 'Modern payroll and workforce management',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
```

- [ ] **Step 6: Commit**

```bash
cd ../..
git add apps/web
git commit -m "feat(web): scaffold Next.js 14 app with all dependencies"
```

---

### Task 5: Create packages/core (Payroll Engine Types)

**Files:**
- Create: `packages/core/package.json`
- Create: `packages/core/src/index.ts`
- Create: `packages/core/src/payroll-engine.ts`
- Create: `packages/core/src/gross-pay.ts`
- Create: `packages/core/src/audit.ts`
- Create: `packages/core/src/lib/money.ts`

- [ ] **Step 1: Scaffold**

```bash
mkdir -p packages/core/src/lib
```

- [ ] **Step 2: package.json**

```json
{
  "name": "@payrollos/core",
  "version": "0.1.0",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "dependencies": {
    "@payrollos/db": "workspace:*",
    "@payrollos/compliance-interface": "workspace:*"
  }
}
```

- [ ] **Step 3: Create money utility**

```typescript
// packages/core/src/lib/money.ts
export function toDecimal(value: number): number {
  return Math.round(value * 100) / 100
}

export function add(a: number, b: number): number {
  return toDecimal(a + b)
}

export function subtract(a: number, b: number): number {
  return toDecimal(a - b)
}

export function multiply(a: number, b: number): number {
  return toDecimal(a * b)
}

export function percentage(amount: number, rate: number): number {
  return toDecimal(amount * (rate / 100))
}
```

- [ ] **Step 4: Create gross pay calculator**

```typescript
// packages/core/src/gross-pay.ts
import { toDecimal } from './lib/money'

export interface GrossPayInput {
  baseSalary: number
  payFrequency: 'WEEKLY' | 'BIWEEKLY' | 'SEMIMONTHLY' | 'MONTHLY'
  workingDays: number
  scheduledDays: number
  overtimeHours: number
  overtimeRateMultiplier: number
  allowances: Array<{ label: string; amount: number }>
  bonuses: Array<{ label: string; amount: number }>
}

export interface GrossPayResult {
  basePay: number
  overtimePay: number
  totalAllowances: number
  totalBonuses: number
  grossPay: number
  lineItems: Array<{ label: string; amount: number; direction: 'ADD' | 'DEDUCT' }>
}

export function computeGrossPay(input: GrossPayInput): GrossPayResult {
  const dailyRate = toDecimal(input.baseSalary / input.scheduledDays)
  const basePay = toDecimal(dailyRate * input.workingDays)

  const hourlyRate = toDecimal(dailyRate / 8)
  const overtimePay = toDecimal(
    hourlyRate * input.overtimeRateMultiplier * input.overtimeHours
  )

  const totalAllowances = input.allowances.reduce(
    (sum, a) => toDecimal(sum + a.amount),
    0
  )
  const totalBonuses = input.bonuses.reduce(
    (sum, b) => toDecimal(sum + b.amount),
    0
  )

  const grossPay = toDecimal(basePay + overtimePay + totalAllowances + totalBonuses)

  const lineItems = [
    { label: 'Basic Pay', amount: basePay, direction: 'ADD' as const },
    ...(overtimePay > 0 ? [{ label: 'Overtime Pay', amount: overtimePay, direction: 'ADD' as const }] : []),
    ...input.allowances.map(a => ({ label: a.label, amount: a.amount, direction: 'ADD' as const })),
    ...input.bonuses.map(b => ({ label: b.label, amount: b.amount, direction: 'ADD' as const })),
  ]

  return { basePay, overtimePay, totalAllowances, totalBonuses, grossPay, lineItems }
}
```

- [ ] **Step 5: Create packages/core/src/index.ts**

```typescript
// packages/core/src/index.ts
export * from './gross-pay'
export * from './lib/money'
export * from './payroll-engine'
export * from './audit'
```

- [ ] **Step 6: Create payroll engine orchestrator stub**

```typescript
// packages/core/src/payroll-engine.ts
// Full implementation is in packages/worker
// This module exports types used by the API layer

export interface PayrollJobPayload {
  payrollRunId: string
  companyId: string
  payrollPeriodId: string
  initiatedBy: string
}

export const PAYROLL_QUEUE_NAME = 'payroll-runs'
```

- [ ] **Step 7: Create audit helper**

```typescript
// packages/core/src/audit.ts
import { prisma } from '@payrollos/db'

export async function createAuditLog(params: {
  companyId: string
  userId: string
  action: string
  resourceType: string
  resourceId: string
  diff?: Record<string, unknown>
  ipAddress?: string
}) {
  return prisma.auditLog.create({
    data: {
      companyId: params.companyId,
      userId: params.userId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      diffJson: params.diff ?? {},
      ipAddress: params.ipAddress,
    },
  })
}
```

- [ ] **Step 8: Commit**

```bash
git add packages/core
git commit -m "feat(core): add payroll engine types, gross pay calculator, audit helper"
```

---

### Task 6: Create packages/worker (BullMQ Payroll Worker)

**Files:**
- Create: `packages/worker/package.json`
- Create: `packages/worker/src/index.ts`
- Create: `packages/worker/src/processor.ts`
- Create: `packages/worker/src/queue.ts`

- [ ] **Step 1: Scaffold**

```bash
mkdir -p packages/worker/src
```

- [ ] **Step 2: package.json**

```json
{
  "name": "@payrollos/worker",
  "version": "0.1.0",
  "private": true,
  "main": "./src/index.ts",
  "scripts": {
    "dev": "ts-node --esm src/index.ts",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "@payrollos/db": "workspace:*",
    "@payrollos/core": "workspace:*",
    "@payrollos/compliance-interface": "workspace:*",
    "bullmq": "^5.0.0",
    "ioredis": "^5.3.0"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "ts-node": "^10.9.0"
  }
}
```

- [ ] **Step 3: Create queue.ts**

```typescript
// packages/worker/src/queue.ts
import { Queue, Worker, QueueEvents } from 'bullmq'
import IORedis from 'ioredis'
import { PAYROLL_QUEUE_NAME } from '@payrollos/core'

export const connection = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
})

export const payrollQueue = new Queue(PAYROLL_QUEUE_NAME, { connection })

export const payrollQueueEvents = new QueueEvents(PAYROLL_QUEUE_NAME, { connection })
```

- [ ] **Step 4: Create processor.ts (core payroll calculation loop)**

```typescript
// packages/worker/src/processor.ts
import { Job } from 'bullmq'
import { prisma } from '@payrollos/db'
import { computeGrossPay, type PayrollJobPayload } from '@payrollos/core'
import type { CompliancePack } from '@payrollos/compliance-interface'

async function loadCompliancePack(countryCode: string): Promise<CompliancePack> {
  const packMap: Record<string, () => Promise<{ default: CompliancePack }>> = {
    PH: () => import('@payrollos/compliance-ph') as Promise<{ default: CompliancePack }>,
    US: () => import('@payrollos/compliance-us') as Promise<{ default: CompliancePack }>,
    AU: () => import('@payrollos/compliance-au') as Promise<{ default: CompliancePack }>,
    CA: () => import('@payrollos/compliance-ca') as Promise<{ default: CompliancePack }>,
    UK: () => import('@payrollos/compliance-uk') as Promise<{ default: CompliancePack }>,
    SG: () => import('@payrollos/compliance-sg') as Promise<{ default: CompliancePack }>,
  }
  const loader = packMap[countryCode]
  if (!loader) throw new Error(`No compliance pack for country: ${countryCode}`)
  const mod = await loader()
  return mod.default
}

export async function processPayrollRun(job: Job<PayrollJobPayload>): Promise<void> {
  const { payrollRunId, companyId } = job.data

  await prisma.payrollRun.update({
    where: { id: payrollRunId },
    data: { status: 'PROCESSING' },
  })

  try {
    const company = await prisma.company.findUniqueOrThrow({ where: { id: companyId } })
    const pack = await loadCompliancePack(company.countryCode)

    const period = await prisma.payrollPeriod.findFirstOrThrow({
      where: { payrollRuns: { some: { id: payrollRunId } } },
    })

    const employees = await prisma.employee.findMany({
      where: { companyId, status: 'ACTIVE', deletedAt: null },
      include: {
        profile: true,
        compensationHistory: { orderBy: { effectiveDate: 'desc' }, take: 1 },
        governmentIds: true,
        attendanceRecords: {
          where: {
            date: { gte: period.startDate, lte: period.endDate },
          },
        },
      },
    })

    await prisma.payrollPeriod.update({
      where: { id: period.id },
      data: { status: 'LOCKED' },
    })

    for (const employee of employees) {
      const compensation = employee.compensationHistory[0]
      if (!compensation) continue

      const workingDays = employee.attendanceRecords.length
      const scheduledDays = period.frequency === 'MONTHLY' ? 22 : 11

      const grossResult = computeGrossPay({
        baseSalary: Number(compensation.baseSalary),
        payFrequency: compensation.payFrequency,
        workingDays: workingDays || scheduledDays,
        scheduledDays,
        overtimeHours: 0,
        overtimeRateMultiplier: 1.25,
        allowances: [],
        bonuses: [],
      })

      const govIds = Object.fromEntries(
        employee.governmentIds.map(g => [g.idType, g.idNumber])
      )

      const contributions = pack.computeContributions({
        employeeId: employee.id,
        grossPay: grossResult.grossPay,
        currency: company.currency,
        payFrequency: compensation.payFrequency,
        ytdGross: 0,
        governmentIds: govIds,
      })

      const tax = pack.computeTax({
        employeeId: employee.id,
        grossPay: grossResult.grossPay,
        currency: company.currency,
        payFrequency: compensation.payFrequency,
        ytdGross: 0,
        ytdTaxWithheld: 0,
        totalDeductions: contributions.totalEmployeeDeduction,
      })

      const netPay = pack.computeNetPay(grossResult.grossPay, contributions, tax)

      const entry = await prisma.payrollEntry.create({
        data: {
          payrollRunId,
          employeeId: employee.id,
          grossPay: grossResult.grossPay,
          netPay,
          currency: company.currency,
          workingDays,
          lineItems: {
            create: grossResult.lineItems.map(li => ({
              type: li.label.toLowerCase().replace(/ /g, '_'),
              label: li.label,
              amount: li.amount,
              direction: li.direction,
            })),
          },
        },
      })

      await prisma.complianceContribution.createMany({
        data: contributions.lines.map(c => ({
          payrollEntryId: entry.id,
          contributionType: c.type,
          employeeShare: c.employeeShare,
          employerShare: c.employerShare,
          basis: c.basis,
        })),
      })

      await prisma.taxComputation.create({
        data: {
          payrollEntryId: entry.id,
          taxableIncome: tax.taxableIncome,
          taxWithheld: tax.taxWithheld,
          taxTableRef: tax.taxTableRef,
          breakdownJson: tax.breakdownJson,
        },
      })
    }

    await prisma.payrollRun.update({
      where: { id: payrollRunId },
      data: { status: 'PREVIEW' },
    })
  } catch (error) {
    await prisma.payrollRun.update({
      where: { id: payrollRunId },
      data: {
        status: 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      },
    })
    throw error
  }
}
```

- [ ] **Step 5: Create index.ts (worker entry point)**

```typescript
// packages/worker/src/index.ts
import { Worker } from 'bullmq'
import { connection } from './queue'
import { processPayrollRun } from './processor'
import { PAYROLL_QUEUE_NAME } from '@payrollos/core'

const worker = new Worker(PAYROLL_QUEUE_NAME, processPayrollRun, {
  connection,
  concurrency: 5,
})

worker.on('completed', job => {
  console.log(`Payroll run ${job.data.payrollRunId} completed`)
})

worker.on('failed', (job, err) => {
  console.error(`Payroll run ${job?.data.payrollRunId} failed:`, err.message)
})

console.log('PayrollOS Worker started')
```

- [ ] **Step 6: Commit**

```bash
git add packages/worker
git commit -m "feat(worker): add BullMQ payroll calculation worker with compliance pack loading"
```

---

### Task 7: Install all packages and verify build

- [ ] **Step 1: Install all workspace deps**

```bash
cd "C:\Users\marcp\Downloads\Crams Creatives\payrollos"
pnpm install
```

- [ ] **Step 2: Generate Prisma client**

```bash
pnpm db:generate
```

- [ ] **Step 3: Type check**

```bash
pnpm type-check
```

Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "chore: install all workspace deps, verify type-check passes"
```
