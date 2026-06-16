# PayrollOS Global — Architecture

## Monorepo Structure

```
payrollos/
├── apps/
│   └── web/                         # Next.js 14 App Router application
│       └── app/
│           ├── (auth)/              # Login, registration pages
│           ├── (dashboard)/         # Main application (all authenticated routes)
│           └── (admin)/             # Platform admin panel
├── packages/
│   ├── db/                          # Prisma schema + generated client
│   ├── core/                        # Payroll engine types, gross pay calculator, audit helper
│   ├── worker/                      # BullMQ payroll calculation worker
│   └── compliance-packs/
│       ├── interface/               # Shared CompliancePack TypeScript interface
│       ├── ph/                      # Philippines
│       ├── us/                      # United States
│       ├── au/                      # Australia
│       ├── ca/                      # Canada
│       ├── gb/                      # United Kingdom
│       └── sg/                      # Singapore
```

---

## Next.js 14 App Router Route Groups

### `(auth)` — Public authentication pages
- `/login`
- `/register`

### `(dashboard)` — Main authenticated application
| Route | Purpose |
|---|---|
| `/dashboard` | Overview / summary |
| `/employees` | Employee list, create, view |
| `/employees/[id]` | Employee profile |
| `/employees/[id]/compensation` | Compensation history |
| `/employees/[id]/bank-accounts` | Bank accounts |
| `/employees/[id]/government-ids` | Government IDs |
| `/payroll` | Payroll run list |
| `/payroll/run` | Initiate new run |
| `/payroll/[runId]` | Run detail |
| `/payroll/[runId]/preview` | Preview entries |
| `/payroll/[runId]/approve` | Approval action |
| `/leave` | Leave requests |
| `/leave/request` | Submit new request |
| `/leave/types` | Leave type configuration |
| `/reports/payroll-summary` | Payroll summary report |
| `/reports/contributions` | Statutory contributions report |
| `/reports/labor-cost` | Labor cost breakdown |
| `/reports/audit-log` | Audit trail |
| `/compliance` | Compliance health dashboard |
| `/compliance/filings` | Filing deadlines |
| `/self-service/payslips` | Employee payslip list |
| `/self-service/payslips/[entryId]` | Payslip detail |
| `/self-service/expenses` | Expense claims |
| `/self-service/profile` | Profile update |
| `/notifications` | All notifications |
| `/onboarding` | Onboarding task list |
| `/onboarding/[employeeId]` | Employee onboarding detail |
| `/offboarding` | Offboarding task list |
| `/offboarding/[employeeId]` | Employee offboarding detail |
| `/documents` | Document center |
| `/documents/upload` | Upload document |
| `/settings` | Company profile |
| `/settings/users` | User management |
| `/settings/pay-schedules` | Pay schedule configuration |
| `/settings/approval-workflows` | Approval workflow config |

### `(admin)` — Platform admin panel
- Platform overview
- Company management
- User management
- Reseller portal

---

## Database

- **Engine:** PostgreSQL 16
- **ORM:** Prisma with generated type-safe client (`packages/db`)
- **Primary Keys:** UUID v4 on all entities
- **Soft Deletes:** `deletedAt` timestamp on all major entities
- **Migrations:** Prisma Migrate

### Multi-Tenancy Hierarchy

```
Platform (SUPER_ADMIN)
  └── Reseller
        └── Company
              └── Employee
```

Each entity is scoped by `companyId` (and `resellerId` where applicable). RBAC middleware enforces access boundaries at the route and Server Action level.

---

## Async Processing

- **Queue:** BullMQ backed by Redis
- **Worker:** `packages/worker` — payroll calculation worker
  - Loads the appropriate country compliance pack at runtime
  - Calculates gross pay, statutory contributions, and net pay
  - Writes `PayrollEntry` records and updates `PayrollRun` state
- **Job types:** `CALCULATE_PAYROLL`

---

## Payroll Run State Machine

```
PENDING
  └─► PROCESSING
        └─► PREVIEW
              └─► AWAITING_APPROVAL
                    └─► APPROVED
                          └─► FINALIZED
              └─► FAILED
  └─► CANCELLED
```

State transitions are guarded — only valid transitions are permitted. Terminal states (`FINALIZED`, `FAILED`, `CANCELLED`) cannot be re-entered.

---

## Compliance Pack Architecture

Each country is a separate Turborepo package implementing a shared TypeScript interface:

```
packages/compliance-packs/interface/   → CompliancePack interface definition
packages/compliance-packs/ph/          → Philippines implementation
packages/compliance-packs/us/          → United States implementation
packages/compliance-packs/au/          → Australia implementation
packages/compliance-packs/ca/          → Canada implementation
packages/compliance-packs/gb/          → United Kingdom implementation
packages/compliance-packs/sg/          → Singapore implementation
```

The BullMQ worker resolves the correct pack at runtime based on `company.countryCode`.

---

## Auth & Security

- **Provider:** NextAuth.js v5 with Prisma adapter
- **Session strategy:** JWT (stateless, stored in HTTP-only cookie)
- **RBAC:** Middleware route map — each route group maps to the minimum required role
- **Server Actions:** All mutations use Next.js Server Actions with Zod schema validation; raw request bodies are never trusted

---

## Server Actions Pattern

All data mutations follow this pattern:

1. Client calls a Server Action (no REST endpoint exposed)
2. Server Action validates input with Zod
3. Server Action checks session role against required minimum role
4. Prisma mutation is executed
5. `revalidatePath` is called to refresh Server Component data
6. Typed result (success | error) is returned to the client
