# PayrollOS Global — Testing Guide

## Test Framework

**Vitest** is the test runner for all packages. Configuration lives in each package's `vitest.config.ts`.

---

## Running Tests

### All packages from the monorepo root

```bash
pnpm turbo test
```

Turborepo runs tests for all packages in dependency order, caching results between runs.

### Single package

```bash
pnpm --filter @payrollos/compliance-packs-ph test
pnpm --filter @payrollos/compliance-packs-us test
pnpm --filter @payrollos/compliance-packs-au test
pnpm --filter @payrollos/compliance-packs-ca test
pnpm --filter @payrollos/compliance-packs-gb test
pnpm --filter @payrollos/compliance-packs-sg test
```

### Watch mode (development)

```bash
pnpm --filter @payrollos/compliance-packs-ph test -- --watch
```

---

## Compliance Pack Tests

**Location:** `packages/compliance-packs/*/src/__tests__/`

**Current status:** 28 tests passing across 6 country packs.

Each pack's test file covers:

| Test Category | What Is Verified |
|---|---|
| Contribution calculation | Correct employee + employer amounts at multiple salary levels |
| Bracket boundaries | Tax amounts at the exact points where rates change |
| Salary caps | Contributions stop or change above statutory wage ceilings |
| Filing deadlines | `getFilingDeadlines()` returns a non-empty array with valid dates |
| Employee validation | Missing required fields produce the correct validation errors |
| Zero / edge cases | Zero salary, minimum wage, maximum creditable salary |

---

## TypeScript Type Checking

Type checking is separate from tests and covers all packages.

```bash
# Type-check all packages via Turborepo
pnpm turbo type-check

# Type-check a single package manually
cd packages/compliance-packs/ph
pnpm tsc --noEmit
```

TypeScript is configured in strict mode across all packages. Type errors are treated as build failures.

---

## Environment Setup for Full Test Suite

Some packages require external services:

| Service | Required By | Local Setup |
|---|---|---|
| PostgreSQL 16 | `packages/db` integration tests | `docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16` |
| Redis | `packages/worker` BullMQ tests | `docker run -p 6379:6379 redis:7` |

Compliance pack tests (`packages/compliance-packs/*`) are pure TypeScript with no external dependencies — they run without any infrastructure.

Copy `.env.example` to `.env` at the repo root and fill in `DATABASE_URL` and `REDIS_URL` before running worker tests.

---

## What Is Not Yet Tested

| Area | Status |
|---|---|
| Next.js Server Actions | Not tested — planned unit tests with mocked Prisma |
| API routes | Not tested — covered by E2E plan |
| UI components | Not tested — visual regression planned |
| E2E flows | Planned with Playwright (not yet implemented) |

---

## Planned: E2E Testing with Playwright

Playwright will cover critical user flows end-to-end against a seeded test database:

- [ ] Employee hire → onboarding checklist completion
- [ ] Payroll run: initiate → preview → approve → finalize
- [ ] Leave request → manager approval
- [ ] Self-service payslip download
- [ ] Admin: create company, assign reseller

E2E tests will live in `apps/web/e2e/`.

---

## CI Recommendations

For a CI pipeline, run steps in this order:

```bash
pnpm install --frozen-lockfile
pnpm turbo type-check
pnpm turbo test
pnpm turbo build
```

Turborepo's remote cache can be enabled to skip unchanged packages between CI runs.
