"use client";

import { useState } from "react";
import { useConfirm } from "@/components/providers/confirm-provider";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Check, Trash2 } from "lucide-react";

type Project = { id: string; name: string; color: string; paymentAmt: number | null; paymentFreq: string | null };
type Payment = {
  id: string; amount: number; currency: string; dueDate: string | Date;
  paidAt: string | Date | null; status: string; notes: string | null;
  project: { id: string; name: string; color: string };
};

const schema = z.object({
  projectId: z.string().min(1, "Seleciona um projeto"),
  amount: z.number().positive("Valor inválido"),
  dueDate: z.string().min(1, "Obrigatório"),
  notes: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

const STATUS_LABEL: Record<string, string> = { pending: "Pendente", paid: "Pago", overdue: "Em atraso" };
const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  paid: "default",
  overdue: "destructive",
};

function fmt(date: string | Date) {
  return new Date(date).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" });
}

function AddPaymentDialog({ projects, onDone }: { projects: Project[]; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
  });
  const projectId = watch("projectId");

  async function onSubmit(data: FormData) {
    setLoading(true);
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, currency: "BRL" }),
    });
    setLoading(false);
    if (res.ok) { setOpen(false); reset(); onDone(); }
  }

  function onProjectChange(id: string | null) {
    setValue("projectId", id ?? "");
    const p = projects.find((p) => p.id === id);
    if (p?.paymentAmt) setValue("amount", p.paymentAmt);
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 mr-1" />Novo Pagamento
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader><DialogTitle>Novo Pagamento</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1">
              <Label>Projeto *</Label>
              <Select value={projectId} onValueChange={onProjectChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar projeto...">
                    {projects.find((p) => p.id === projectId)?.name}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.projectId && <p className="text-xs text-destructive">{errors.projectId.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Valor (R$) *</Label>
              <Input type="number" step="0.01" {...register("amount", { valueAsNumber: true })} placeholder="0.00" />
              {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Data de vencimento *</Label>
              <Input type="date" {...register("dueDate")} />
              {errors.dueDate && <p className="text-xs text-destructive">{errors.dueDate.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Notas</Label>
              <Textarea {...register("notes")} rows={2} />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={loading}>{loading ? "A guardar..." : "Guardar"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function PaymentsClient({ payments: initial, projects }: { payments: Payment[]; projects: Project[] }) {
  const [payments, setPayments] = useState(initial);
  const confirm = useConfirm();
  const [filterStatus, setFilterStatus] = useState<string>("all");

  async function refresh() {
    const res = await fetch("/api/payments");
    setPayments(await res.json());
  }

  async function markPaid(id: string) {
    const res = await fetch(`/api/payments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "paid", paidAt: new Date().toISOString() }),
    });
    if (res.ok) {
      const updated = await res.json();
      setPayments((prev) => prev.map((p) => p.id === id ? updated : p));
    }
  }

  async function remove(id: string) {
    const ok = await confirm({
      title: "Eliminar Pagamento?",
      description: "Tem a certeza que deseja eliminar este registo de pagamento?",
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;
    await fetch(`/api/payments/${id}`, { method: "DELETE" });
    setPayments((prev) => prev.filter((p) => p.id !== id));
  }

  const now = new Date();
  const enriched = payments.map((p) => ({
    ...p,
    computedStatus: p.status === "paid" ? "paid" : new Date(p.dueDate) < now ? "overdue" : "pending",
  }));

  const filtered = filterStatus === "all" ? enriched : enriched.filter((p) => p.computedStatus === filterStatus);

  const totalPending = enriched.filter((p) => p.computedStatus === "pending").reduce((s, p) => s + p.amount, 0);
  const totalOverdue = enriched.filter((p) => p.computedStatus === "overdue").reduce((s, p) => s + p.amount, 0);
  const totalPaid = enriched.filter((p) => p.computedStatus === "paid").reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pagamentos</h1>
        <AddPaymentDialog projects={projects} onDone={refresh} />
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Pendente", value: totalPending, status: "pending" },
          { label: "Em atraso", value: totalOverdue, status: "overdue" },
          { label: "Pago (total)", value: totalPaid, status: "paid" },
        ].map(({ label, value, status }) => (
          <button
            key={status}
            onClick={() => setFilterStatus(filterStatus === status ? "all" : status)}
            className={`rounded-lg border p-4 text-left transition-colors hover:bg-accent ${filterStatus === status ? "border-primary bg-accent" : ""}`}
          >
            <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-xl font-bold mt-1">R$ {value.toFixed(2)}</p>
          </button>
        ))}
      </div>

      {payments.length === 0 && <p className="text-sm text-muted-foreground">Nenhum pagamento registado.</p>}

      <div className="grid gap-2">
        {filtered.map((p) => (
          <div key={p.id} className="flex items-center gap-4 rounded-lg border px-4 py-3">
            <span className="w-3 h-3 rounded-full shrink-0" style={{ background: p.project.color }} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{p.project.name}</p>
              {p.notes && <p className="text-xs text-muted-foreground truncate">{p.notes}</p>}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-sm font-semibold">R$ {p.amount.toFixed(2)}</span>
              <span className="text-xs text-muted-foreground">{fmt(p.dueDate)}</span>
              <Badge variant={STATUS_VARIANT[p.computedStatus] ?? "outline"}>
                {STATUS_LABEL[p.computedStatus] ?? p.computedStatus}
              </Badge>
              {p.computedStatus !== "paid" && (
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => markPaid(p.id)} title="Marcar como pago">
                  <Check className="h-4 w-4 text-green-600" />
                </Button>
              )}
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(p.id)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
