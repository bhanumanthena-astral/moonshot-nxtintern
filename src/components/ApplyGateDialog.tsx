import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { applyGate, useApplyGate } from "@/lib/apply-gate";

export function ApplyGateDialog() {
  const missing = useApplyGate();
  const first = missing?.[0]?.section ?? "personal";
  return (
    <Dialog open={!!missing} onOpenChange={(o) => !o && applyGate.close()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Finish your basics to apply</DialogTitle>
          <DialogDescription className="text-base">A few details help us show you better matches and fill forms for you later.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {missing?.map((m) => <li key={m.text} className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm font-medium"><span className="h-2 w-2 rounded-full bg-coral" />{m.text}</li>)}
        </ul>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={applyGate.close}>Not now</Button>
          <Button asChild onClick={applyGate.close}><Link to="/profile" hash={first}>Update My Story</Link></Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
