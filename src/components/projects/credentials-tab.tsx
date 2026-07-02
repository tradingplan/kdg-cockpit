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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Copy, Pencil, Trash2, Eye, EyeOff } from "lucide-react";

type Credential = { id: string; label: string; username: string | null; password: string; url: string | null; notes: string | null };

const schema = z.object({
  label: z.string().min(1, "Obrigatório"),
  username: z.string().optional(),
  password: z.string().min(1, "Obrigatório"),
  url: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      if (trimmed === "") return "";
      if (/^(https?|ftp|sftp|ssh|file):\/\//i.test(trimmed)) return trimmed;
      if (/^(ssh\s|git@)/i.test(trimmed)) return trimmed;
      if (/^www\./i.test(trimmed) || /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,5}(:[0-9]{1,5})?(\/.*)?$/i.test(trimmed)) {
        return `https://${trimmed}`;
      }
      return trimmed;
    },
    z.string().optional().or(z.literal(""))
  ),
  notes: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function CredentialDialog({
  projectId,
  clientId,
  cred,
  onDone,
}: {
  projectId?: string;
  clientId?: string;
  cred?: Credential;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: cred
      ? { label: cred.label, username: cred.username ?? undefined, password: cred.password, url: cred.url ?? undefined, notes: cred.notes ?? undefined }
      : {},
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    setError(null);
    let url = "";
    if (cred) {
      if (projectId) {
        url = `/api/projects/${projectId}/credentials/${cred.id}`;
      } else {
        url = `/api/clients/${clientId}/credentials/${cred.id}`;
      }
    } else {
      if (projectId) {
        url = `/api/projects/${projectId}/credentials`;
      } else {
        url = `/api/clients/${clientId}/credentials`;
      }
    }
    const res = await fetch(url, {
      method: cred ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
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
      } else {
        errMsg = "Erro ao guardar. Verifica o ENCRYPTION_KEY no .env.";
      }
      setError(errMsg);
      return;
    }
    setOpen(false);
    reset();
    onDone();
  }

  return (
    <>
      {cred ? (
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(true)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      ) : (
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />Adicionar
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{cred ? "Editar Credencial" : "Nova Credencial"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1">
              <Label>Label *</Label>
              <Input {...register("label")} placeholder="Ex: Admin WordPress" />
              {errors.label && <p className="text-xs text-destructive">{errors.label.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Utilizador</Label>
              <Input {...register("username")} placeholder="user@email.com" />
            </div>
            <div className="space-y-1">
              <Label>Password *</Label>
              <Input {...register("password")} placeholder="••••••••" />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>URL</Label>
              <Input {...register("url")} placeholder="https://..." />
              {errors.url && <p className="text-xs text-destructive">{errors.url.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Notas</Label>
              <Textarea {...register("notes")} rows={2} />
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

export function CredentialsTab({ projectId, credentials: initial }: { projectId: string; credentials: Credential[] }) {
  const [creds, setCreds] = useState(initial);
  const confirm = useConfirm();
  const [visible, setVisible] = useState<Record<string, boolean>>({});

  async function refresh() {
    const res = await fetch(`/api/projects/${projectId}/credentials`);
    setCreds(await res.json());
  }

  async function remove(id: string) {
    const ok = await confirm({
      title: "Eliminar Credencial?",
      description: "Tem a certeza que deseja eliminar esta credencial?",
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;
    await fetch(`/api/projects/${projectId}/credentials/${id}`, { method: "DELETE" });
    setCreds((prev) => prev.filter((c) => c.id !== id));
  }

  function copy(text: string) { navigator.clipboard.writeText(text); }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <CredentialDialog projectId={projectId} onDone={refresh} />
      </div>

      {creds.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma credencial ainda.</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {creds.map((c) => (
          <div key={c.id} className="rounded-lg border p-3 space-y-2 bg-card">
            <div className="flex items-center justify-between">
              <p className="font-medium text-sm">{c.label}</p>
              <div className="flex gap-1">
                <CredentialDialog projectId={projectId} cred={c} onDone={refresh} />
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => remove(c.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </div>
            {c.username && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono">{c.username}</span>
                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => copy(c.username!)}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            )}
            {c.password ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono">{visible[c.id] ? c.password : "••••••••"}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5"
                  onClick={() => setVisible((v) => ({ ...v, [c.id]: !v[c.id] }))}
                >
                  {visible[c.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => copy(c.password)}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <p className="text-xs text-destructive">Senha indisponível — verificar ENCRYPTION_KEY no servidor</p>
            )}
            {c.url && (
              <div className="flex items-center gap-1.5 text-xs text-primary max-w-full pt-1 border-t border-border/20">
                {/^(https?:\/\/)/i.test(c.url) ? (
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="hover:underline truncate block flex-1 font-mono text-[11px]">
                    {c.url}
                  </a>
                ) : (
                  <span className="truncate block flex-1 font-mono text-muted-foreground text-[11px]">
                    {c.url}
                  </span>
                )}
                <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-primary shrink-0" onClick={() => copy(c.url!)}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            )}
            {c.notes && <p className="text-xs text-muted-foreground">{c.notes}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
