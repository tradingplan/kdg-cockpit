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
  clientName: string | null;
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
    <div className="space-y-4">
      {/* Selection Control bar */}
      <div className="flex items-center justify-between px-1">
        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors select-none">
          <input
            type="checkbox"
            checked={projects.length > 0 && selectedIds.size === projects.length}
            ref={(el) => {
              if (el) {
                el.indeterminate = selectedIds.size > 0 && selectedIds.size < projects.length;
              }
            }}
            onChange={handleToggleAll}
            className="h-3.5 w-3.5 rounded border-input bg-background accent-primary cursor-pointer"
          />
          {selectedIds.size === projects.length ? "Desmarcar todos" : "Selecionar todos"}
        </label>
        {selectedIds.size > 0 && (
          <span className="text-xs text-muted-foreground">
            {selectedIds.size} de {projects.length} selecionados
          </span>
        )}
      </div>

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between p-3 rounded-lg border border-destructive/20 bg-destructive/5 text-destructive-foreground animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="text-sm font-medium text-foreground">
            {selectedIds.size} {selectedIds.size === 1 ? "projeto selecionado" : "projetos selecionados"}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearSelection}
              className="h-8 text-foreground border-border hover:bg-muted cursor-pointer"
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
                  <Trash2 className="h-3.5 w-3.5" /> Eliminar em Massa
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Projects list grid */}
      <div className="grid gap-3">
        {projects.map((p) => (
          <div
            key={p.id}
            onClick={() => router.push(`/dashboard/projects/${p.slug}`)}
            className={`flex items-center gap-4 rounded-lg border p-4 transition-colors cursor-pointer select-none ${
              selectedIds.has(p.id) ? "border-primary/50 bg-primary/5" : "hover:bg-accent"
            }`}
          >
            <input
              type="checkbox"
              checked={selectedIds.has(p.id)}
              onChange={() => {}} // Controlled by row onClick
              onClick={(e) => {
                e.stopPropagation();
                handleSelectToggle(p.id);
              }}
              className="h-4 w-4 rounded border-input bg-background accent-primary cursor-pointer shrink-0"
            />
            <span className="w-3 h-3 rounded-full shrink-0" style={{ background: p.color }} />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{p.name}</p>
              {p.clientName && (
                <p className="text-xs text-muted-foreground truncate">{p.clientName}</p>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground" onClick={(e) => e.stopPropagation()}>
              <span>{p._count.members} membros</span>
              <span>{p._count.credentials} creds</span>
              <Badge variant={STATUS_VARIANT[p.status] ?? "outline"}>
                {STATUS_LABEL[p.status] ?? p.status}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
