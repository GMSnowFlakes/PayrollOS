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
