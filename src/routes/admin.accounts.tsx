import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { KeyRound, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, ago } from "@/components/PortalShell";
import { EntityDialog, type Field } from "@/components/EntityDialog";
import { accountsStore, adminAudit, collegesStore, uid } from "@/lib/demo-stores";
import type { Account } from "@/lib/seed";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/accounts")({
  head: () => pageHead("Accounts", "Create and manage validator and institution admin logins."),
  component: Accounts,
});

function Accounts() {
  const list = accountsStore.use();
  const colleges = collegesStore.use();
  const [role, setRole] = useState<Account["role"]>("Validator");
  const [edit, setEdit] = useState<Account | null>(null);
  const blank: Account = { id: "", name: "", email: "", role, college: role === "Institution admin" ? colleges[0]?.name : undefined, active: true, lastActive: new Date().toISOString() };
  const fields: Field<Account>[] = [{ key: "name", label: "Full name", required: true }, { key: "email", label: "Email", required: true },
    ...(role === "Institution admin" ? [{ key: "college", label: "College", type: "select", options: colleges.map((c) => c.name) } as Field<Account>] : [])];
  const rows = list.filter((a) => a.role === role);
  return (
    <>
      <PageTitle title="Accounts" desc="Validator accounts and institution analytics logins."><Button onClick={() => setEdit(blank)}><Plus className="mr-1 h-4 w-4" />Add {role.toLowerCase()}</Button></PageTitle>
      <Tabs value={role} onValueChange={(v) => setRole(v as Account["role"])}><TabsList><TabsTrigger value="Validator">Validators</TabsTrigger><TabsTrigger value="Institution admin">Institution admins</TabsTrigger></TabsList></Tabs>
      <div className="overflow-hidden rounded-xl border bg-card"><Table>
        <TableHeader><TableRow><TableHead>Name</TableHead>{role === "Institution admin" && <TableHead className="hidden md:table-cell">College</TableHead>}<TableHead className="hidden sm:table-cell">Last active</TableHead><TableHead>Active</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>{rows.map((a) => (
          <TableRow key={a.id}><TableCell><div className="font-medium">{a.name}</div><div className="text-xs text-muted-foreground">{a.email}</div></TableCell>
            {role === "Institution admin" && <TableCell className="hidden md:table-cell">{a.college}</TableCell>}
            <TableCell className="hidden text-muted-foreground sm:table-cell">{ago(a.lastActive)}</TableCell>
            <TableCell><Switch checked={a.active} onCheckedChange={(v) => { accountsStore.set((s) => s.map((x) => x.id === a.id ? { ...x, active: v } : x)); adminAudit(v ? "Reactivated account" : "Deactivated account", a.name); }} /></TableCell>
            <TableCell className="space-x-1 text-right whitespace-nowrap">
              <Button size="sm" variant="ghost" onClick={() => { adminAudit("Reset password", a.name); toast.success(`Reset link sent to ${a.email}`); }}><KeyRound className="h-4 w-4" /></Button>
              <Button size="sm" variant="ghost" onClick={() => setEdit(a)}>Edit</Button></TableCell></TableRow>
        ))}</TableBody></Table></div>
      <EntityDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? "Edit account" : `Add ${role.toLowerCase()}`} fields={fields} value={edit ?? blank}
        onSave={(v) => { if (v.id) accountsStore.set((s) => s.map((x) => x.id === v.id ? v : x)); else { accountsStore.set((s) => [...s, { ...v, id: uid() }]); toast.success(`Invite sent to ${v.email}`); } adminAudit(v.id ? "Edited account" : `Created ${v.role.toLowerCase()}`, v.name); }} />
    </>
  );
}
