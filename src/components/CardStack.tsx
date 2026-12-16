import { useRef, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Mobile swipeable deck: top card plus two peeking behind; last slot is a "See all" tile. */
export function CardStack({ items, label, onSeeAll }: { items: { key: string; node: ReactNode }[]; label: string; onSeeAll: () => void }) {
  const total = items.length + 1; // + See all tile
  const [i, setI] = useState(0);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const moved = useRef(false);
  const dxRef = useRef(0);
  const go = (n: number) => setI(Math.max(0, Math.min(total - 1, n)));

  const onDown = (e: React.PointerEvent) => { start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved.current = false; };
  const onMove = (e: React.PointerEvent) => {
    const s = start.current; if (!s) return;
    const x = e.clientX - s.x, y = e.clientY - s.y;
    if (!moved.current) {
      if (Math.abs(x) < 8) return;
      if (Math.abs(y) > Math.abs(x)) { start.current = null; return; }
      moved.current = true; setDragging(true);
      (e.currentTarget as HTMLElement).setPointerCapture(s.id);
    }
    dxRef.current = x; setDx(x);
  };
  const onUp = () => {
    if (moved.current) { const d = dxRef.current; if (d < -70) go(i + 1); else if (d > 70) go(i - 1); }
    dxRef.current = 0;
    start.current = null; setDx(0); setDragging(false);
  };

  const slot = (n: number) => (n < items.length ? items[n]!.node : (
    <button onClick={onSeeAll} className="flex h-full min-h-[260px] w-full flex-col items-center justify-center gap-2 rounded-xl border bg-card p-6 text-teal-deep shadow-soft">
      <span className="font-display text-xl font-bold text-foreground">See all {items.length}</span>
      <span className="flex items-center gap-1 text-sm font-medium">Open the full list <ArrowRight className="h-4 w-4" /></span>
    </button>
  ));

  return (
    <div role="region" aria-roledescription="card stack" aria-label={`${label}, card ${Math.min(i + 1, items.length)} of ${items.length}`} tabIndex={0}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); }}
      className="space-y-3 focus-visible:outline-none">
      <div className="relative grid pb-4" style={{ touchAction: "pan-y" }}>
        {[2, 1, 0].map((depth) => {
          const n = i + depth; if (n >= total) return null;
          const top = depth === 0;
          const style: React.CSSProperties = top
            ? { transform: `translateX(${dx}px) rotate(${dx / 25}deg)`, transition: dragging ? "none" : undefined }
            : { transform: `translateY(${depth * 9}px) scale(${1 - depth * 0.045})`, opacity: 1 - depth * 0.25 };
          return (
            <div key={n < items.length ? items[n]!.key : "see-all"} aria-hidden={!top} inert={!top || undefined}
              onPointerDown={top ? onDown : undefined} onPointerMove={top ? onMove : undefined} onPointerUp={top ? onUp : undefined} onPointerCancel={top ? onUp : undefined}
              onDragStartCapture={(e) => e.preventDefault()}
              onClickCapture={top ? (e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } } : undefined}
              style={{ ...style, gridArea: "1 / 1", zIndex: 10 - depth }}
              className={cn("origin-bottom select-none transition-[transform,opacity] duration-300 ease-[cubic-bezier(.2,.9,.3,1.2)] motion-reduce:transition-none", top ? "shadow-lift rounded-xl" : "pointer-events-none")}>
              {slot(n)}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between">
        <span className="tabular text-sm text-muted-foreground">{i < items.length ? `${i + 1} of ${items.length}` : "All caught up"}</span>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: total }, (_, n) => (
            <button key={n} aria-label={n < items.length ? `Card ${n + 1}` : "See all"} onClick={() => go(n)}
              className="grid h-6 w-4 place-items-center">
              <span className={cn("block h-1.5 rounded-full transition-all", n === i ? "w-4 bg-primary" : "w-1.5 bg-border")} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
