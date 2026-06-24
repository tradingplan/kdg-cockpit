"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";

const schema = z.object({
  name: z.string().min(1, "Obrigatório"),
  slug: z.string().min(1, "Obrigatório").regex(/^[a-z0-9-]+$/, "Apenas letras minúsculas, números e -"),
  description: z.string().optional(),
  color: z.string(),
  clientPersonId: z.string().optional().nullable(),
  status: z.string(),
  paymentFreq: z.string().optional(),
  paymentAmt: z.preprocess(
    (val) => (val === "" || val === null || val === undefined || (typeof val === "number" && isNaN(val)) ? undefined : Number(val)),
    z.number().optional()
  ),
  paymentDay: z.preprocess(
    (val) => (val === "" || val === null || val === undefined || (typeof val === "number" && isNaN(val)) ? undefined : Number(val)),
    z.number().int().min(1).max(31).optional()
  ),
  gcalId: z.string().optional().nullable(),
});

type FormData = z.infer<typeof schema>;

function toSlug(name: string) {
  return name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

type Person = { id: string; name: string; role: string | null };

type Props = {
  project?: { id: string } & Partial<FormData>;
  trigger?: React.ReactElement;
};

export function ProjectFormDialog({ project, trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [people, setPeople] = useState<Person[]>([]);
  const [calendars, setCalendars] = useState<{ id: string; summary: string }[]>([]);
  const [hasGcalError, setHasGcalError] = useState(false);
  const router = useRouter();

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: project ?? { color: "#6366f1", status: "active", name: "", slug: "", gcalId: "", clientPersonId: null },
  });

  const clientPersonId = watch("clientPersonId");

  React.useEffect(() => {
    register("gcalId");
    register("clientPersonId");
  }, [register]);

  React.useEffect(() => {
    if (!open) return;

    // Load people for client selector
    fetch("/api/people")
      .then((res) => res.json())
      .then((data: Person[]) => setPeople(data))
      .catch(() => {});

    // Load Google Calendars
    fetch("/api/gcal/calendars")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (data.error) {
          setHasGcalError(true);
        } else {
          setCalendars(data);
          setHasGcalError(false);
        }
      })
      .catch(() => {
        setHasGcalError(true);
      });
  }, [open]);

  async function onSubmit(data: FormData) {
    setLoading(true);
    const url = project ? `/api/projects/${project.id}` : "/api/projects";
    const method = project ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        gcalId: data.gcalId || null,
        clientPersonId: data.clientPersonId || null,
      }),
    });
    setLoading(false);
    if (res.ok) {
      setOpen(false);
      router.refresh();
    }
  }

  const openTrigger = trigger
    ? React.cloneElement(trigger as React.ReactElement<{ onClick?: () => void }>, { onClick: () => setOpen(true) })
    : (
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 mr-1" /> Novo Projeto
      </Button>
    );

  return (
    <>
      {openTrigger}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{project ? "Editar Projeto" : "Novo Projeto"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1">
                <Label>Nome *</Label>
                <Input
                  {...register("name")}
                  onChange={(e) => {
                    register("name").onChange(e);
                    if (!project) setValue("slug", toSlug(e.target.value));
                  }}
                  placeholder="Meu Projeto"
                />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>

              <div className="space-y-1">
                <Label>Slug *</Label>
                <Input {...register("slug")} placeholder="meu-projeto" />
                {errors.slug && <p className="text-xs text-destructive">{errors.slug.message}</p>}
              </div>

              <div className="space-y-1">
                <Label>Cor</Label>
                <div className="flex gap-2 items-center">
                  <input type="color" {...register("color")} className="h-9 w-12 cursor-pointer rounded border p-1" />
                  <Input {...register("color")} className="flex-1" />
                </div>
              </div>

              {/* Client person selector */}
              <div className="col-span-2 space-y-1">
                <Label>Stakeholder / Cliente</Label>
                <Select
                  value={clientPersonId ?? "none"}
                  onValueChange={(v) => setValue("clientPersonId", v === "none" ? null : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar pessoa...">
                      {clientPersonId && clientPersonId !== "none"
                        ? people.find((p) => p.id === clientPersonId)?.name ?? "Selecionar pessoa..."
                        : "Sem stakeholder"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      <span className="text-muted-foreground">Sem stakeholder</span>
                    </SelectItem>
                    {people.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        <span>{p.name}</span>
                        {p.role && <span className="ml-2 text-xs text-muted-foreground">· {p.role}</span>}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-2 space-y-1">
                <Label>Descrição</Label>
                <Textarea {...register("description")} rows={2} placeholder="Descrição do projeto..." />
              </div>

              <div className="space-y-1">
                <Label>Status</Label>
                <Select defaultValue={project?.status ?? "active"} onValueChange={(v) => setValue("status", v ?? "active")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Ativo</SelectItem>
                    <SelectItem value="inactive">Inativo</SelectItem>
                    <SelectItem value="archived">Arquivado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Frequência de pagamento</Label>
                <Select defaultValue={project?.paymentFreq ?? ""} onValueChange={(v) => setValue("paymentFreq", v ?? undefined)}>
                  <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mensal">Mensal</SelectItem>
                    <SelectItem value="quinzenal">Quinzenal</SelectItem>
                    <SelectItem value="semanal">Semanal</SelectItem>
                    <SelectItem value="anual">Anual</SelectItem>
                    <SelectItem value="pontual">Pontual</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Valor (R$)</Label>
                <Input type="number" step="0.01" {...register("paymentAmt")} placeholder="0.00" />
                {errors.paymentAmt && <p className="text-xs text-destructive">{errors.paymentAmt.message}</p>}
              </div>

              <div className="space-y-1">
                <Label>Dia do pagamento</Label>
                <Input type="number" min={1} max={31} {...register("paymentDay")} placeholder="1-31" />
                {errors.paymentDay && <p className="text-xs text-destructive">{errors.paymentDay.message}</p>}
              </div>

              <div className="col-span-2 space-y-1">
                <Label>Google Calendar</Label>
                {hasGcalError ? (
                  <p className="text-xs text-muted-foreground bg-muted p-2 rounded">
                    Google Calendar desconectado ou sem permissão. Conecte nas{" "}
                    <a href="/dashboard/settings" className="text-primary underline">Configurações</a>.
                  </p>
                ) : (
                  <Select
                    defaultValue={project?.gcalId ?? "none"}
                    onValueChange={(v) => setValue("gcalId", v === "none" ? null : v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um calendário..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum (desativar sincronização)</SelectItem>
                      {calendars.map((cal) => (
                        <SelectItem key={cal.id} value={cal.id}>
                          {cal.summary}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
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
