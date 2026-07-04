"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PersonActions } from "./person-actions";
import { useConfirm, useAlert } from "@/components/providers/confirm-provider";
import { Trash2, Loader2 } from "lucide-react";

type Person = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string | null;
  notes: string | null;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    projects: number;
  };
};

type Props = {
  people: Person[];
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function PeopleList({ people }: Props) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  const confirm = useConfirm();
  const alert = useAlert();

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
    if (selectedIds.size === people.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(people.map((p) => p.id)));
    }
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleBulkDelete = async () => {
    const ok = await confirm({
      title: "Eliminar Pessoas?",
      description: `Tem a certeza que deseja eliminar as ${selectedIds.size} pessoas selecionadas? Esta ação não pode ser desfeita.`,
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;

    setDeleting(true);
    try {
      const res = await fetch("/api/people", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });

      if (!res.ok) {
        throw new Error("Falha ao eliminar pessoas.");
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
    <div className="space-y-4">
      {/* Selection Control bar */}
      <div className="flex items-center justify-between px-1">
        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors select-none">
          <input
            type="checkbox"
            checked={people.length > 0 && selectedIds.size === people.length}
            ref={(el) => {
              if (el) {
                el.indeterminate = selectedIds.size > 0 && selectedIds.size < people.length;
              }
            }}
            onChange={handleToggleAll}
            className="h-3.5 w-3.5 rounded border-input bg-background accent-primary cursor-pointer"
          />
          {selectedIds.size === people.length ? "Desmarcar todos" : "Selecionar todos"}
        </label>
        {selectedIds.size > 0 && (
          <span className="text-xs text-muted-foreground">
            {selectedIds.size} de {people.length} selecionados
          </span>
        )}
      </div>

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between p-3 rounded-lg border border-destructive/20 bg-destructive/5 text-destructive-foreground animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="text-sm font-medium text-foreground">
            {selectedIds.size} {selectedIds.size === 1 ? "pessoa selecionada" : "pessoas selecionadas"}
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

      {/* People list grid */}
      <div className="grid gap-2">
        {people.map((p) => (
          <div
            key={p.id}
            onClick={() => handleSelectToggle(p.id)}
            className={`flex items-center gap-4 rounded-lg border px-4 py-3 transition-colors cursor-pointer select-none ${
              selectedIds.has(p.id) ? "border-primary/50 bg-primary/5" : "hover:bg-muted/30"
            }`}
          >
            <input
              type="checkbox"
              checked={selectedIds.has(p.id)}
              onChange={() => {}} // Controlled by row onClick
              onClick={(e) => e.stopPropagation()} // Prevent double triggers
              className="h-4 w-4 rounded border-input bg-background accent-primary cursor-pointer shrink-0"
            />
            <Avatar className="h-9 w-9 shrink-0">
              {p.avatarUrl && <AvatarImage src={p.avatarUrl} alt={p.name} className="object-cover" />}
              <AvatarFallback className="text-xs font-medium">{initials(p.name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{p.name}</p>
              <p className="text-xs text-muted-foreground truncate">
                {[p.email, p.phone].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
              {p.role && <Badge variant="outline" className="text-xs">{p.role}</Badge>}
              <span className="text-xs text-muted-foreground">
                {p._count.projects} projeto{p._count.projects !== 1 ? "s" : ""}
              </span>
              <PersonActions person={p} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
