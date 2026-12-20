"use client";

import { useState } from "react";
import { useConfirm } from "@/components/providers/confirm-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Trash2 } from "lucide-react";
import { PaymentDialog } from "./payment-dialog";

type Project = { id: string; name: string; color: string; paymentAmt: number | null; paymentFreq: string | null };
type Payment = {
  id: string; amount: number; currency: string; dueDate: string | Date;
  paidAt: string | Date | null; status: string; notes: string | null;
};

const STATUS_LABEL: Record<string, string> = { pending: "Pendente", paid: "Pago", overdue: "Em atraso" };
const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  paid: "default",
  overdue: "destructive",
};

function fmt(date: string | Date) {
  return new Date(date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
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
  const [prevInitialPayments, setPrevInitialPayments] = useState(initialPayments);
  const confirm = useConfirm();

  if (initialPayments !== prevInitialPayments) {
    setPrevInitialPayments(initialPayments);
    setPayments(initialPayments);
  }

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
        <PaymentDialog project={project} onDone={refresh} showMarkAsPaidOption />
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
