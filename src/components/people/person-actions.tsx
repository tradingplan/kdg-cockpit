"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/providers/confirm-provider";
import { Button } from "@/components/ui/button";
import { PersonFormDialog } from "./person-form-dialog";
import { Pencil, Trash2 } from "lucide-react";

type Person = { id: string; name: string; email: string | null; phone: string | null; role: string | null; notes: string | null; avatarUrl: string | null };

export function PersonActions({ person }: { person: Person }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const confirm = useConfirm();

  async function remove() {
    const ok = await confirm({
      title: "Eliminar Pessoa?",
      description: `Tem a certeza que deseja eliminar "${person.name}"?`,
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;
    setLoading(true);
    await fetch(`/api/people/${person.id}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex gap-1">
      <PersonFormDialog
        person={person}
        trigger={
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        }
      />
      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={remove} disabled={loading}>
        <Trash2 className="h-3.5 w-3.5 text-destructive" />
      </Button>
    </div>
  );
}
