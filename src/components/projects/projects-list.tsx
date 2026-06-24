"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/providers/confirm-provider";
import { Trash2, Loader2 } from "lucide-react";

type Project = {
  id: string;
  name: string;
  slug: string;
  color: string;
  status: string;
  clientPersonId: string | null;
  client: { id: string; name: string } | null;
  paymentFreq: string | null;
  paymentAmt: number | null;
  _count: {
    members: number;
    credentials: number;
  };
};

type Props = {
  projects: Project[];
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

export function ProjectsList({ projects }: Props) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  const confirm = useConfirm();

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
    if (selectedIds.size === projects.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(projects.map((p) => p.id)));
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
      alert(err instanceof Error ? err.message : "Ocorreu um erro ao eliminar.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-3">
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
        <div className="grid grid-cols-[auto_2fr_1.5fr_1.5fr_1fr_auto] items-center gap-x-4 px-4 py-2.5 bg-muted/40 border-b">
          <label className="flex items-center cursor-pointer select-none">
            <input
              type="checkbox"
              checked={projects.length > 0 && selectedIds.size === projects.length}
              ref={(el) => {
                if (el) {
                  el.indeterminate = selectedIds.size > 0 && selectedIds.size < projects.length;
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
        </div>

        {/* Rows */}
        <div className="divide-y">
          {projects.map((p) => (
            <div
              key={p.id}
              onClick={() => router.push(`/dashboard/projects/${p.slug}`)}
              className={`grid grid-cols-[auto_2fr_1.5fr_1.5fr_1fr_auto] items-center gap-x-4 px-4 py-3 transition-colors cursor-pointer select-none ${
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
              <span className="text-sm text-muted-foreground truncate">
                {p.client?.name || <span className="text-muted-foreground/40">—</span>}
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
            </div>
          ))}
        </div>
      </div>

      {/* Footer count */}
      <p className="text-xs text-muted-foreground px-1">
        {projects.length} {projects.length === 1 ? "projeto" : "projetos"}
      </p>
    </div>
  );
}
