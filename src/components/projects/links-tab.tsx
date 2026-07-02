"use client";

import { useState } from "react";
import { useConfirm } from "@/components/providers/confirm-provider";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Trash2, ExternalLink } from "lucide-react";

type ProjectLink = { id: string; label: string; url: string; category: string; icon: string | null };

const schema = z.object({
  label: z.string().min(1, "Obrigatório"),
  url: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      if (trimmed === "") return "";
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      return `https://${trimmed}`;
    },
    z.string().url("URL inválido")
  ),
  category: z.string(),
});
type FormData = z.infer<typeof schema>;

const CATEGORIES: Record<string, string> = {
  admin: "Admin",
  repo: "Repositório",
  design: "Design",
  staging: "Staging",
  production: "Produção",
  other: "Outro",
};

export function LinksTab({ projectId, links: initial }: { projectId: string; links: ProjectLink[] }) {
  const [links, setLinks] = useState(initial);
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { category: "other" },
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    const res = await fetch(`/api/projects/${projectId}/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const link = await res.json();
    setLinks((prev) => [...prev, link]);
    setLoading(false);
    setOpen(false);
    reset();
  }

  async function remove(id: string) {
    const ok = await confirm({
      title: "Eliminar Link?",
      description: "Tem a certeza que deseja eliminar este link do projeto?",
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;
    await fetch(`/api/projects/${projectId}/links/${id}`, { method: "DELETE" });
    setLinks((prev) => prev.filter((l) => l.id !== id));
  }

  const grouped = links.reduce<Record<string, ProjectLink[]>>((acc, l) => {
    (acc[l.category] ??= []).push(l);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />Adicionar Link
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader><DialogTitle>Novo Link</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
              <div className="space-y-1">
                <Label>Label *</Label>
                <Input {...register("label")} placeholder="Ex: Painel Admin" />
                {errors.label && <p className="text-xs text-destructive">{errors.label.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>URL *</Label>
                <Input {...register("url")} placeholder="https://..." />
                {errors.url && <p className="text-xs text-destructive">{errors.url.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Categoria</Label>
                <Select defaultValue="other" onValueChange={(v) => setValue("category", v ?? "other")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORIES).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={loading}>{loading ? "A guardar..." : "Guardar"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {links.length === 0 && <p className="text-sm text-muted-foreground">Nenhum link ainda.</p>}

      {Object.entries(grouped).map(([cat, items]) => (
        <div key={cat} className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {CATEGORIES[cat] ?? cat}
          </p>
          {items.map((l) => (
            <div key={l.id} className="flex items-center gap-3 rounded-md border px-3 py-2">
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center gap-2 text-sm hover:underline min-w-0"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="font-medium">{l.label}</span>
                <span className="text-muted-foreground truncate text-xs">{l.url}</span>
              </a>
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => remove(l.id)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
