"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTimer } from "@/components/providers/timer-provider";
import { useConfirm, useAlert } from "@/components/providers/confirm-provider";
import { Clock, DollarSign, Plus, Trash2, Play, Square, Check, RefreshCw, Coins, FileText, CreditCard } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { PaymentDialog } from "./payment-dialog";

type TimeLog = {
  id: string;
  projectId: string;
  description: string | null;
  startTime: string;
  endTime: string | null;
  durationSec: number | null;
  hourlyRate: number | null;
  status: string; // "pending" | "billed"
  createdAt: string;
  updatedAt: string;
};

type Payment = {
  id: string;
  projectId: string;
  amount: number;
  currency: string;
  dueDate: string | Date;
  paidAt: string | Date | null;
  status: string;
  notes: string | null;
  createdAt: string | Date;
};

type Props = {
  projectId: string;
  projectName?: string;
  projectSlug?: string;
  hourlyRate: number | null;
};

export function TimeLogsTab({ projectId, projectName, projectSlug, hourlyRate: initialHourlyRate }: Props) {
  const router = useRouter();
  const { activeLog, elapsedSeconds, isRunning, start } = useTimer();
  const confirm = useConfirm();
  const alert = useAlert();

  const [logs, setLogs] = useState<TimeLog[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const hourlyRate = initialHourlyRate ?? 0;

  // Estados para lançamento manual
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualDescription, setManualDescription] = useState("");
  const [manualStart, setManualStart] = useState("");
  const [manualEnd, setManualEnd] = useState("");
  const [manualLoading, setManualLoading] = useState(false);

  // Busca inicial e refresh de logs
  const fetchLogs = async () => {
    try {
      const [resLogs, resPayments] = await Promise.all([
        fetch(`/api/projects/${projectId}/time-logs`),
        fetch(`/api/payments`)
      ]);

      if (resLogs.ok) {
        const data = await resLogs.json();
        setLogs(data);
      }

      if (resPayments.ok) {
        const data = await resPayments.json() as (Payment & { projectId: string })[];
        setPayments(data.filter((p) => p.projectId === projectId));
      }
    } catch (error) {
      console.error("Erro ao buscar logs de tempo/pagamentos:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // Atualiza logs quando o timer ativo é finalizado
  useEffect(() => {
    if (!isRunning) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchLogs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  // Formata duração em texto legível
  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hrs > 0) {
      return `${hrs}h ${mins}m`;
    }
    return `${mins}m`;
  };

  // Formata hora legível de início e fim
  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Lógica de Lançamento Manual
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualStart || !manualEnd) {
      alert({ title: "Campos Obrigatórios", description: "Por favor, preencha a data/hora de início e fim." });
      return;
    }

    const startD = new Date(manualStart);
    const endD = new Date(manualEnd);

    if (endD <= startD) {
      alert({ title: "Intervalo Inválido", description: "A data de fim deve ser posterior à data de início." });
      return;
    }

    setManualLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/time-logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startTime: startD.toISOString(),
          endTime: endD.toISOString(),
          description: manualDescription || null,
        }),
      });

      if (res.ok) {
        setManualDescription("");
        setManualStart("");
        setManualEnd("");
        setShowManualForm(false);
        await fetchLogs();
      } else {
        const err = await res.json().catch(() => ({}));
        alert({ title: "Erro de Lançamento", description: "Erro ao salvar lançamento manual: " + (err.error || "Erro interno") });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setManualLoading(false);
    }
  };

  // Toggle status de pending para billed
  const handleToggleStatus = async (log: TimeLog) => {
    const nextStatus = log.status === "pending" ? "billed" : "pending";
    try {
      const res = await fetch(`/api/projects/${projectId}/time-logs/${log.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
        }),
      });

      if (res.ok) {
        setLogs((prev) =>
          prev.map((l) => (l.id === log.id ? { ...l, status: nextStatus } : l))
        );
      }
    } catch (err) {
      console.error("Erro ao alterar status:", err);
    }
  };

  // Excluir log de tempo
  const handleDeleteLog = async (log: TimeLog) => {
    const ok = await confirm({
      title: "Excluir log de tempo?",
      description: "Esta ação não pode ser desfeita.",
      confirmText: "Excluir",
      variant: "destructive",
    });

    if (!ok) return;

    try {
      const res = await fetch(`/api/projects/${projectId}/time-logs/${log.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setLogs((prev) => prev.filter((l) => l.id !== log.id));
      }
    } catch (err) {
      console.error("Erro ao apagar log:", err);
    }
  };

  // Live timer no próprio painel
  const isThisProjectActive = isRunning && activeLog?.projectId === projectId;

  // Cálculos de KPI
  const finishedLogs = logs.filter((l) => l.endTime !== null);
  
  const totalSeconds = finishedLogs.reduce((acc, curr) => acc + (curr.durationSec || 0), 0);
  const totalHours = totalSeconds / 3600;

  const pendingLogs = finishedLogs.filter((l) => l.status === "pending");
  const pendingSeconds = pendingLogs.reduce((acc, curr) => acc + (curr.durationSec || 0), 0);
  const pendingHours = pendingSeconds / 3600;

  const totalPendingFromLogs = pendingLogs
    .reduce((acc, curr) => acc + ((curr.durationSec || 0) / 3600) * (curr.hourlyRate || 0), 0);

  const totalBilled = finishedLogs
    .filter((l) => l.status === "billed")
    .reduce((acc, curr) => acc + ((curr.durationSec || 0) / 3600) * (curr.hourlyRate || 0), 0);

  // Valor total de pagamentos recebidos (pagos)
  const totalPaidPayments = payments
    .filter((p) => p.status === "paid")
    .reduce((acc, curr) => acc + curr.amount, 0);

  // Valor total trabalhado é a soma das horas trabalhadas + pagamentos recebidos
  const totalValueWorked = totalPendingFromLogs + totalBilled + totalPaidPayments;

  // A cobrar (em aberto) é o valor das horas pendentes
  const totalPending = totalPendingFromLogs;

  const formatTimerClock = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return [
      hrs.toString().padStart(2, "0"),
      mins.toString().padStart(2, "0"),
      secs.toString().padStart(2, "0"),
    ].join(":");
  };

  return (
    <div className="space-y-6">
      {/* Timer Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border bg-card print:hidden">
        <div className="flex items-center gap-3">
          <Clock className={`h-5 w-5 text-primary ${isThisProjectActive ? "animate-pulse" : ""}`} />
          <div>
            <h3 className="font-semibold text-sm">Cronômetro em Tempo Real</h3>
            <p className="text-xs text-muted-foreground">
              {isThisProjectActive
                ? `Gravando trabalho ativo no projeto. Taxa: R$ ${hourlyRate}/h`
                : hourlyRate > 0
                ? `Inicie o cronômetro para computar horas a R$ ${hourlyRate}/h`
                : "Defina uma taxa horária nas configurações do projeto para calcular valores."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isThisProjectActive ? (
            <div className="flex items-center gap-3 bg-muted/50 py-1.5 px-3 rounded-lg border">
              <span className="font-mono text-sm font-bold animate-pulse text-primary">
                {formatTimerClock(elapsedSeconds)}
              </span>
              <p className="text-xs text-muted-foreground border-l pl-2 max-w-[120px] truncate">
                {activeLog?.description || "Rastreador..."}
              </p>
            </div>
          ) : isRunning && activeLog ? (
            <p className="text-xs text-muted-foreground mr-2">
              (Existe outro timer rodando em: <span className="font-semibold">{activeLog.project?.name}</span>)
            </p>
          ) : null}


          {isThisProjectActive ? (
            // Apenas para indicação. A parada oficial pode ser feita pelo widget flutuante
            <Button
              onClick={() => {
                const widgetStopBtn = document.querySelector('[title="Parar Timer"]') as HTMLButtonElement;
                if (widgetStopBtn) widgetStopBtn.click();
              }}
              variant="destructive"
              size="sm"
            >
              <Square className="h-4 w-4 mr-1 fill-current" /> Parar
            </Button>
          ) : (
            <Button
              onClick={() => start(projectId)}
              variant="default"
              size="sm"
              disabled={hourlyRate === 0}
              title={hourlyRate === 0 ? "Defina uma taxa horária para usar o cronômetro" : "Iniciar Timer"}
            >
              <Play className="h-4 w-4 mr-1 fill-current" /> Iniciar Timer
            </Button>
          )}

          <Button
            onClick={() => setShowManualForm(!showManualForm)}
            variant="outline"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-1" /> Manual
          </Button>
        </div>
      </div>

      {/* Manual log form */}
      {showManualForm && (
        <form onSubmit={handleManualSubmit} className="p-4 rounded-xl border bg-card space-y-4 animate-in slide-in-from-top-3 duration-200 print:hidden">
          <h4 className="font-semibold text-sm">Lançamento de Tempo Manual</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Início *</Label>
              <Input
                type="datetime-local"
                value={manualStart}
                onChange={(e) => setManualStart(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Fim *</Label>
              <Input
                type="datetime-local"
                value={manualEnd}
                onChange={(e) => setManualEnd(e.target.value)}
                required
              />
            </div>
            <div className="col-span-1 sm:col-span-2 space-y-1">
              <Label>O que foi desenvolvido nesta sessão?</Label>
              <Textarea
                placeholder="Ex: Refatoração, Ajustes de CSS, Alinhamento de briefing..."
                value={manualDescription}
                onChange={(e) => setManualDescription(e.target.value)}
                rows={2}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowManualForm(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={manualLoading}
            >
              Gravar Entrada
            </Button>
          </div>
        </form>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 print:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-4 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Horas Trabalhadas</p>
            <p className="text-2xl font-bold">{totalHours.toFixed(2)}h</p>
          </div>
          <div className="p-2 bg-primary/10 text-primary rounded-lg">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider font-semibold">Total Trabalhado</p>
            <p className="text-2xl font-bold">R$ {totalValueWorked.toFixed(2)}</p>
            <p className="text-[10px] text-muted-foreground font-normal">Valor de todas as horas</p>
          </div>
          <div className="p-2 bg-indigo-500/10 text-indigo-500 rounded-lg">
            <Coins className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">A Cobrar (Em Aberto)</p>
              <p className="text-2xl font-bold">R$ {totalPending.toFixed(2)}</p>
              <p className="text-[10px] text-muted-foreground font-normal">
                {pendingHours.toFixed(2)}h em aberto ({pendingLogs.length} {pendingLogs.length === 1 ? "sessão" : "sessões"})
              </p>
            </div>
            <div className="p-2 bg-amber-500/10 text-amber-500 rounded-lg">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>

          {totalPending > 0 && (
            <div className="print:hidden pt-1 border-t">
              <PaymentDialog
                project={{ id: projectId, name: projectName || "Projeto" }}
                defaultAmount={Number(totalPending.toFixed(2))}
                defaultNotes={`Referente a ${pendingHours.toFixed(2)}h trabalhadas (${pendingLogs.length} ${pendingLogs.length === 1 ? "sessão" : "sessões"} em aberto)`}
                showMarkAsPaidOption
                onDone={async () => {
                  await fetchLogs();
                  router.refresh();
                }}
                trigger={
                  <Button size="sm" variant="outline" className="w-full h-8 text-xs font-medium">
                    <CreditCard className="h-3.5 w-3.5 mr-1.5" />
                    Registrar Pagamento Total
                  </Button>
                }
              />
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-card p-4 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Faturado (Pago)</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-500">R$ {totalPaidPayments.toFixed(2)}</p>
            <p className="text-[10px] text-muted-foreground font-normal">
              R$ {totalBilled.toFixed(2)} pago em horas
            </p>
          </div>
          <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg">
            <Check className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Time logs history table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="p-4 border-b bg-muted/30 flex justify-between items-center gap-2">
          <h3 className="font-semibold text-sm">Histórico de Sessões</h3>
          <div className="flex items-center gap-2 print:hidden">
            {projectSlug && (
              <Link
                href={`/dashboard/projects/${projectSlug}/invoice`}
                className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs" })}
              >
                <FileText className="h-3.5 w-3.5 mr-1.5" />
                Gerar Fatura (PDF)
              </Link>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={fetchLogs} title="Atualizar">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-sm text-muted-foreground">
            Carregando sessões...
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground">
            Nenhuma sessão registrada.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b bg-muted/10 text-xs font-semibold text-muted-foreground">
                  <th className="p-3">Data & Hora</th>
                  <th className="p-3">Duração</th>
                  <th className="p-3">Descrição</th>
                  <th className="p-3 text-right">Valor Gerado</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right print:hidden">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {logs.map((log) => {
                  const logDuration = log.durationSec ? formatDuration(log.durationSec) : "Rodando...";
                  const logValue = log.durationSec
                    ? ((log.durationSec / 3600) * (log.hourlyRate ?? 0))
                    : 0;

                  return (
                    <tr key={log.id} className="hover:bg-muted/10 transition-colors">
                      <td className="p-3 font-medium whitespace-nowrap">
                        {formatDateTime(log.startTime)}
                        {log.endTime && (
                          <span className="text-xs text-muted-foreground block">
                            Até {new Date(log.endTime).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-mono">
                        {log.endTime ? logDuration : (
                          <span className="text-primary font-semibold flex items-center gap-1.5 animate-pulse text-xs">
                            <span className="h-2 w-2 rounded-full bg-primary inline-block" />
                            Ativo
                          </span>
                        )}
                      </td>
                      <td className="p-3 max-w-[240px] truncate" title={log.description || ""}>
                        {log.description || <span className="text-muted-foreground italic text-xs">Sem descrição</span>}
                      </td>
                      <td className="p-3 text-right font-semibold">
                        {log.endTime ? `R$ ${logValue.toFixed(2)}` : "-"}
                        {log.endTime && log.hourlyRate !== null && (
                          <span className="text-[10px] text-muted-foreground block font-normal">
                            R$ {log.hourlyRate}/h
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {log.endTime ? (
                          <button
                            onClick={() => handleToggleStatus(log)}
                            className="focus:outline-none"
                            title={log.status === "pending" ? "Marcar como Pago" : "Marcar como Pendente"}
                          >
                            <Badge
                              variant={log.status === "pending" ? "outline" : "default"}
                              className={`cursor-pointer hover:opacity-85 ${
                                log.status === "pending"
                                  ? "border-amber-500 text-amber-600 bg-amber-50/10 dark:text-amber-500"
                                  : "bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-600/20 dark:text-emerald-500"
                              }`}
                            >
                              {log.status === "pending" ? "Pendente" : "Pago"}
                            </Badge>
                          </button>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="p-3 text-right print:hidden">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteLog(log)}
                            title="Excluir Log"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
