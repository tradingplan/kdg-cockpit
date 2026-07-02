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
import { Plus, Pencil, Trash2, Copy, Check, Files, ChevronRight } from "lucide-react";

type Project = { id: string; name: string; color: string };
type ClientInfo = { id: string; name: string; slug: string };
type Prompt = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  model: string | null;
  updatedAt: Date | string;
  projects: Project[];
  clientSlug: string | null;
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

export function PromptsClient({
  prompts: initial,
  projects,
  clients,
}: {
  prompts: Prompt[];
  projects: Project[];
  clients: ClientInfo[];
}) {
  const [prompts, setPrompts] = useState(initial);
  const [filter, setFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("all");
  const [copied, setCopied] = useState<string | null>(null);
  const [selected, setSelected] = useState<Prompt | null>(initial[0] ?? null);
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
  const clientOptions = [
    { slug: "all", name: "Todos", count: prompts.length },
    { slug: "root", name: "Geral", count: prompts.filter((p) => !p.clientSlug).length },
    ...clients.map((c) => ({
      slug: c.slug,
      name: c.name,
      count: prompts.filter((p) => p.clientSlug === c.slug).length,
    })),
  ];

  const filtered = prompts.filter((p) => {
    if (clientFilter === "root") {
      if (p.clientSlug) return false;
    } else if (clientFilter !== "all") {
      if (p.clientSlug !== clientFilter) return false;
    }

    if (!filter) return true;
    return (
      p.tags.includes(filter) ||
      p.title.toLowerCase().includes(filter.toLowerCase()) ||
      p.model?.toLowerCase().includes(filter.toLowerCase()) ||
      p.projects.some((proj) => proj.name.toLowerCase().includes(filter.toLowerCase()))
    );
  });

  // Keep the selected prompt in sync with the current filters/list
  useEffect(() => {
    if (filtered.length > 0) {
      const isSelectedInFiltered = filtered.some((p) => p.id === selected?.id);
      if (!isSelectedInFiltered) {
        setSelected(filtered[0]);
      }
    } else {
      setSelected(null);
    }
  }, [filter, clientFilter, prompts]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Prompts</h1>
        <PromptDialog projects={projects} onDone={refresh} />
      </div>

      {clientOptions.some((c) => c.slug !== "all" && c.count > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Cliente:</span>
          {clientOptions.map((c) => (
            <button
              key={c.slug}
              onClick={() => setClientFilter(c.slug)}
              className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                clientFilter === c.slug ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"
              }`}
            >
              {c.name} ({c.count})
            </button>
          ))}
        </div>
      )}

      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Tag:</span>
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

      {prompts.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum prompt ainda.</p>
      ) : (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Sidebar list */}
          <div className="w-full lg:w-1/3 space-y-3">
            <div className="rounded-xl border border-border/60 bg-card divide-y divide-border/40 overflow-hidden max-h-[70vh] overflow-y-auto shadow-sm">
              {filtered.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">Nenhum prompt encontrado.</p>
              ) : (
                filtered.map((p) => {
                  const isSelected = selected?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelected(p)}
                      className={`w-full text-left p-3.5 flex items-center justify-between gap-2 transition-all hover:bg-muted/40 outline-none ${
                        isSelected ? "bg-primary/5 border-l-2 border-primary" : ""
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className={`text-sm font-medium truncate ${isSelected ? "text-primary font-semibold" : "text-foreground"}`}>
                          {p.title}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          {p.model && <span className="text-[10px] text-muted-foreground font-mono truncate">{p.model}</span>}
                          {p.projects.map((proj) => (
                            <span
                              key={proj.id}
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ background: proj.color }}
                              title={proj.name}
                            />
                          ))}
                        </div>
                      </div>
                      <ChevronRight className={`h-4 w-4 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground/60"}`} />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Viewer pane */}
          <div className="flex-1 min-w-0 w-full">
            {selected ? (
              <div className="rounded-xl border border-border/60 bg-card p-6 shadow-sm min-h-[65vh] flex flex-col">
                <div className="flex items-start justify-between gap-3 border-b border-border/50 pb-4 mb-4">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-foreground truncate">{selected.title}</h2>
                    {selected.model && <p className="text-xs text-muted-foreground font-mono mt-1">{selected.model}</p>}
                    {selected.projects.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {selected.projects.map((proj) => (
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
                    {selected.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {selected.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copy(selected.id, selected.body)} title="Copiar prompt">
                      {copied === selected.id ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => duplicate(selected.id)} title="Duplicar prompt">
                      <Files className="h-4 w-4" />
                    </Button>
                    <PromptDialog prompt={selected} projects={projects} onDone={refresh} />
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(selected.id, selected.title)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>

                <pre className="flex-1 text-sm text-foreground/90 font-mono whitespace-pre-wrap bg-muted/70 rounded-lg p-4 overflow-auto max-h-[55vh] select-all">
                  {selected.body}
                </pre>
              </div>
            ) : (
              <div className="rounded-xl border border-border/20 border-dashed p-8 text-center text-muted-foreground flex items-center justify-center min-h-[300px]">
                Selecione um prompt da lista para visualizar.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
