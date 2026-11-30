import { vi } from "vitest";

/**
 * Global test setup for `@pulih/web`.
 *
 * `next/navigation` reads an App Router context that only exists inside a real
 * Next render, so any component calling `useRouter`/`useSearchParams` throws
 * "invariant expected app router to be mounted" under jsdom. Every form added in
 * WBS 1.9 navigates, so the mock lives here once instead of in each spec.
 *
 * Specs that need to assert navigation import `routerDouble` from this module.
 */
export const routerDouble = {
  replace: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  prefetch: vi.fn(),
};

/** Mutable query string so `useSearchParams` can be steered per test. */
export const searchParamsDouble = {
  value: new URLSearchParams(),
};

/** Mutable pathname so `usePathname` can be steered per test. */
export const pathnameDouble = {
  value: "/",
};

vi.mock("next/navigation", () => ({
  useRouter: () => routerDouble,
  useSearchParams: () => searchParamsDouble.value,
  usePathname: () => pathnameDouble.value,
  redirect: vi.fn(),
  notFound: vi.fn(),
}));