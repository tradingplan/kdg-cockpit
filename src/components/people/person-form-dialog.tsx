"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import { ImageUpload } from "@/components/ui/image-upload";


const schema = z.object({
  name: z.string().min(1, "Obrigatório"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  role: z.string().optional(),
  notes: z.string().optional(),
  avatarUrl: z.string().optional().nullable(),
});
type FormData = z.infer<typeof schema>;

type Person = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string | null;
  notes: string | null;
  avatarUrl?: string | null;
};
type Props = { person?: Person; trigger?: React.ReactElement };

export function PersonFormDialog({ person, trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: person
      ? { name: person.name, email: person.email ?? "", phone: person.phone ?? "", role: person.role ?? "", notes: person.notes ?? "", avatarUrl: person.avatarUrl ?? "" }
      : { name: "", email: "", phone: "", role: "", notes: "", avatarUrl: "" },
  });

  const avatarUrlValue = watch("avatarUrl");

  useEffect(() => {
    if (open) {
      reset(
        person
          ? {
              name: person.name,
              email: person.email ?? "",
              phone: person.phone ?? "",
              role: person.role ?? "",
              notes: person.notes ?? "",
              avatarUrl: person.avatarUrl ?? "",
            }
          : { name: "", email: "", phone: "", role: "", notes: "", avatarUrl: "" }
      );
    }
  }, [open, person, reset]);

  async function onSubmit(data: FormData) {
    setLoading(true);
    const url = person ? `/api/people/${person.id}` : "/api/people";
    const method = person ? "PUT" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    setLoading(false);
    if (res.ok) {
      setOpen(false);
      reset();
      router.refresh();
    }
  }

  const openTrigger = trigger ? (
    <div onClick={() => setOpen(true)} className="contents">
      {trigger}
    </div>
  ) : (
    <Button size="sm" onClick={() => setOpen(true)}>
      <Plus className="h-4 w-4 mr-1" /> Nova Pessoa
    </Button>
  );

  return (
    <>
      {openTrigger}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{person ? "Editar Pessoa" : "Nova Pessoa"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1">
              <Label>Nome *</Label>
              <Input {...register("name")} placeholder="João Silva" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input {...register("email")} type="email" placeholder="joao@email.com" />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Telefone</Label>
              <Input {...register("phone")} placeholder="+351 912 345 678" />
            </div>
            <div className="space-y-1">
              <Label>Papel</Label>
              <Input {...register("role")} placeholder="Cliente, Developer, Designer..." />
            </div>
             <div className="space-y-1">
              <Label>Foto / Avatar</Label>
              <ImageUpload
                value={avatarUrlValue}
                onChange={(url) => setValue("avatarUrl", url || "")}
                disabled={loading}
              />
            </div>
            <div className="space-y-1">
              <Label>Notas</Label>
              <Textarea {...register("notes")} rows={2} placeholder="Notas adicionais..." />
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
