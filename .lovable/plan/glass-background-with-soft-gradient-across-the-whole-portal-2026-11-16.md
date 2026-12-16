# Glass background with soft gradient across the whole portal

## What you'll see
- A calm, light gradient background behind every page: soft teal glow top-left, faint navy/blue wash top-right, a hint of warm gold low on the page. Stays light so text keeps strong contrast; no coral (design book reserves it for Apply/urgency).
- Frosted-glass surfaces on top: the top menu bar, the five filter tiles, opportunity cards, the "Did you apply?" card, the notice board panel and strip, the phone bottom tab bar, and admin/validator/institution panels.
- Glass = semi-transparent white, gentle blur, thin bright border and soft shadow, so the gradient shows through subtly.
- Selected tile stays solid navy, Apply stays solid coral, so key actions still pop.

## Scope
- Applies to all four portals (Student, Validator, Institution, Super Admin).
- Visual only: no counts, buttons, filters or flows change.
- Respects "reduce motion" and stays readable on phones (lighter blur on small screens for speed).

## Technical details
- styles.css: add tokens `--glass`, `--glass-strong`, `--glass-border`, `--gradient-canvas`; utilities `bg-app-gradient` (fixed, layered radial gradients from teal/navy/gold tokens) and `glass` / `glass-strong` (standard `backdrop-filter` only, no -webkit- duplicate).
- __root.tsx: apply `bg-app-gradient` to the page wrapper; Home replaces `bg-canvas` with transparent.
- Swap `bg-card`/`bg-background` for glass utilities in AppHeader, StudentNav bottom bar, QuickFilterCards, OpportunityCard, CardStack, ApplyCheckIn, NoticeBoard, and PortalShell Panel/Stat (covers admin portals).
- Update the design memory with the glass/gradient rule.
- Verify with Playwright screenshots on laptop and phone for Home, Saved, Validator and Admin.
