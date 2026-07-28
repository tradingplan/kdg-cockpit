"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PersonActions } from "./person-actions";
import { useConfirm, useAlert } from "@/components/providers/confirm-provider";
import { Trash2, Loader2, Mail } from "lucide-react";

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

const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    {...props}
  >
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.717-1.458L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.625 1.451 5.437.002 9.861-4.417 9.864-9.859.003-2.636-1.02-5.11-2.884-6.974C16.326 1.958 13.85.937 11.217.936c-5.44 0-9.865 4.42-9.867 9.861 0 1.914.502 3.78 1.454 5.437l-.952 3.477 3.563-.935zm12.39-7.22c-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.15-.174.2-.298.3-.496.099-.198.05-.371-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.568-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
  </svg>
);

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
        {people.map((p) => {
          const cleanPhone = p.phone ? p.phone.replace(/\D/g, "") : "";
          const whatsappUrl = cleanPhone
            ? `https://wa.me/${cleanPhone.startsWith("55") ? cleanPhone : "55" + cleanPhone}`
            : "";
          return (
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
              <div className="flex-1 min-w-0 md:flex-initial md:w-72 md:shrink-0">
                <p className="font-medium text-sm">{p.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {p.email}
                </p>
              </div>

              {/* Coluna 1: WhatsApp + Link Ligar */}
              <div className="hidden md:flex items-center gap-2 w-48 shrink-0">
                {p.phone ? (
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-500 hover:text-emerald-600 transition-colors p-1 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded"
                      title="Enviar mensagem no WhatsApp"
                    >
                      <WhatsAppIcon className="h-4 w-4 fill-current" />
                    </a>
                    <a
                      href={`tel:${cleanPhone}`}
                      className="hover:underline text-xs text-muted-foreground hover:text-foreground transition-colors truncate"
                      title="Ligar para este número"
                    >
                      {p.phone}
                    </a>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground/30">-</span>
                )}
              </div>

              {/* Coluna 2: Email + Enviar Mensagem */}
              <div className="hidden md:flex items-center gap-2 w-40 shrink-0">
                {p.email ? (
                  <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
                    <a
                      href={`mailto:${p.email}`}
                      className="flex items-center gap-1.5 text-blue-500 hover:text-blue-600 transition-colors p-1 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded text-xs font-medium"
                      title={`Enviar e-mail para ${p.email}`}
                    >
                      <Mail className="h-4 w-4" />
                      <span>Enviar e-mail</span>
                    </a>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground/30">-</span>
                )}
              </div>

              {/* Spacer para empurrar as ações para a direita */}
              <div className="hidden md:block flex-1" />

              <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                {p.role && <Badge variant="outline" className="text-xs">{p.role}</Badge>}
                <span className="text-xs text-muted-foreground">
                  {p._count.projects} projeto{p._count.projects !== 1 ? "s" : ""}
                </span>
                <PersonActions person={p} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
