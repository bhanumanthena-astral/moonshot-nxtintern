import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type Field<T> = { key: keyof T & string; label: string; type?: "text" | "number" | "select"; options?: string[]; required?: boolean };

/** Simple add/edit dialog driven by a field list. */
export function EntityDialog<T extends object>({ open, onOpenChange, title, fields, value, onSave }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; fields: Field<T>[]; value: T; onSave: (v: T) => void;
}) {
  const [v, setV] = useState(value);
  useEffect(() => { if (open) setV(value); }, [open, value]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSave(v); onOpenChange(false); }}>
          {fields.map((f): ReactNode => (
            <div key={f.key} className="space-y-1.5"><Label>{f.label}</Label>
              {f.type === "select" ? (
                <Select value={String((v as Record<string, unknown>)[f.key] ?? "")} onValueChange={(x) => setV({ ...v, [f.key]: x })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{f.options!.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select>
              ) : (
                <Input required={f.required} type={f.type ?? "text"} value={String((v as Record<string, unknown>)[f.key] ?? "")} onChange={(e) => setV({ ...v, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })} />
              )}
            </div>
          ))}
          <DialogFooter><Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit">Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
