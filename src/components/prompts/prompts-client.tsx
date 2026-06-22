"use client";

import React, { useState, useEffect } from "react";
import { useConfirm } from "@/components/providers/confirm-provider";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Copy, Check, Files } from "lucide-react";

type Project = { id: string; name: string; color: string };
type Prompt = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  model: string | null;
  updatedAt: Date | string;
  projects: Project[];
};

const schema = z.object({
  title: z.string().min(1, "Obrigatório"),
  body: z.string().min(1, "Obrigatório"),
  tagsRaw: z.string().optional(),
  model: z.string().optional(),
  projectIds: z.array(z.string()).default([]),
});
type FormData = z.infer<typeof schema>;

function PromptDialog({
  prompt,
  projects,
  onDone,
}: {
  prompt?: Prompt;
  projects: Project[];
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: prompt
      ? {
          title: prompt.title,
          body: prompt.body,
          tagsRaw: prompt.tags.join(", "),
          model: prompt.model ?? "",
          projectIds: prompt.projects.map((p) => p.id),
        }
      : { projectIds: [] },
  });

  useEffect(() => {
    if (open) {
      reset(
        prompt
          ? {
              title: prompt.title,
              body: prompt.body,
              tagsRaw: prompt.tags.join(", "),
              model: prompt.model ?? "",
              projectIds: prompt.projects.map((p) => p.id),
            }
          : { title: "", body: "", tagsRaw: "", model: "", projectIds: [] }
      );
    }
  }, [open, prompt, reset]);

  async function onSubmit(data: FormData) {
    setLoading(true);
    const tags = data.tagsRaw ? data.tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : [];
    const url = prompt ? `/api/prompts/${prompt.id}` : "/api/prompts";
    const res = await fetch(url, {
      method: prompt ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: data.title,
        body: data.body,
        tags,
        model: data.model || undefined,
        projectIds: data.projectIds,
      }),
    });
    setLoading(false);
    if (res.ok) {
      setOpen(false);
      reset();
      onDone();
    }
  }

  return (
    <>
      {prompt ? (
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(true)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      ) : (
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />Novo Prompt
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{prompt ? "Editar Prompt" : "Novo Prompt"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1">
              <Label>Título *</Label>
              <Input {...register("title")} placeholder="Ex: Geração de copy para redes sociais" />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Prompt *</Label>
              <Textarea {...register("body")} rows={10} placeholder="Escreve o prompt aqui..." className="font-mono text-sm" />
              {errors.body && <p className="text-xs text-destructive">{errors.body.message}</p>}
            </div>
            
            <div className="space-y-1">
              <Label>Projetos Vinculados</Label>
              {projects.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhum projeto ativo disponível.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2 mt-1 max-h-36 overflow-y-auto border rounded p-2">
                  {projects.map((proj) => (
                    <label key={proj.id} className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        value={proj.id}
                        {...register("projectIds")}
                        className="rounded border-gray-300 text-primary focus:ring-primary h-3.5 w-3.5"
                      />
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: proj.color }} />
                      <span className="truncate">{proj.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Tags (separadas por vírgula)</Label>
                <Input {...register("tagsRaw")} placeholder="copywriting, social, meta" />
              </div>
              <div className="space-y-1">
                <Label>Modelo</Label>
                <Input {...register("model")} placeholder="claude-sonnet-4-6, gpt-4o..." />
              </div>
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

export function PromptsClient({ prompts: initial, projects }: { prompts: Prompt[]; projects: Project[] }) {
  const [prompts, setPrompts] = useState(initial);
  const [filter, setFilter] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const confirm = useConfirm();

  async function refresh() {
    const res = await fetch("/api/prompts");
    setPrompts(await res.json());
  }

  async function remove(id: string, title: string) {
    const ok = await confirm({
      title: "Eliminar Prompt?",
      description: `Tem a certeza que deseja eliminar o prompt "${title}"?`,
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;
    await fetch(`/api/prompts/${id}`, { method: "DELETE" });
    setPrompts((prev) => prev.filter((p) => p.id !== id));
  }

  async function duplicate(id: string) {
    const res = await fetch(`/api/prompts/${id}/duplicate`, { method: "POST" });
    if (res.ok) {
      refresh();
    }
  }

  function copy(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  }

  const allTags = Array.from(new Set(prompts.flatMap((p) => p.tags))).sort();
  const filtered = filter
    ? prompts.filter(
        (p) =>
          p.tags.includes(filter) ||
          p.title.toLowerCase().includes(filter.toLowerCase()) ||
          p.model?.toLowerCase().includes(filter.toLowerCase()) ||
          p.projects.some((proj) => proj.name.toLowerCase().includes(filter.toLowerCase()))
      )
    : prompts;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Prompts</h1>
        <PromptDialog projects={projects} onDone={refresh} />
      </div>

      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilter("")}
            className={`text-xs px-2 py-1 rounded-full border transition-colors ${!filter ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"}`}
          >
            Todos
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setFilter(filter === tag ? "" : tag)}
              className={`text-xs px-2 py-1 rounded-full border transition-colors ${filter === tag ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"}`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {prompts.length === 0 && <p className="text-sm text-muted-foreground">Nenhum prompt ainda.</p>}

      <div className="grid gap-3">
        {filtered.map((p) => (
          <div key={p.id} className="rounded-lg border p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{p.title}</p>
                {p.model && <p className="text-xs text-muted-foreground mt-0.5">{p.model}</p>}
                
                {p.projects && p.projects.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {p.projects.map((proj) => (
                      <span
                        key={proj.id}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-background"
                        style={{ borderColor: proj.color, color: proj.color }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: proj.color }} />
                        {proj.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copy(p.id, p.body)} title="Copiar prompt">
                  {copied === p.id ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => duplicate(p.id)} title="Duplicar prompt">
                  <Files className="h-3.5 w-3.5" />
                </Button>
                <PromptDialog prompt={p} projects={projects} onDone={refresh} />
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => remove(p.id, p.title)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </div>

            {p.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {p.tags.map((tag) => <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>)}
              </div>
            )}

            <div className="relative">
              <pre className={`text-xs text-muted-foreground font-mono whitespace-pre-wrap bg-muted rounded p-2 overflow-hidden transition-all ${expanded === p.id ? "max-h-none" : "max-h-20"}`}>
                {p.body}
              </pre>
              {p.body.length > 200 && (
                <button
                  onClick={() => setExpanded(expanded === p.id ? null : p.id)}
                  className="text-xs text-primary hover:underline mt-1"
                >
                  {expanded === p.id ? "Mostrar menos" : "Mostrar mais"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
