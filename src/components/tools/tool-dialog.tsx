"use client";

import React, { useState, useEffect } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Pencil } from "lucide-react";
import { ImageUpload } from "@/components/ui/image-upload";


type Tool = {
  id: string;
  name: string;
  url: string;
  description: string | null;
  tags: string[];
  screenshot: string | null;
};

const schema = z.object({
  name: z.string().min(1, "Obrigatório"),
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

type Props = {
  tool?: Tool;
  onDone: () => void;
  trigger?: React.ReactElement;
};

export function ToolDialog({ tool, onDone, trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: tool
      ? {
          name: tool.name,
          url: tool.url,
          description: tool.description ?? "",
          tagsRaw: tool.tags.join(", "),
          screenshot: tool.screenshot ?? "",
        }
      : { name: "", url: "", description: "", tagsRaw: "", screenshot: "" },
  });

  const screenshotValue = watch("screenshot");

  useEffect(() => {
    if (open) {
      setError(null);
      reset(
        tool
          ? {
              name: tool.name,
              url: tool.url,
              description: tool.description ?? "",
              tagsRaw: tool.tags.join(", "),
              screenshot: tool.screenshot ?? "",
            }
          : { name: "", url: "", description: "", tagsRaw: "", screenshot: "" }
      );
    }
  }, [open, tool, reset]);

  async function onSubmit(data: FormData) {
    setLoading(true);
    setError(null);
    const tags = data.tagsRaw ? data.tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : [];
    const url = tool ? `/api/tools/${tool.id}` : "/api/tools";
    const res = await fetch(url, {
      method: tool ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.name,
        url: data.url,
        description: data.description || null,
        tags,
        screenshot: data.screenshot || null,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      let errMsg = "Erro ao guardar.";
      if (body?.error) {
        if (typeof body.error === "string") {
          errMsg = body.error;
        } else if (body.error.fieldErrors) {
          const fields = Object.entries(body.error.fieldErrors)
            .map(([field, msgs]) => `${field}: ${(msgs as string[]).join(", ")}`)
            .join("; ");
          errMsg = `Erro de validação (${fields})`;
        } else {
          errMsg = JSON.stringify(body.error);
        }
      }
      setError(errMsg);
      return;
    }
    setOpen(false);
    reset();
    onDone();
  }

  const openTrigger = trigger ? (
    <div onClick={() => setOpen(true)} className="contents">
      {trigger}
    </div>
  ) : tool
      ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-primary"
          onClick={() => setOpen(true)}
        >
          <Pencil className="h-4 w-4" />
        </Button>
      )
      : (
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Nova Ferramenta
        </Button>
      );

  return (
    <>
      {openTrigger}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{tool ? "Editar Ferramenta" : "Nova Ferramenta"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1">
              <Label>Nome *</Label>
              <Input {...register("name")} placeholder="Ex: ChatGPT, Hostinger" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Link (URL) *</Label>
              <Input {...register("url")} placeholder="https://..." />
              {errors.url && <p className="text-xs text-destructive">{errors.url.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Descrição</Label>
              <Textarea {...register("description")} rows={3} placeholder="Breve descrição da ferramenta..." />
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
            <div className="flex justify-end gap-2 pt-1">
              {error && <p className="text-xs text-destructive flex-1">{error}</p>}
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={loading}>{loading ? "A guardar..." : "Guardar"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
