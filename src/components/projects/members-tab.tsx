"use client";

import { useState } from "react";
import { useConfirm } from "@/components/providers/confirm-provider";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";

type Person = { id: string; name: string; email: string | null; role: string | null };
type Member = { projectId: string; personId: string; role: string; person: Person };

export function MembersTab({ projectId, members: initial, people }: { projectId: string; members: Member[]; people: Person[] }) {
  const [members, setMembers] = useState(initial);
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [personId, setPersonId] = useState("");
  const [role, setRole] = useState("member");

  const available = people.filter((p) => !members.some((m) => m.personId === p.id));

  async function add() {
    if (!personId) return;
    setLoading(true);
    const res = await fetch(`/api/projects/${projectId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personId, role }),
    });
    const member = await res.json();
    setMembers((prev) => [...prev, member]);
    setLoading(false);
    setOpen(false);
    setPersonId("");
    setRole("member");
  }

  async function remove(pid: string) {
    const ok = await confirm({
      title: "Remover Membro?",
      description: "Tem a certeza que deseja remover este membro do projeto?",
      confirmText: "Remover",
      variant: "destructive",
    });
    if (!ok) return;
    await fetch(`/api/projects/${projectId}/members/${pid}`, { method: "DELETE" });
    setMembers((prev) => prev.filter((m) => m.personId !== pid));
  }

  function initials(name: string) {
    return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />Adicionar Membro
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader><DialogTitle>Adicionar Membro</DialogTitle></DialogHeader>
            {people.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">
                Não há pessoas criadas ainda. Cria primeiro em{" "}
                <a href="/dashboard/people" className="text-primary underline">Pessoas</a>.
              </p>
            ) : available.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">Todos os contactos já são membros deste projeto.</p>
            ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Pessoa</Label>
                <Select value={personId} onValueChange={(v: string | null) => setPersonId(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar pessoa...">
                      {personId ? people.find((p) => p.id === personId)?.name : null}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {available.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Papel</Label>
                <Select defaultValue="member" onValueChange={(v) => setRole(v ?? "member")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lead">Lead</SelectItem>
                    <SelectItem value="member">Membro</SelectItem>
                    <SelectItem value="client">Cliente</SelectItem>
                    <SelectItem value="stakeholder">Stakeholder</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button onClick={add} disabled={!personId || loading}>
                  {loading ? "A adicionar..." : "Adicionar"}
                </Button>
              </div>
            </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {members.length === 0 && <p className="text-sm text-muted-foreground">Nenhum membro ainda.</p>}

      <div className="space-y-2">
        {members.map((m) => (
          <div key={m.personId} className="flex items-center gap-3 rounded-md border px-3 py-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">{initials(m.person.name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{m.person.name}</p>
              {m.person.email && <p className="text-xs text-muted-foreground">{m.person.email}</p>}
            </div>
            <span className="text-xs text-muted-foreground capitalize">{m.role}</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => remove(m.personId)}>
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
