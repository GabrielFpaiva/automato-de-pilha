/// <reference types="vite/client" />

declare module 'bun:test' {
  export function describe(name: string, fn: () => void): void
  export const it: {
    (name: string, fn: () => void | Promise<void>): void
    each<T>(cases: readonly T[]): (name: string, fn: (value: T) => void) => void
  }
  export function expect(actual: unknown): {
    toBe(expected: unknown): void
    toEqual(expected: unknown): void
    toHaveLength(expected: number): void
    toBeGreaterThan(expected: number): void
    toBeLessThanOrEqual(expected: number): void
    toMatchObject(expected: unknown): void
    toThrow(expected?: string): void
  }
}

