# PayrollOS Global — Product Design Specification
**Date:** 2026-06-16
**Status:** Approved
**Version:** 1.0.0

---

## 1. Product Overview

PayrollOS Global is a production-grade payroll and workforce platform for SMEs worldwide. It is commercially viable as a SaaS product, white-label solution, direct client implementation, and multi-country payroll platform.

**Core value proposition:**
- Accurate, automated payroll across 6 countries
- Modular compliance architecture — country rules never embedded in core
- Full workforce lifecycle: hire → pay → offboard
- Multi-company and reseller support from day one

---

## 2. Architecture Decision

**Option 3: Monorepo Modular Monolith + BullMQ Payroll Worker**

Single Next.js deployment with all modules co-located. Payroll calculations run asynchronously via a dedicated BullMQ worker process backed by Redis. Compliance packs are isolated TypeScript packages within the monorepo — independently versioned, testable, and swappable.

---

## 3. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) |
| Language | TypeScript (strict mode) |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Job Queue | BullMQ + Redis |
| Auth | NextAuth.js v5 |
| Email | Resend |
| SMS | Twilio |
| File Storage | Cloudflare R2 |
| UI Components | Tailwind CSS + shadcn/ui |
| Monorepo | Turborepo |
| Deployment | Railway / Render |

---

## 4. Repository Structure

```
payrollos/
├── apps/
│   └── web/
│       ├── app/
│       │   ├── (auth)/
│       │   ├── (dashboard)/
│       │   │   ├── payroll/
│       │   │   ├── employees/
│       │   │   ├── time/
│       │   │   ├── reports/
│       │   │   ├── approvals/
│       │   │   ├── self-service/
│       │   │   ├── onboarding/
│       │   │   ├── offboarding/
│       │   │   ├── documents/
│       │   │   ├── expenses/
│       │   │   ├── analytics/
│       │   │   ├── settings/
│       │   │   └── admin/
│       │   └── api/
│       └── components/
│
├── packages/
│   ├── db/                         # Prisma schema + migrations
│   ├── core/                       # Payroll engine, shared types
│   ├── worker/                     # BullMQ payroll calculation worker
│   └── compliance-packs/
│       ├── interface/              # CompliancePack TypeScript interface
│       ├── ph/                     # Philippines
│       ├── us/                     # United States
│       ├── au/                     # Australia
│       ├── ca/                     # Canada
│       ├── uk/                     # United Kingdom
│       └── sg/                     # Singapore
│
├── docs/
│   ├── superpowers/specs/
│   ├── PROJECT_STATUS.md
│   ├── CHANGELOG.md
│   ├── ARCHITECTURE.md
│   ├── COMPLIANCE_PACK_GUIDE.md
│   ├── TESTING_GUIDE.md
│   └── ROADMAP.md
│
└── turbo.json
```

---

## 5. User Roles & Permissions

| Role | Scope | Key Capabilities |
|---|---|---|
| Super Admin | Platform-wide | All tenants, resellers, billing, feature flags |
| Reseller Admin | Reseller account | Create/manage client companies, branding, billing |
| Company Admin | Single company | Full payroll, employees, settings, compliance |
| Payroll Manager | Single company | Run payroll, approvals, reports — no settings |
| HR Manager | Single company | Employee lifecycle, onboarding, offboarding, documents |
| Manager | Own team only | Approve leave, view team reports, approve timesheets |
| Accountant/Auditor | Single company | Read-only: reports, audit logs, compliance filings |
| Employee | Own data only | View payslips, request leave, update profile, submit expenses |

**Permission enforcement:**
- RBAC via NextAuth.js session (`role`, `companyId`, `tenantId`)
- Middleware enforces route-level access
- Service layer enforces data-level scoping via `company_id` and `tenant_id`

---

## 6. Database Schema

### Tenancy & Auth
```
platforms → resellers → companies → users → employees
```

| Table | Key Fields |
|---|---|
| `platforms` | id, name, config |
| `resellers` | id, name, domain, branding_json, platform_id |
| `companies` | id, name, country_code, compliance_pack_version, reseller_id |
| `users` | id, email, hashed_password, role, company_id |
| `sessions` | id, user_id, expires_at |

### Employee Core
| Table | Key Fields |
|---|---|
| `employees` | id, company_id, user_id, employee_number, status, hire_date, termination_date |
| `employee_profiles` | id, employee_id, first_name, last_name, dob, nationality, address_json |
| `employee_contacts` | id, employee_id, type, contact_json |
| `compensation_history` | id, employee_id, effective_date, base_salary, currency, pay_frequency |
| `bank_accounts` | id, employee_id, bank_name, account_number, is_primary |
| `government_ids` | id, employee_id, id_type, id_number, country_code |

### Payroll
| Table | Key Fields |
|---|---|
| `payroll_periods` | id, company_id, start_date, end_date, frequency, status |
| `payroll_runs` | id, payroll_period_id, status, initiated_by, approved_by, finalized_at |
| `payroll_entries` | id, payroll_run_id, employee_id, gross_pay, net_pay, currency |
| `payroll_line_items` | id, payroll_entry_id, type, label, amount, direction |
| `payslips` | id, payroll_entry_id, file_url, generated_at, delivered_at |

### Compliance
| Table | Key Fields |
|---|---|
| `compliance_contributions` | id, payroll_entry_id, contribution_type, employee_share, employer_share |
| `tax_computations` | id, payroll_entry_id, taxable_income, tax_withheld, tax_table_ref |
| `compliance_filings` | id, company_id, period, filing_type, status, submitted_at, file_url |

### Time & Attendance
| Table | Key Fields |
|---|---|
| `attendance_records` | id, employee_id, date, clock_in, clock_out, source |
| `shifts` | id, company_id, name, start_time, end_time, days_json |
| `shift_assignments` | id, employee_id, shift_id, effective_date |
| `leave_types` | id, company_id, name, paid, accrual_rules_json |
| `leave_balances` | id, employee_id, leave_type_id, balance, year |
| `leave_requests` | id, employee_id, leave_type_id, start_date, end_date, status |
| `holiday_calendars` | id, company_id, country_code, year, holidays_json |

### Approvals & Workflows
| Table | Key Fields |
|---|---|
| `approval_workflows` | id, company_id, type, steps_json |
| `approval_requests` | id, workflow_id, requester_id, resource_type, resource_id, status |
| `approval_steps` | id, approval_request_id, step_order, approver_id, status, acted_at |

### Documents & Expenses
| Table | Key Fields |
|---|---|
| `documents` | id, company_id, employee_id (nullable), type, file_url, uploaded_by |
| `expense_claims` | id, employee_id, category, amount, currency, receipt_url, status |
| `reimbursements` | id, expense_claim_id, approved_by, paid_at, payroll_entry_id (nullable) |

### Notifications & Audit
| Table | Key Fields |
|---|---|
| `notifications` | id, user_id, type, channel, payload_json, sent_at, read_at |
| `audit_logs` | id, company_id, user_id, action, resource_type, resource_id, diff_json, created_at |

**All tables:** UUID PKs, `created_at`, `updated_at`, `deleted_at` (soft delete where appropriate), indexed on `company_id` and `employee_id`.

---

## 7. Compliance Pack Architecture

### Shared Interface

```typescript
// packages/compliance-packs/interface/index.ts
export interface CompliancePack {
  countryCode: string
  version: string
  effectiveDate: Date

  computeContributions(input: ContributionInput): ContributionResult
  computeTax(input: TaxInput): TaxResult
  computeNetPay(gross: number, contributions: ContributionResult, tax: TaxResult): number

  validateEmployee(employee: EmployeeComplianceData): ValidationError[]
  validateCompany(company: CompanyComplianceData): ValidationError[]

  getFilingDeadlines(year: number): FilingDeadline[]
  generateFilingReport(period: PayrollPeriod, entries: PayrollEntry[]): FilingReport

  getContributionLabels(): ContributionLabel[]
  getTaxLabels(): TaxLabel[]
}
```

### Country Implementations

| Country | Pack | Contributions | Tax Engine | Reports |
|---|---|---|---|---|
| Philippines | `@payrollos/compliance-ph` | SSS, PhilHealth, Pag-IBIG | TRAIN Law (8–35%, 250K exempt) | BIR 1601-C, 2316, Alphalist |
| United States | `@payrollos/compliance-us` | Social Security 6.2%, Medicare 1.45%, FUTA/SUTA | Federal brackets + per-state table | W-2, 1099-NEC, 941 |
| Australia | `@payrollos/compliance-au` | Super 11.5% (employer) | PAYG marginal withholding | STP Phase 2 XML |
| Canada | `@payrollos/compliance-ca` | CPP 5.95%, EI 1.66% | Federal + Provincial brackets | T4, T4 Summary, ROE |
| United Kingdom | `@payrollos/compliance-uk` | Employee NI 8%/2%, Employer NI 13.8%, Pension 5%/3% | PAYE 20%/40%/45% | RTI FPS/EPS, P60 |
| Singapore | `@payrollos/compliance-sg` | CPF employee 20%, employer 17% (age-graduated) | No withholding | IR8A, IR8S, Appendix 8A |

### Versioning Rules
- Each pack uses semver: `2024.1.0`
- `companies.compliance_pack_version` locks to a specific version
- Old versions remain resolvable for historical payroll recalculation
- Admin UI shows upgrade prompts when new versions are published
- Breaking changes require a major version bump

---

## 8. Payroll Engine Flow

```
1.  TRIGGER           Admin initiates payroll run → API creates BullMQ job
2.  LOCK              Payroll period locked (no attendance edits)
3.  LOAD EMPLOYEES    Fetch all active employees for period
4.  PER EMPLOYEE:
    a. Compute gross pay (base + overtime + allowances + bonuses)
    b. Load compliance pack (company.country_code + version)
    c. Validate employee compliance data
    d. computeContributions() → employee + employer shares
    e. computeTax() → tax withholding
    f. Apply deductions (loans, advances, garnishments)
    g. Apply additions (approved reimbursements)
    h. computeNetPay()
    i. Store: payroll_entry, line_items, contributions, tax_computation
5.  PREVIEW           Status: 'preview' — visible to Payroll Manager
6.  APPROVAL          Creates approval_request per configured workflow
7.  FINALIZE          On approval: status → 'finalized'
8.  DISTRIBUTE        PDFs to R2, emails via Resend, SMS via Twilio
9.  COMPLIANCE        generateFilingReport() per compliance pack
10. AUDIT             Full diff stored in audit_logs
```

---

## 9. Full Module Map

| Module | Key Features |
|---|---|
| Auth | Login, MFA, SSO, password reset, session management |
| Payroll | Runs, scheduled, off-cycle, preview, locking, approval, direct deposit |
| Employees | Profiles, lifecycle, compensation history, documents, bank accounts, gov IDs |
| Time & Attendance | Clock-in/out, shifts, overtime, CSV import, biometric webhook |
| Leave | Types, balances, accrual, requests, approval, holiday calendars |
| Onboarding | Checklists, document collection, welcome email, equipment tracking |
| Offboarding | Clearance workflow, final pay, exit interview, document generation |
| Self-Service | Payslips, tax docs, leave requests, profile update, expense submission |
| Approvals | Configurable multi-step workflows: payroll/leave/expense/salary |
| Expenses | Claims, receipts, categories, approval, optional payroll integration |
| Documents | Contracts, IDs, policies — company-wide and per-employee |
| Reports | Payroll summary, labor cost, department, contribution, tax, audit log |
| Analytics | Salary distribution, overtime trends, department spend, turnover |
| Compliance | Health dashboard, filing deadlines, missing data warnings, pack versions |
| Notifications | Email + SMS templates, approval reminders, payroll alerts |
| Task Automation | IF/THEN triggers: hire→onboarding, approval→payslip release |
| Multi-Company | Company switcher, consolidated reports, per-company settings |
| Reseller | White-label domain, branding, client management, billing passthrough |
| Settings | Company config, pay schedules, approval workflows, integrations |
| Admin | Platform health, reseller management, feature flags |

---

## 10. Multi-Company & Reseller Architecture

```
PLATFORM (PayrollOS Global)
│
├── DIRECT COMPANIES
│   ├── Company A (PH)
│   ├── Company B (US)
│   └── Company C (AU)
│
└── RESELLERS
    ├── Reseller X → app.hrpro.ph (branded)
    │   ├── Client Company 1 (PH)
    │   ├── Client Company 2 (PH)
    │   └── Client Company 3 (SG)
    └── Reseller Y → app.paysmart.au (branded)
        ├── Client Company 4 (AU)
        └── Client Company 5 (future)
```

**Reseller capabilities:**
- Custom domain via `resellers.domain`
- Custom branding via `resellers.branding_json` (logo, colors, favicon)
- Manages all client companies from one admin dashboard
- Billed per active employee across all clients
- Cannot access client payroll data (enforced by `company_id` scoping)

**Company switcher:** Top-nav dropdown for users with multi-company access. Switching updates session `companyId` and reloads dashboard with correct compliance pack.

---

## 11. Implementation Risks

| Risk | Mitigation |
|---|---|
| Tax table accuracy per country | Source from official government APIs + quarterly review cycle |
| US state tax complexity (50 states) | Phase 1: top 10 states; Phase 2: full 50 |
| PDF payslip generation at scale | Server-side React PDF (react-pdf/renderer) + R2 storage |
| Payroll worker failure mid-run | BullMQ retry + idempotency keys on all payroll_entries |
| Multi-tenant data leakage | Row-level security in PostgreSQL + service-layer company_id enforcement |
| Compliance pack version drift | Locked version per company + upgrade workflow with changelog |

---

## 12. MVP Scope (Phase 1)

- Auth (all roles)
- Employee management (core profile, compensation, bank accounts, gov IDs)
- Payroll engine (scheduled runs, BullMQ worker, preview, approval, finalize)
- All 6 compliance packs (fully implemented)
- Payslip generation + email delivery
- Leave management (basic request + approval)
- Self-service portal (view payslips, request leave)
- Basic reporting (payroll summary, contribution report)
- Multi-company switcher
- Compliance health dashboard

---

## 13. Version 2 Enhancements

- Time & attendance (biometric integration, shift scheduling)
- Expense management + reimbursement payroll integration
- Advanced analytics dashboard
- Task automation engine (IF/THEN workflows)
- Reseller white-label portal
- Onboarding/offboarding workflows
- Document center
- SMS notifications
- API for third-party integrations
- Mobile-responsive self-service PWA
- US state tax: full 50 states
- Additional country packs (NZ, India, UAE, Malaysia)
