# PayrollOS Global — Compliance Pack Guide

## What Is a Compliance Pack?

A compliance pack is a TypeScript module that encapsulates all statutory payroll calculation logic for a single country. Each pack implements the shared `CompliancePack` interface defined in `packages/compliance-packs/interface`. This makes every country interchangeable from the payroll worker's perspective — the worker loads the correct pack at runtime and calls the same interface methods regardless of country.

---

## The CompliancePack Interface

```typescript
interface CompliancePack {
  /** ISO 3166-1 alpha-2 country code */
  countryCode: string;

  /** Human-readable country name */
  name: string;

  /**
   * Calculate all statutory contributions (employee + employer).
   * Returns a breakdown of each contribution type and the amounts.
   */
  calculateContributions(input: ContributionInput): ContributionResult;

  /**
   * Calculate income tax withholding for the pay period.
   * Returns withholding amount and the tax bracket applied.
   */
  calculateTax(input: TaxInput): TaxResult;

  /**
   * Return upcoming statutory filing deadlines for the current period.
   */
  getFilingDeadlines(): FilingDeadline[];

  /**
   * Validate that an employee record has all required fields
   * for this country's statutory reporting (e.g., SSS number for PH).
   * Returns an array of validation errors (empty = valid).
   */
  validateEmployeeData(employee: EmployeeData): ValidationError[];
}
```

---

## Country Pack Reference

### Philippines (`packages/compliance-packs/ph`)

| Contribution | Employee | Employer | Notes |
|---|---|---|---|
| SSS | 4.5% | 9.5% | Monthly salary credit caps apply |
| PhilHealth | 2.5% | 2.5% | 5% total; salary ceiling ₱100,000 |
| Pag-IBIG (HDMF) | 2% | 2% | Max ₱200/mo employee; ₱100 minimum |

**Tax:** TRAIN Law 2025 — first ₱250,000 annual income is exempt. Progressive brackets apply above that threshold.

**Required employee fields:** SSS number, PhilHealth number, Pag-IBIG MID, TIN.

---

### United States (`packages/compliance-packs/us`)

| Contribution | Employee | Employer | Notes |
|---|---|---|---|
| Social Security (FICA) | 6.2% | 6.2% | Wage base cap $168,600 (2024) |
| Medicare | 1.45% | 1.45% | Additional 0.9% employee above $200K |

**Tax:** IRS 2025 federal withholding tables. State tax not included in base pack (extensible).

**Required employee fields:** SSN, W-4 filing status, allowances.

---

### Australia (`packages/compliance-packs/au`)

| Contribution | Employee | Employer | Notes |
|---|---|---|---|
| Superannuation Guarantee | — | 11.5% | Employer only; paid to super fund |
| Medicare Levy | 2% | — | Employee only; part of PAYG |

**Tax:** PAYG withholding using ATO 2024–25 weekly/fortnightly/monthly tax tables.

**Required employee fields:** TFN, super fund USI + member number.

---

### Canada (`packages/compliance-packs/ca`)

| Contribution | Employee | Employer | Notes |
|---|---|---|---|
| CPP (Canada Pension Plan) | 5.95% | 5.95% | YMPE $68,500; basic exemption $3,500 |
| EI (Employment Insurance) | 1.66% | 2.32% | Employer pays 1.4× employee rate |

**Tax:** CRA 2025 federal brackets + Ontario provincial brackets (default province; extensible per province).

**Required employee fields:** SIN, province of employment.

---

### United Kingdom (`packages/compliance-packs/gb`)

| Contribution | Employee | Employer | Notes |
|---|---|---|---|
| NI Class 1 (primary) | 8% / 2% | — | 8% £12,570–£50,270; 2% above |
| NI Class 1 (secondary) | — | 13.8% | Employer above £9,100 secondary threshold |

**Tax:** PAYE 2024–25 — 20% basic (£12,571–£50,270), 40% higher (£50,271–£125,140), 45% additional (above £125,140). Personal allowance £12,570.

**Required employee fields:** NI number, tax code.

---

### Singapore (`packages/compliance-packs/sg`)

CPF contributions are age-graduated:

| Age Band | Employee | Employer |
|---|---|---|
| ≤ 55 | 20% | 17% |
| 56–60 | 15% | 14% |
| 61–65 | 9.5% | 9% |
| 66–70 | 7% | 7.5% |
| > 70 | 5% | 6.5% |

**Ordinary Wage (OW) ceiling:** $6,800/month. Additional Wage (AW) ceiling: $102,000 − total OW for the year.

**Tax:** Not withheld at payroll (Singapore uses annual self-assessment via IRAS). The pack calculates CPF only.

**Required employee fields:** NRIC/FIN, date of birth (for age-graduated rates), CPF account number.

---

## Adding a New Country Pack

1. Create a new package: `packages/compliance-packs/xx/` (replace `xx` with ISO country code, lowercase).

2. Add `package.json`:
   ```json
   {
     "name": "@payrollos/compliance-packs-xx",
     "version": "0.0.1",
     "main": "./src/index.ts",
     "dependencies": {
       "@payrollos/compliance-packs-interface": "workspace:*"
     }
   }
   ```

3. Implement the interface in `src/index.ts`:
   ```typescript
   import type { CompliancePack } from '@payrollos/compliance-packs-interface';

   export const pack: CompliancePack = {
     countryCode: 'XX',
     name: 'Country Name',
     calculateContributions(input) { /* ... */ },
     calculateTax(input) { /* ... */ },
     getFilingDeadlines() { /* ... */ },
     validateEmployeeData(employee) { /* ... */ },
   };
   ```

4. Write Vitest tests in `src/__tests__/xx.test.ts`. Cover:
   - Contribution calculation at various salary bands
   - Tax calculation at bracket boundaries
   - Filing deadline list is non-empty
   - Employee validation catches missing required fields

5. Register the pack in `packages/worker/src/packLoader.ts` by adding the `XX` case.

6. Add the package to the root `pnpm-workspace.yaml` if not already matched by glob.

---

## Running Compliance Pack Tests

```bash
# Run tests for all compliance packs from repo root
pnpm turbo test

# Run tests for a specific country pack
pnpm --filter @payrollos/compliance-packs-ph test
pnpm --filter @payrollos/compliance-packs-us test
pnpm --filter @payrollos/compliance-packs-au test
pnpm --filter @payrollos/compliance-packs-ca test
pnpm --filter @payrollos/compliance-packs-gb test
pnpm --filter @payrollos/compliance-packs-sg test
```

Test files live at: `packages/compliance-packs/*/src/__tests__/`

Current coverage: **28 tests passing** across 6 packs.
