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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Check, Trash2 } from "lucide-react";

type Project = { id: string; name: string; color: string; paymentAmt: number | null; paymentFreq: string | null };
type Payment = {
  id: string; amount: number; currency: string; dueDate: string | Date;
  paidAt: string | Date | null; status: string; notes: string | null;
};

const schema = z.object({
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
  return new Date(date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function AddPaymentDialog({ project, onDone }: { project: Project; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      amount: project.paymentAmt ?? undefined,
    },
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, projectId: project.id, currency: "BRL" }),
    });
    setLoading(false);
    if (res.ok) {
      setOpen(false);
      reset();
      onDone();
    }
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
              <Label>Projeto</Label>
              <Input value={project.name} disabled className="bg-muted text-muted-foreground" />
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

export function PaymentsTab({
  projectId,
  payments: initialPayments,
  project,
}: {
  projectId: string;
  payments: Payment[];
  project: Project;
}) {
  const [payments, setPayments] = useState(initialPayments);
  const confirm = useConfirm();

  async function refresh() {
    type ApiPayment = Payment & { projectId: string };
    const res = await fetch("/api/payments");
    const all = await res.json() as ApiPayment[];
    const filtered = all.filter((p) => p.projectId === projectId);
    setPayments(filtered);
  }

  async function markPaid(id: string) {
    const res = await fetch(`/api/payments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "paid", paidAt: new Date().toISOString() }),
    });
    if (res.ok) {
      await refresh();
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

  const totalPending = enriched.filter((p) => p.computedStatus === "pending").reduce((s, p) => s + p.amount, 0);
  const totalOverdue = enriched.filter((p) => p.computedStatus === "overdue").reduce((s, p) => s + p.amount, 0);
  const totalPaid = enriched.filter((p) => p.computedStatus === "paid").reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Resumo Financeiro</h2>
        <AddPaymentDialog project={project} onDone={refresh} />
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Pendente", value: totalPending, colorClass: "text-amber-600" },
          { label: "Em atraso", value: totalOverdue, colorClass: "text-destructive" },
          { label: "Pago (total)", value: totalPaid, colorClass: "text-green-600" },
        ].map(({ label, value, colorClass }) => (
          <div key={label} className="rounded-lg border p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className={`text-xl font-bold mt-1 ${colorClass}`}>R$ {value.toFixed(2)}</p>
          </div>
        ))}
      </div>

      {payments.length === 0 && <p className="text-sm text-muted-foreground py-4 text-center">Nenhum pagamento registado para este projeto.</p>}

      <div className="grid gap-2">
        {enriched.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded-lg border px-4 py-3 bg-card">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">R$ {p.amount.toFixed(2)}</span>
                <Badge variant={STATUS_VARIANT[p.computedStatus] ?? "outline"}>
                  {STATUS_LABEL[p.computedStatus] ?? p.computedStatus}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">Vencimento: {fmt(p.dueDate)}</p>
              {p.notes && <p className="text-xs text-muted-foreground mt-1 bg-muted/50 rounded px-2 py-1 italic">{p.notes}</p>}
            </div>
            
            <div className="flex items-center gap-1 shrink-0">
              {p.computedStatus !== "paid" && (
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => markPaid(p.id)} title="Marcar como pago">
                  <Check className="h-4 w-4 text-green-600" />
                </Button>
              )}
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(p.id)} title="Eliminar pagamento">
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
