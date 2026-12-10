import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAutoScrollTo } from "@/hooks/use-auto-scroll";

let scrollY = 0;
const TARGET_TOP = 2000; // posição do alvo na página
const GOAL = TARGET_TOP - 16; // topo do alvo menos a folga

beforeEach(() => {
  vi.useFakeTimers();
  scrollY = 0;
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => scrollY });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
  Object.defineProperty(document.documentElement, "scrollHeight", {
    configurable: true,
    value: 5000,
  });
  window.scrollTo = ((opts: ScrollToOptions) => {
    scrollY = opts.top ?? 0;
  }) as typeof window.scrollTo;
  const el = document.createElement("main");
  el.id = "presentes";
  el.getBoundingClientRect = () => ({ top: TARGET_TOP - scrollY }) as DOMRect;
  document.body.appendChild(el);
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
  window.location.hash = "";
});

describe("useAutoScrollTo", () => {
  it("espera um pouco, desce devagar e para na lista", () => {
    renderHook(() => useAutoScrollTo("presentes"));
    vi.advanceTimersByTime(1000);
    expect(scrollY).toBe(0); // ainda no atraso inicial
    vi.advanceTimersByTime(10_000);
    expect(scrollY).toBeGreaterThan(100);
    expect(scrollY).toBeLessThan(GOAL);
    vi.advanceTimersByTime(60_000);
    expect(scrollY).toBeCloseTo(GOAL, 0);
  });

  it("para no primeiro toque", () => {
    renderHook(() => useAutoScrollTo("presentes"));
    vi.advanceTimersByTime(6000);
    const at = scrollY;
    expect(at).toBeGreaterThan(0);
    window.dispatchEvent(new Event("touchstart"));
    vi.advanceTimersByTime(30_000);
    expect(scrollY).toBe(at);
  });

  it("não começa se o toque vier antes do atraso inicial", () => {
    renderHook(() => useAutoScrollTo("presentes"));
    window.dispatchEvent(new Event("pointerdown"));
    vi.advanceTimersByTime(30_000);
    expect(scrollY).toBe(0);
  });

  it("não roda com 'reduzir movimento' ativado", () => {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({
      matches: true,
      media: q,
    })) as unknown as typeof window.matchMedia;
    renderHook(() => useAutoScrollTo("presentes"));
    vi.advanceTimersByTime(30_000);
    expect(scrollY).toBe(0);
    window.matchMedia = original;
  });
});
