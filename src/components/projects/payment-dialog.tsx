"use client";

import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus } from "lucide-react";

const schema = z.object({
  amount: z.number().positive("Valor inválido"),
  dueDate: z.string().min(1, "Obrigatório"),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export type PaymentDialogProject = {
  id: string;
  name: string;
  paymentAmt?: number | null;
};

type PaymentDialogProps = {
  project: PaymentDialogProject;
  onDone: () => void | Promise<void>;
  trigger?: React.ReactNode;
  defaultAmount?: number;
  defaultDueDate?: string;
  defaultNotes?: string;
  openHoursAmount?: number;
  openHoursNotes?: string;
  showMarkAsPaidOption?: boolean;
  defaultMarkAsPaid?: boolean;
};

function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function PaymentDialog({
  project,
  onDone,
  trigger,
  defaultAmount,
  defaultDueDate,
  defaultNotes,
  openHoursAmount,
  openHoursNotes,
  showMarkAsPaidOption = true,
  defaultMarkAsPaid = false,
}: PaymentDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [markAsPaid, setMarkAsPaid] = useState(defaultMarkAsPaid);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resolvedDefaultAmount =
    defaultAmount !== undefined
      ? defaultAmount
      : project.paymentAmt && project.paymentAmt > 0
      ? project.paymentAmt
      : undefined;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      amount: resolvedDefaultAmount,
      dueDate: defaultDueDate ?? getTodayIsoDate(),
      notes: defaultNotes ?? "",
    },
  });

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setErrorMsg(null);
      setMarkAsPaid(defaultMarkAsPaid);
      reset({
        amount:
          defaultAmount !== undefined
            ? Number(defaultAmount.toFixed(2))
            : project.paymentAmt && project.paymentAmt > 0
            ? project.paymentAmt
            : undefined,
        dueDate: defaultDueDate ?? getTodayIsoDate(),
        notes: defaultNotes ?? "",
      });
    }
  };

  async function onSubmit(data: FormData) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          projectId: project.id,
          currency: "BRL",
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error ? "Erro ao registrar pagamento." : "Falha ao salvar pagamento.");
        setLoading(false);
        return;
      }

      const created = (await res.json()) as { id: string };

      if (markAsPaid && created?.id) {
        await fetch(`/api/payments/${created.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "paid",
            paidAt: new Date().toISOString(),
          }),
        });
      }

      setOpen(false);
      reset();
      await onDone();
    } catch (err) {
      console.error("Erro ao criar pagamento:", err);
      setErrorMsg("Erro de conexão ao salvar pagamento.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {trigger ? (
        <span onClick={() => handleOpenChange(true)} className="inline-flex">
          {trigger}
        </span>
      ) : (
        <Button size="sm" onClick={() => handleOpenChange(true)}>
          <Plus className="h-4 w-4 mr-1" />
          Novo Pagamento
        </Button>
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Novo Pagamento</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1">
              <Label>Projeto</Label>
              <Input value={project.name} disabled className="bg-muted text-muted-foreground" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <Label>Valor (R$) *</Label>
                {openHoursAmount !== undefined && openHoursAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setValue("amount", Number(openHoursAmount.toFixed(2)), { shouldValidate: true });
                      if (openHoursNotes) {
                        setValue("notes", openHoursNotes);
                      }
                    }}
                    className="text-xs font-medium text-primary hover:underline cursor-pointer"
                  >
                    Usar horas em aberto (R$ {openHoursAmount.toFixed(2)})
                  </button>
                )}
              </div>
              <Input
                type="number"
                step="0.01"
                {...register("amount", { valueAsNumber: true })}
                placeholder="0.00"
              />
              {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
            </div>

            <div className="space-y-1">
              <Label>Data de vencimento *</Label>
              <Input type="date" {...register("dueDate")} />
              {errors.dueDate && <p className="text-xs text-destructive">{errors.dueDate.message}</p>}
            </div>

            <div className="space-y-1">
              <Label>Notas</Label>
              <Textarea {...register("notes")} rows={2} placeholder="Ex: Referente às horas trabalhadas..." />
            </div>

            {showMarkAsPaidOption && (
              <label className="flex items-start gap-2.5 rounded-lg border bg-muted/30 p-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={markAsPaid}
                  onChange={(e) => setMarkAsPaid(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-input accent-primary cursor-pointer"
                />
                <div className="space-y-0.5">
                  <span className="text-sm font-medium block">Já foi pago</span>
                  <span className="text-xs text-muted-foreground block">
                    Marca este pagamento como quitado imediatamente e dá baixa nas horas em aberto correspondentes.
                  </span>
                </div>
              </label>
            )}

            {errorMsg && <p className="text-xs text-destructive">{errorMsg}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "A guardar..." : "Guardar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
