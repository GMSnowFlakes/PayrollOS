# PayrollOS Global — Roadmap

## v1.0 — Current Release

All 14 modules shipped and functional across 6 countries and 8 roles.

**Delivered:**
- Monorepo foundation (Turborepo, Prisma, BullMQ)
- 6 country compliance packs with 28 tests
- Full auth system (NextAuth.js v5, RBAC)
- Employee management (CRUD, compensation, bank accounts, gov IDs)
- Payroll module with 8-state machine and BullMQ worker
- Leave management with approval workflows
- Self-service portal (payslips, expenses, profile)
- Reports (payroll summary, contributions, labor cost, audit log)
- Compliance dashboard with filing deadlines for all 6 countries
- Settings (company profile, users, pay schedules, approval workflows)
- In-app notifications (bell, dropdown, mark-as-read)
- Onboarding and offboarding workflow checklists
- Document center (upload, categorization, management)
- Platform admin panel and reseller portal

---

## v1.1 — Notifications & Documents

**Focus:** Close the gaps in communication and document delivery.

- [ ] Email notifications via **Resend** (payroll approved, payslip ready, leave decision)
- [ ] SMS notifications via **Twilio** (optional per company setting)
- [ ] Payslip PDF generation via **react-pdf** (downloadable, branded)
- [ ] Document storage via **Cloudflare R2** (replaces local/temp storage)
- [ ] Document expiry alerts (e.g., visa, contract renewal)

---

## v1.2 — Time & Attendance

**Focus:** Complete the time-management layer that feeds into payroll.

- [ ] Attendance management module (clock-in/out, daily log)
- [ ] Overtime calculation rules per country (straight time, 1.25×, 1.5×)
- [ ] Shift scheduling (assign shifts, view roster)
- [ ] Attendance-to-payroll integration (auto-populate hours worked)
- [ ] Late/absent deduction rules

---

## v1.3 — Multi-Currency

**Focus:** Support companies that pay employees in different currencies.

- [ ] Multi-currency payroll (pay in local currency, report in base currency)
- [ ] Exchange rate integration (live rates via Open Exchange Rates or similar)
- [ ] FX gain/loss tracking on employer cost reports
- [ ] Currency configuration per employee

---

## v2.0 — Platform Expansion

**Focus:** Open the platform to third-party integrations and mobile access.

- [ ] Mobile app — **React Native** (Expo), employee self-service focus
  - View payslips
  - Submit leave requests
  - Clock in/out
  - View notifications
- [ ] Public REST API for third-party HR/accounting integrations
  - OAuth 2.0 client credentials flow
  - Versioned endpoints (`/api/v1/`)
  - Rate limiting and API key management in admin panel
- [ ] Webhook system — emit events to external systems
  - `payroll.finalized`
  - `employee.hired`
  - `leave.approved`
  - `document.uploaded`
- [ ] Accounting integrations — QuickBooks Online, Xero (journal entry push)
