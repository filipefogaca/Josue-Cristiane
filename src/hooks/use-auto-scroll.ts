import { useEffect } from "react";

// Ajuste aqui se quiser mudar o comportamento.
const START_DELAY_MS = 1500; // espera antes de começar, para a pessoa ver o topo
const SPEED_PX_PER_S = 60; // velocidade da descida (menor = mais devagar)
const RAMP_MS = 800; // aceleração suave no começo
const TOP_MARGIN_PX = 16; // folga acima do título da lista

const STOP_EVENTS = ["wheel", "touchstart", "pointerdown", "mousedown", "keydown"] as const;

/**
 * Desce a página devagar até o elemento com o id informado e para no primeiro
 * toque, clique, rolagem ou tecla. Não roda se a pessoa pediu "reduzir movimento",
 * se a página abriu com #âncora ou se já está rolada.
 */
export function useAutoScrollTo(targetId: string) {
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    if (window.location.hash || window.scrollY > 0) return;

    let timer = 0;
    let frame = 0;
    let pos = 0;
    let last = 0;
    let startedAt = 0;

    const stop = () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      STOP_EVENTS.forEach((e) => window.removeEventListener(e, stop));
    };

    const step = (now: number) => {
      const target = document.getElementById(targetId);
      if (!target) return stop();
      // Se algo além de nós mexeu na página (ex.: arrastar a barra), paramos.
      if (Math.abs(window.scrollY - pos) > 3) return stop();

      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const speed = SPEED_PX_PER_S * Math.min(1, (now - startedAt) / RAMP_MS);
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const goal = Math.min(
        target.getBoundingClientRect().top + window.scrollY - TOP_MARGIN_PX,
        maxScroll,
      );

      pos = Math.min(pos + speed * dt, goal);
      window.scrollTo({ top: pos, behavior: "instant" });
      if (pos >= goal) return stop();
      frame = requestAnimationFrame(step);
    };

    STOP_EVENTS.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    timer = window.setTimeout(() => {
      pos = window.scrollY;
      last = startedAt = performance.now();
      frame = requestAnimationFrame(step);
    }, START_DELAY_MS);

    return stop;
  }, [targetId]);
}
