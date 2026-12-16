import { useEffect, useRef } from "react";

/**
 * Student Portal background: a micro-dot canvas whose dots shift gently with
 * the pointer (or device tilt on phones). Motion is skipped for anyone who
 * asks their device to reduce motion.
 */
export function DotBackground() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = layer.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const set = (x: number, y: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--px", `${x * -18}px`);
        el.style.setProperty("--py", `${y * -18}px`);
      });
    };

    const onMove = (e: PointerEvent) =>
      set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);

    const onTilt = (e: DeviceOrientationEvent) =>
      set(
        Math.max(-1, Math.min(1, (e.gamma ?? 0) / 30)) / 2,
        Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 30)) / 2,
      );

    window.addEventListener("pointermove", onMove);
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-canvas">
      <div ref={layer} className="dot-layer" />
    </div>
  );
}
