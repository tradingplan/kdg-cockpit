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

type ClientLink = {
  id: string;
  label: string;
  url: string;
  category: string;
  description?: string | null;
  tags?: string[];
  screenshot?: string | null;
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
  category: z.enum(["cloud", "repository", "other"]),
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

export function ClientLinkDialog({
  clientId,
  link,
  onDone,
  triggerText,
}: {
  clientId: string;
  link?: ClientLink;
  onDone: (savedLink: any) => void;
  triggerText?: string;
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
          category: link.category as any,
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
              category: link.category as any,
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
    let url = `/api/clients/${clientId}/links`;
    if (link) {
      url = `/api/clients/${clientId}/links/${link.id}`;
    }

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
        <Button variant="ghost" size="icon" className="h-7 w-7 cursor-pointer" onClick={() => setOpen(true)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      ) : triggerText ? (
        <Button size="sm" onClick={() => setOpen(true)} className="gap-1.5 cursor-pointer">
          <Plus className="h-4 w-4" /> {triggerText}
        </Button>
      ) : (
        <Button size="sm" onClick={() => setOpen(true)} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-1" />Adicionar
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
              <Label>Título / Nome *</Label>
              <Input {...register("label")} placeholder="Ex: Instagram do Cliente, Repo Principal" />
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
              <Select
                defaultValue={link?.category || "other"}
                onValueChange={(v) => setValue("category", v as any)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cloud">Cloud Drive (Arquivos na nuvem)</SelectItem>
                  <SelectItem value="repository">Repositório (Código / Git)</SelectItem>
                  <SelectItem value="other">Outro (Redes Sociais, sites, etc.)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={loading}>{loading ? "A guardar..." : "Guardar"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
