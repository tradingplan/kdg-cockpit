"use client";

import { useEffect, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil } from "lucide-react";
import { ImageUpload } from "@/components/ui/image-upload";

type ProjectLink = {
  id: string;
  label: string;
  url: string;
  category: string;
  description?: string | null;
  tags?: string[];
  screenshot?: string | null;
};

const CATEGORIES: Record<string, string> = {
  admin: "Admin",
  repo: "Repositório",
  design: "Design",
  staging: "Staging",
  production: "Produção",
  other: "Outro",
};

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
  description: z.string().optional(),
  tagsRaw: z.string().optional(),
  screenshot: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      if (trimmed === "") return "";
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      return `https://${trimmed}`;
    },
    z.string().url("URL inválido").optional().or(z.literal(""))
  ),
});
type FormData = z.infer<typeof schema>;

export function ProjectLinkDialog({
  projectId,
  link,
  onDone,
}: {
  projectId: string;
  link?: ProjectLink;
  onDone: (savedLink: any) => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: link
      ? {
          label: link.label,
          url: link.url,
          category: link.category,
          description: link.description ?? "",
          tagsRaw: (link.tags ?? []).join(", "),
          screenshot: link.screenshot ?? "",
        }
      : { category: "other", description: "", tagsRaw: "", screenshot: "" },
  });

  const screenshotValue = watch("screenshot");

  useEffect(() => {
    if (open) {
      setError(null);
      reset(
        link
          ? {
              label: link.label,
              url: link.url,
              category: link.category,
              description: link.description ?? "",
              tagsRaw: (link.tags ?? []).join(", "),
              screenshot: link.screenshot ?? "",
            }
          : { category: "other", description: "", tagsRaw: "", screenshot: "" }
      );
    }
  }, [open, link, reset]);

  async function onSubmit(data: FormData) {
    setLoading(true);
    setError(null);
    const tags = data.tagsRaw ? data.tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : [];
    const url = link ? `/api/projects/${projectId}/links/${link.id}` : `/api/projects/${projectId}/links`;

    try {
      const res = await fetch(url, {
        method: link ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: data.label,
          url: data.url,
          category: data.category,
          description: data.description || null,
          tags,
          screenshot: data.screenshot || null,
        }),
      });
      setLoading(false);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Erro ao guardar link.");
      }
      const saved = await res.json();
      setOpen(false);
      reset();
      onDone(saved);
    } catch (err: any) {
      setLoading(false);
      setError(err.message || "Erro desconhecido.");
    }
  }

  return (
    <>
      {link ? (
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(true)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      ) : (
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />Adicionar Link
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{link ? "Editar Link" : "Novo Link"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            {error && (
              <div className="p-3 text-xs bg-destructive/10 text-destructive border border-destructive/20 rounded-lg">
                {error}
              </div>
            )}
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
              <Label>Descrição</Label>
              <Textarea {...register("description")} rows={3} placeholder="Breve descrição do link..." />
            </div>
            <div className="space-y-1">
              <Label>Tags / Categorias (separadas por vírgula)</Label>
              <Input {...register("tagsRaw")} placeholder="AI, Produtividade, Dev, Infra" />
            </div>
            <div className="space-y-1">
              <Label>Screenshot / Imagem</Label>
              <ImageUpload
                value={screenshotValue}
                onChange={(url) => setValue("screenshot", url || "")}
                disabled={loading}
              />
              {errors.screenshot && <p className="text-xs text-destructive">{errors.screenshot.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Categoria</Label>
              <Select defaultValue={link?.category || "other"} onValueChange={(v) => setValue("category", v ?? "other")}>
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
    </>
  );
}
