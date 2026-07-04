"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useConfirm } from "@/components/providers/confirm-provider";
import { Plus, Pencil, Trash2, Search, Building2, User, FileText, Settings, Phone, Mail, Globe } from "lucide-react";
import { ImageUpload } from "@/components/ui/image-upload";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";



interface Project {
  id: string;
  name: string;
  status: string;
}

interface Representative {
  person: {
    id: string;
    name: string;
  };
}

interface Client {
  id: string;
  name: string;
  slug: string;
  type: string;
  document: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  website: string | null;
  logoUrl: string | null;
  notes: string | null;
  status: string;
  projects: Project[];
  representatives: Representative[];
}

interface Person {
  id: string;
  name: string;
}

const schema = z.object({
  name: z.string().min(1, "Obrigatório"),
  type: z.enum(["company", "individual"]),
  document: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  logoUrl: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  status: z.string().default("active"),
  representativeIds: z.array(z.string()).default([]),
});

type FormData = z.infer<typeof schema>;

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function ClientDialog({
  client,
  people,
  onDone,
  trigger,
}: {
  client?: Client;
  people: Person[];
  onDone: () => void;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, setValue, reset, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: client
      ? {
          name: client.name,
          type: client.type as any,
          document: client.document,
          email: client.email,
          phone: client.phone,
          address: client.address,
          website: client.website,
          logoUrl: client.logoUrl,
          notes: client.notes,
          status: client.status,
          representativeIds: client.representatives.map((r) => r.person.id),
        }
      : { type: "company", status: "active", representativeIds: [] },
  });

  const logoUrlValue = watch("logoUrl");

  const type = watch("type");
  const representativeIds = watch("representativeIds") || [];

  console.log("ClientDialog form errors:", errors);

  useEffect(() => {
    if (open) {
      setError(null);
      reset(
        client
          ? {
              name: client.name,
              type: client.type as any,
              document: client.document,
              email: client.email,
              phone: client.phone,
              address: client.address,
              website: client.website,
              logoUrl: client.logoUrl,
              notes: client.notes,
              status: client.status,
              representativeIds: client.representatives.map((r) => r.person.id),
            }
          : { name: "", type: "company", document: "", email: "", phone: "", address: "", website: "", logoUrl: "", notes: "", status: "active", representativeIds: [] }
      );
    }
  }, [open, client, reset]);

  const onSubmit = async (data: FormData) => {
    console.log("ClientDialog onSubmit triggered with data:", data);
    setLoading(true);
    setError(null);
    try {
      const url = client ? `/api/clients/${client.id}` : "/api/clients";
      const res = await fetch(url, {
        method: client ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      setLoading(false);
      console.log("ClientDialog submit response status:", res.status);
      if (res.ok) {
        setOpen(false);
        reset();
        onDone();
      } else {
        const errData = await res.json().catch(() => ({}));
        let errMsg = "Erro ao salvar cliente.";
        if (errData?.error) {
          if (typeof errData.error === "string") {
            errMsg = errData.error;
          } else if (errData.error.fieldErrors) {
            const fields = Object.entries(errData.error.fieldErrors)
              .map(([field, msgs]) => `${field}: ${(msgs as string[]).join(", ")}`)
              .join("; ");
            errMsg = `Erro de validação (${fields})`;
          } else {
            errMsg = JSON.stringify(errData.error);
          }
        }
        setError(errMsg);
        console.error("ClientDialog API error response:", errData);
      }
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Erro desconhecido");
      console.error("ClientDialog submit catch error:", err);
    }
  };

  const handleRepToggle = (personId: string) => {
    const next = representativeIds.includes(personId)
      ? representativeIds.filter((id) => id !== personId)
      : [...representativeIds, personId];
    setValue("representativeIds", next);
  };

  const openTrigger = trigger ? (
    <div onClick={() => setOpen(true)} className="contents">
      {trigger}
    </div>
  ) : (
    <Button size="sm" onClick={() => setOpen(true)}>
      <Plus className="h-4 w-4 mr-1" /> Novo Cliente
    </Button>
  );

  return (
    <>
      {openTrigger}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{client ? "Editar Cliente" : "Novo Cliente"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1">
                <Label>Nome / Razão Social *</Label>
                <Input {...register("name")} placeholder="Ex: Azimuth Náutica" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>

              <div className="space-y-1">
                <Label>Tipo</Label>
                <Select value={type} onValueChange={(v) => setValue("type", v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="company">Empresa (PJ)</SelectItem>
                    <SelectItem value="individual">Pessoa Física (PF)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>{type === "company" ? "CNPJ" : "CPF"}</Label>
                <Input {...register("document")} placeholder={type === "company" ? "00.000.000/0000-00" : "000.000.000-00"} />
              </div>

              <div className="space-y-1">
                <Label>Email</Label>
                <Input type="email" {...register("email")} placeholder="exemplo@email.com" />
              </div>

              <div className="space-y-1">
                <Label>Telefone</Label>
                <Input {...register("phone")} placeholder="(00) 00000-0000" />
              </div>

              <div className="space-y-1">
                <Label>Endereço</Label>
                <Input {...register("address")} placeholder="Rua, número, complemento, cidade" />
              </div>

              <div className="space-y-1">
                <Label>Website</Label>
                <Input {...register("website")} placeholder="https://exemplo.com" />
              </div>

              <div className="col-span-2 space-y-1">
                <Label>Logotipo do Cliente</Label>
                <ImageUpload
                  value={logoUrlValue}
                  onChange={(url) => setValue("logoUrl", url || "")}
                  disabled={loading}
                />
              </div>

              <div className="col-span-2 space-y-1">
                <Label>Notas</Label>
                <Textarea {...register("notes")} rows={2} placeholder="Detalhes adicionais do cliente..." />
              </div>

              <div className="space-y-1">
                <Label>Status</Label>
                <Select defaultValue={client?.status ?? "active"} onValueChange={(v) => setValue("status", v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Ativo</SelectItem>
                    <SelectItem value="inactive">Inativo</SelectItem>
                    <SelectItem value="archived">Arquivado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label>Representantes / Contatos</Label>
                <div className="border border-border/50 rounded-lg p-2 max-h-32 overflow-y-auto space-y-1.5 bg-background">
                  {people.length === 0 ? (
                    <p className="text-xs text-muted-foreground p-1">Nenhuma pessoa cadastrada.</p>
                  ) : (
                    people.map((person) => (
                      <label key={person.id} className="flex items-center gap-2 text-xs font-medium cursor-pointer p-1 rounded hover:bg-muted/40">
                        <input
                          type="checkbox"
                          checked={representativeIds.includes(person.id)}
                          onChange={() => handleRepToggle(person.id)}
                          className="rounded border-border text-primary focus:ring-primary"
                        />
                        <span>{person.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {error && <p className="text-xs text-destructive flex-1">{error}</p>}
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={loading}>{loading ? "Gravando..." : "Gravar"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ClientsClient({ clients: initial, people }: { clients: Client[]; people: Person[] }) {
  const [clients, setClients] = useState(initial);
  const [search, setSearch] = useState("");
  const confirm = useConfirm();
  const router = useRouter();

  const refresh = async () => {
    const res = await fetch("/api/clients");
    if (res.ok) {
      setClients(await res.json());
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const ok = await confirm({
      title: "Eliminar Cliente?",
      description: `Tem a certeza que deseja eliminar o cliente "${name}"? Todos os seus projetos serão desvinculados ou removidos. Esta ação não pode ser desfeita.`,
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;

    const res = await fetch(`/api/clients/${id}`, { method: "DELETE" });
    if (res.ok) {
      refresh();
      router.refresh();
    }
  };

  const filtered = clients.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.document && c.document.includes(search))
  );

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" /> Clientes
          </h1>
          <p className="text-sm text-muted-foreground">
            Gerencie as empresas e pessoas físicas que contratam seus projetos
          </p>
        </div>
        <ClientDialog people={people} onDone={refresh} />
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Filtrar por nome ou documento..."
          className="pl-9 h-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground uppercase border-b border-border/40">
              <tr>
                <th className="px-4 py-3">Nome / Slug</th>
                <th className="px-4 py-3">Tipo / Doc</th>
                <th className="px-4 py-3">Contato</th>
                <th className="px-4 py-3">Projetos</th>
                <th className="px-4 py-3">Representantes</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground italic">
                    Nenhum cliente cadastrado.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/20 transition-all">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 shrink-0">
                          {c.logoUrl && <AvatarImage src={c.logoUrl} alt={c.name} className="object-cover" />}
                          <AvatarFallback className="text-xs font-medium bg-primary/10 text-primary">
                            {initials(c.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <Link href={`/dashboard/clients/${c.slug}`} className="hover:underline font-semibold text-foreground">
                            {c.name}
                          </Link>
                          <p className="text-xs text-muted-foreground font-mono mt-0.5">{c.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs">
                        {c.type === "company" ? (
                          <Badge variant="outline" className="gap-0.5"><Building2 className="h-3 w-3" /> Empresa</Badge>
                        ) : (
                          <Badge variant="outline" className="gap-0.5"><User className="h-3 w-3" /> PF</Badge>
                        )}
                      </div>
                      {c.document && <p className="text-xs font-mono text-muted-foreground mt-1">{c.document}</p>}
                    </td>
                    <td className="px-4 py-3.5 space-y-0.5">
                      {c.email && (
                        <p className="text-xs text-foreground/80 flex items-center gap-1">
                          <Mail className="h-3 w-3 shrink-0 text-muted-foreground" /> {c.email}
                        </p>
                      )}
                      {c.phone && (
                        <p className="text-xs text-foreground/80 flex items-center gap-1">
                          <Phone className="h-3 w-3 shrink-0 text-muted-foreground" /> {c.phone}
                        </p>
                      )}
                      {c.website && (
                        <p className="text-xs text-foreground/80 flex items-center gap-1">
                          <Globe className="h-3 w-3 shrink-0 text-muted-foreground" />
                          <a href={c.website.startsWith("http") ? c.website : `https://${c.website}`} target="_blank" rel="noopener noreferrer" className="hover:underline text-primary truncate max-w-[150px] block">
                            {c.website.replace(/^https?:\/\/(www\.)?/, "")}
                          </a>
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {c.projects.length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">Nenhum</span>
                        ) : (
                          c.projects.map((p) => (
                            <Badge key={p.id} variant="secondary" className="text-[10px]">
                              {p.name}
                            </Badge>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {c.representatives.length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">Nenhum</span>
                        ) : (
                          c.representatives.map((r) => (
                            <Badge key={r.person.id} variant="outline" className="text-[10px] text-muted-foreground border-border/80">
                              {r.person.name}
                            </Badge>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={c.status === "active" ? "default" : "secondary"}>
                        {c.status === "active" ? "Ativo" : c.status === "inactive" ? "Inativo" : "Arquivado"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex gap-1.5 justify-end">
                        <ClientDialog client={c} people={people} onDone={refresh} trigger={
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        } />
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(c.id, c.name)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
