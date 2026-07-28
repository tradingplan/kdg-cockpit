"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useConfirm, useAlert } from "@/components/providers/confirm-provider";
import { Trash2, Loader2, Play, Square } from "lucide-react";
import { useTimer } from "@/components/providers/timer-provider";

type Project = {
  id: string;
  name: string;
  slug: string;
  color: string;
  status: string;
  client: { id: string; name: string; slug: string } | null;
  paymentFreq: string | null;
  paymentAmt: number | null;
  hourlyRate: number | null;
  createdAt?: string | Date;
  _count: {
    members: number;
    credentials: number;
  };
};

type ClientInfo = { id: string; name: string; slug: string };

type Props = {
  projects: Project[];
  clients: ClientInfo[];
};

const STATUS_LABEL: Record<string, string> = {
  active: "Ativo",
  inactive: "Inativo",
  archived: "Arquivado",
};

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  active: "default",
  inactive: "secondary",
  archived: "outline",
};

const FREQ_LABEL: Record<string, string> = {
  mensal: "Mensal",
  quinzenal: "Quinzenal",
  semanal: "Semanal",
  anual: "Anual",
  pontual: "Pontual",
};

export function ProjectsList({ projects, clients }: Props) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [clientFilter, setClientFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"az" | "za" | "recent">("recent");
  const router = useRouter();
  const confirm = useConfirm();
  const alert = useAlert();
  const { activeLog, start, stop } = useTimer();

  const clientOptions = [
    { slug: "all", name: "Todos", count: projects.length },
    ...clients.map((c) => ({
      slug: c.slug,
      name: c.name,
      count: projects.filter((p) => p.client?.slug === c.slug).length,
    })),
  ];

  const filtered = clientFilter === "all" ? projects : projects.filter((p) => p.client?.slug === clientFilter);

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "az") return a.name.localeCompare(b.name);
    if (sortBy === "za") return b.name.localeCompare(a.name);
    if (sortBy === "recent") {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    }
    return 0;
  });

  const handleSelectToggle = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleToggleAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((p) => p.id)));
    }
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleBulkDelete = async () => {
    const ok = await confirm({
      title: "Eliminar Projetos?",
      description: `Tem a certeza que deseja eliminar os ${selectedIds.size} projetos selecionados? Esta ação não pode ser desfeita e irá eliminar todos os membros, links, pagamentos e credenciais associados.`,
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;

    setDeleting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });

      if (!res.ok) {
        throw new Error("Falha ao eliminar projetos.");
      }

      setSelectedIds(new Set());
      router.refresh();
    } catch (err) {
      alert({
        title: "Erro de Eliminação",
        description: err instanceof Error ? err.message : "Ocorreu um erro ao eliminar."
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Client filter & Sort select */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {clients.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Cliente:</span>
            {clientOptions.map((c) => (
              <button
                key={c.slug}
                onClick={() => setClientFilter(c.slug)}
                className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                  clientFilter === c.slug ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"
                }`}
              >
                {c.name} ({c.count})
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium text-muted-foreground">Ordenar:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="h-8 rounded-lg border border-input bg-background px-3 py-1 text-xs shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
          >
            <option value="recent">Mais Recentes</option>
            <option value="az">Nome (A-Z)</option>
            <option value="za">Nome (Z-A)</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between p-3 rounded-lg border border-destructive/20 bg-destructive/5 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="text-sm font-medium text-foreground">
            {selectedIds.size} {selectedIds.size === 1 ? "projeto selecionado" : "projetos selecionados"}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearSelection}
              className="h-8 cursor-pointer"
            >
              Desmarcar
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
              disabled={deleting}
              className="h-8 flex items-center gap-1.5 cursor-pointer"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> A eliminar...
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" /> Eliminar
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-lg border overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-[auto_2fr_1.5fr_1.5fr_1fr_auto_60px] items-center gap-x-4 px-4 py-2.5 bg-muted/40 border-b">
          <label className="flex items-center cursor-pointer select-none">
            <input
              type="checkbox"
              checked={sorted.length > 0 && selectedIds.size === sorted.length}
              ref={(el) => {
                if (el) {
                  el.indeterminate = selectedIds.size > 0 && selectedIds.size < sorted.length;
                }
              }}
              onChange={handleToggleAll}
              className="h-3.5 w-3.5 rounded border-input accent-primary cursor-pointer"
            />
          </label>
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Nome</span>
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Stakeholder</span>
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Freq. Pagamento</span>
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor</span>
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</span>
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide text-center">Timer</span>
        </div>

        {/* Rows */}
        <div className="divide-y">
          {sorted.map((p) => (
            <div
              key={p.id}
              onClick={() => router.push(`/dashboard/projects/${p.slug}`)}
              className={`grid grid-cols-[auto_2fr_1.5fr_1.5fr_1fr_auto_60px] items-center gap-x-4 px-4 py-3 transition-colors cursor-pointer select-none ${
                selectedIds.has(p.id) ? "bg-primary/5" : "hover:bg-muted/30"
              }`}
            >
              {/* Checkbox */}
              <input
                type="checkbox"
                checked={selectedIds.has(p.id)}
                onChange={() => {}}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectToggle(p.id);
                }}
                className="h-4 w-4 rounded border-input accent-primary cursor-pointer shrink-0"
              />

              {/* Nome */}
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: p.color }} />
                <span className="font-medium text-sm truncate">{p.name}</span>
              </div>

              {/* Stakeholder */}
              <span className="text-sm text-muted-foreground truncate" onClick={(e) => e.stopPropagation()}>
                {p.client ? (
                  <Link href={`/dashboard/clients/${p.client.slug}`} className="hover:underline font-semibold text-foreground/80 hover:text-foreground">
                    {p.client.name}
                  </Link>
                ) : (
                  <span className="text-muted-foreground/40">—</span>
                )}
              </span>

              {/* Frequência */}
              <span className="text-sm text-muted-foreground">
                {p.paymentFreq ? FREQ_LABEL[p.paymentFreq] ?? p.paymentFreq : <span className="text-muted-foreground/40">—</span>}
              </span>

              {/* Valor */}
              <span className="text-sm font-medium tabular-nums">
                {p.paymentAmt != null
                  ? `R$ ${p.paymentAmt.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : <span className="text-muted-foreground/40">—</span>}
              </span>

              {/* Status */}
              <div onClick={(e) => e.stopPropagation()}>
                <Badge variant={STATUS_VARIANT[p.status] ?? "outline"} className="whitespace-nowrap">
                  {STATUS_LABEL[p.status] ?? p.status}
                </Badge>
              </div>

              {/* Quick Play */}
              <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
                {p.hourlyRate && p.hourlyRate > 0 ? (
                  p.id === activeLog?.projectId ? (
                    <Button
                      size="icon"
                      variant="destructive"
                      className="h-7 w-7 rounded-lg"
                      onClick={async () => {
                        const desc = window.prompt("O que você desenvolveu nesta sessão?") || "";
                        await stop(desc);
                      }}
                      title="Parar Timer"
                    >
                      <Square className="h-3 w-3 fill-current" />
                    </Button>
                  ) : (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                      onClick={async () => {
                        await start(p.id);
                      }}
                      title="Iniciar Timer"
                    >
                      <Play className="h-3 w-3 fill-current" />
                    </Button>
                  )
                ) : (
                  <span className="text-muted-foreground/30 text-xs" title="Sem taxa horária configurada">—</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer count */}
      <p className="text-xs text-muted-foreground px-1">
        {filtered.length} {filtered.length === 1 ? "projeto" : "projetos"}
      </p>
    </div>
  );
}
