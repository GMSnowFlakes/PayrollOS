# PayrollOS Global — Project Status

## What Is PayrollOS Global?

PayrollOS Global is a production-grade multi-country payroll SaaS platform built for HR teams managing employees across international borders. It handles the full payroll lifecycle — from employee onboarding and compensation management through payroll calculation, compliance verification, approval workflows, and payslip generation — with built-in compliance packs for six countries and a multi-tenant architecture supporting platform operators, resellers, and their client companies.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Monorepo | Turborepo |
| Frontend / API | Next.js 14 App Router (TypeScript strict) |
| Database ORM | Prisma + PostgreSQL 16 |
| Async Jobs | BullMQ + Redis |
| Auth | NextAuth.js v5 (Prisma adapter, JWT sessions) |
| Compliance Engine | TypeScript compliance pack interface (per-country) |
| Testing | Vitest |

---

## Supported Countries

| Code | Country |
|---|---|
| PH | Philippines |
| US | United States |
| AU | Australia |
| CA | Canada |
| GB | United Kingdom |
| SG | Singapore |

---

## User Roles

| Role | Scope |
|---|---|
| `SUPER_ADMIN` | Full platform access |
| `RESELLER_ADMIN` | Reseller portal, manages assigned companies |
| `COMPANY_ADMIN` | Full access within a single company |
| `HR_MANAGER` | Employee management, leave, onboarding/offboarding |
| `PAYROLL_MANAGER` | Payroll runs, approvals, reports |
| `MANAGER` | Approves leave and expense claims for direct reports |
| `ACCOUNTANT` | Reports and audit logs |
| `EMPLOYEE` | Self-service portal only |

---

## Implemented Modules

| Module | Status |
|---|---|
| Monorepo foundation & Prisma schema | ✅ |
| 6 compliance packs (28 Vitest tests passing) | ✅ |
| Auth system (NextAuth.js v5, RBAC middleware) | ✅ |
| Employee management (CRUD, compensation, bank accounts, gov IDs) | ✅ |
| Payroll module (8-state machine, BullMQ worker) | ✅ |
| Leave management (requests, approvals, leave types) | ✅ |
| Self-service portal (payslips, expenses, profile) | ✅ |
| Reports (payroll summary, contributions, labor cost, audit log) | ✅ |
| Compliance dashboard (health cards, filing deadlines, 6 countries) | ✅ |
| Settings (company profile, user management, pay schedules, approval workflows) | ✅ |
| Notifications (bell, dropdown, mark-as-read) | ✅ |
| Onboarding & offboarding workflows (task checklists) | ✅ |
| Document center (upload, categorization, management) | ✅ |
| Admin panel (platform overview, company/user management) | ✅ |
| Reseller portal | ✅ |
