"use client";

import { useState } from "react";
import { useConfirm } from "@/components/providers/confirm-provider";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Copy, Check, Link2, FilePlus2 } from "lucide-react";

type PromptProject = { id: string; name: string; color: string };
type Prompt = { id: string; title: string; body: string; tags: string[]; model: string | null; isGlobal?: boolean; folder?: string | null; updatedAt: Date | string; projects: PromptProject[] };

const createSchema = z.object({
  title: z.string().min(1, "Obrigatório"),
  body: z.string().min(1, "Obrigatório"),
  tagsRaw: z.string().optional(),
  model: z.string().optional(),
});
type CreateFormData = z.infer<typeof createSchema>;

export function PromptsTab({
  projectId,
  prompts: initialPrompts,
  allPrompts: initialAllPrompts,
  clientId,
}: {
  projectId: string;
  prompts: Prompt[];
  allPrompts: Prompt[];
  clientId?: string | null;
}) {
  const [prompts, setPrompts] = useState(initialPrompts);
  const [allPrompts, setAllPrompts] = useState(initialAllPrompts);
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [openAdd, setOpenAdd] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [mode, setMode] = useState<"link" | "create">("link");
  const [linkPromptId, setLinkPromptId] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  // Form for creating a new prompt
  const { register: registerCreate, handleSubmit: handleCreateSubmit, reset: resetCreate, formState: { errors: createErrors } } = useForm<CreateFormData>({
    resolver: zodResolver(createSchema) as Resolver<CreateFormData>,
  });

  // Form for editing a prompt
  const { register: registerEdit, handleSubmit: handleEditSubmit, reset: resetEdit, formState: { errors: editErrors } } = useForm<CreateFormData>({
    resolver: zodResolver(createSchema) as Resolver<CreateFormData>,
  });

  // Filter prompts NOT currently linked to this project
  const availableToLink = allPrompts.filter(
    (ap) => !prompts.some((p) => p.id === `${ap.id}-${projectId}`)
  );

  async function refresh() {
    const urlAll = clientId ? `/api/prompts?clientId=${clientId}` : "/api/prompts";
    const resAll = await fetch(urlAll);
    const dataAll = (await resAll.json()) as Prompt[];
    setAllPrompts(dataAll);

    const resLinked = await fetch(`/api/projects/${projectId}/prompts`);
    const dataLinked = (await resLinked.json()) as Prompt[];
    setPrompts(dataLinked);
  }

  async function handleLink() {
    if (!linkPromptId) return;
    setLoading(true);
    const res = await fetch(`/api/projects/${projectId}/prompts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ promptId: linkPromptId }),
    });
    setLoading(false);
    if (res.ok) {
      setOpenAdd(false);
      setLinkPromptId("");
      await refresh();
    }
  }

  async function handleCreate(data: CreateFormData) {
    setLoading(true);
    const tags = data.tagsRaw ? data.tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : [];
    const res = await fetch("/api/prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: data.title,
        body: data.body,
        tags,
        model: data.model || undefined,
        projectIds: [projectId],
      }),
    });
    setLoading(false);
    if (res.ok) {
      setOpenAdd(false);
      resetCreate();
      await refresh();
    }
  }

  async function handleEdit(data: CreateFormData) {
    if (!selectedPrompt) return;
    setLoading(true);
    const tags = data.tagsRaw ? data.tagsRaw.split(",").map((t) => t.trim()).filter(Boolean) : [];
    const projectIds = selectedPrompt.projects.map((p) => p.id);
    
    const res = await fetch(`/api/prompts/${selectedPrompt.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: data.title,
        body: data.body,
        tags,
        model: data.model || undefined,
        projectIds,
      }),
    });
    setLoading(false);
    if (res.ok) {
      setOpenEdit(false);
      setSelectedPrompt(null);
      resetEdit();
      await refresh();
    }
  }

  async function handleUnlink(promptId: string, title: string) {
    const ok = await confirm({
      title: "Desvincular Prompt?",
      description: `Tem a certeza que deseja desvincular o prompt "${title}" deste projeto?`,
      confirmText: "Desvincular",
      variant: "destructive",
    });
    if (!ok) return;
    await fetch(`/api/projects/${projectId}/prompts/${promptId}`, {
      method: "DELETE",
    });
    await refresh();
  }

  function copy(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  }

  function openEditDialog(prompt: Prompt) {
    setSelectedPrompt(prompt);
    resetEdit({
      title: prompt.title,
      body: prompt.body,
      tagsRaw: prompt.tags.join(", "),
      model: prompt.model ?? "",
    });
    setOpenEdit(true);
  }

  const filtered = search
    ? prompts.filter(
        (p) =>
          p.title.toLowerCase().includes(search.toLowerCase()) ||
          p.body.toLowerCase().includes(search.toLowerCase()) ||
          p.tags.some((t) => t.toLowerCase().includes(search.toLowerCase())) ||
          p.model?.toLowerCase().includes(search.toLowerCase())
      )
    : prompts;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          placeholder="Pesquisar prompts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1"
        />
        <Button size="sm" onClick={() => { setMode("link"); setOpenAdd(true); }}>
          <Plus className="h-4 w-4 mr-1" />Adicionar Prompt
        </Button>
      </div>

      {prompts.length === 0 && (
        <p className="text-sm text-muted-foreground py-4 text-center">Nenhum prompt vinculado a este projeto.</p>
      )}

      <div className="grid gap-3">
        {filtered.map((p) => (
          <div key={p.id} className="rounded-lg border p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{p.title}</p>
                {p.model && <p className="text-xs text-muted-foreground mt-0.5">{p.model}</p>}
              </div>
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copy(p.id, p.body)} title="Copiar prompt">
                  {copied === p.id ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditDialog(p)} title="Editar prompt">
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleUnlink(p.id, p.title)} title="Desvincular do projeto">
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

      {/* Dialog for Adding Prompt (Link / Create) */}
      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Adicionar Prompt ao Projeto</DialogTitle>
            <DialogDescription>Escolha entre vincular um prompt existente da biblioteca ou criar um totalmente novo.</DialogDescription>
          </DialogHeader>
          
          <div className="flex gap-2 border-b pb-2">
            <Button
              variant={mode === "link" ? "default" : "ghost"}
              size="sm"
              onClick={() => setMode("link")}
            >
              <Link2 className="h-4 w-4 mr-1" /> Vincular Existente
            </Button>
            <Button
              variant={mode === "create" ? "default" : "ghost"}
              size="sm"
              onClick={() => setMode("create")}
            >
              <FilePlus2 className="h-4 w-4 mr-1" /> Criar Novo
            </Button>
          </div>

          {mode === "link" ? (
            <div className="space-y-4 pt-2">
              {availableToLink.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2">Todos os prompts da biblioteca já estão vinculados a este projeto.</p>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label>Prompt Existente</Label>
                    <Select value={linkPromptId} onValueChange={(v: string | null) => setLinkPromptId(v ?? "")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecionar prompt...">
                          {(() => {
                            const found = allPrompts.find((p) => p.id === linkPromptId);
                            return found ? `${found.title}${found.model ? ` (${found.model})` : ""}` : undefined;
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {availableToLink.map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.title} {p.model ? `(${p.model})` : ""}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <Button variant="outline" onClick={() => setOpenAdd(false)}>Cancelar</Button>
                    <Button onClick={handleLink} disabled={!linkPromptId || loading}>
                      {loading ? "A vincular..." : "Vincular"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleCreateSubmit(handleCreate)} className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label>Título *</Label>
                <Input {...registerCreate("title")} placeholder="Ex: Geração de copy para redes sociais" />
                {createErrors.title && <p className="text-xs text-destructive">{createErrors.title.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Prompt *</Label>
                <Textarea {...registerCreate("body")} rows={8} placeholder="Escreve o prompt aqui..." className="font-mono text-sm" />
                {createErrors.body && <p className="text-xs text-destructive">{createErrors.body.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Tags (separadas por vírgula)</Label>
                  <Input {...registerCreate("tagsRaw")} placeholder="copywriting, social" />
                </div>
                <div className="space-y-1">
                  <Label>Modelo</Label>
                  <Input {...registerCreate("model")} placeholder="gpt-4o, claude-3-5..." />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancelar</Button>
                <Button type="submit" disabled={loading}>{loading ? "A criar..." : "Criar e Vincular"}</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog for Editing Prompt */}
      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Editar Prompt</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSubmit(handleEdit)} className="space-y-3">
            <div className="space-y-1">
              <Label>Título *</Label>
              <Input {...registerEdit("title")} />
              {editErrors.title && <p className="text-xs text-destructive">{editErrors.title.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Prompt *</Label>
              <Textarea {...registerEdit("body")} rows={8} className="font-mono text-sm" />
              {editErrors.body && <p className="text-xs text-destructive">{editErrors.body.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Tags (separadas por vírgula)</Label>
                <Input {...registerEdit("tagsRaw")} />
              </div>
              <div className="space-y-1">
                <Label>Modelo</Label>
                <Input {...registerEdit("model")} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => { setOpenEdit(false); setSelectedPrompt(null); }}>Cancelar</Button>
              <Button type="submit" disabled={loading}>{loading ? "A guardar..." : "Guardar"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
