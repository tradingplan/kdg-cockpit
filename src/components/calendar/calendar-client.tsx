"use client";

import React, { useState } from "react";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Calendar, List, ChevronLeft, ChevronRight } from "lucide-react";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  format,
} from "date-fns";
import { ptBR } from "date-fns/locale";

type Project = { id: string; name: string; color: string };
type CalEvent = {
  id: string; title: string; description: string | null; platform: string | null;
  status: string; scheduledAt: string | Date | null; contentUrl: string | null;
  project: { id: string; name: string; color: string };
};

const schema = z.object({
  projectId: z.string().min(1, "Seleciona um projeto"),
  title: z.string().min(1, "Obrigatório"),
  description: z.string().optional(),
  platform: z.string().optional(),
  status: z.enum(["idea", "draft", "scheduled", "published"]),
  scheduledAt: z.string().optional(),
  contentUrl: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      if (trimmed === "") return "";
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      return `https://${trimmed}`;
    },
    z.string().url("URL inválida").or(z.literal("")).optional()
  ),
});
type FormData = z.infer<typeof schema>;

const STATUS_LABEL: Record<string, string> = {
  idea: "Ideia", draft: "Rascunho", scheduled: "Agendado", published: "Publicado",
};
const STATUS_VARIANT: Record<string, "outline" | "secondary" | "default"> = {
  idea: "outline", draft: "secondary", scheduled: "secondary", published: "default",
};
const PLATFORMS = ["Instagram", "LinkedIn", "YouTube", "TikTok", "Facebook", "Twitter/X", "Newsletter", "Blog", "Outro"];

function EventDialog({
  event,
  projects,
  onDone,
  prefilledDate,
  trigger,
}: {
  event?: CalEvent;
  projects: Project[];
  onDone: () => void;
  prefilledDate?: Date;
  trigger?: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: event
      ? {
          projectId: event.project.id,
          title: event.title,
          description: event.description ?? "",
          platform: event.platform ?? undefined,
          status: event.status as FormData["status"],
          scheduledAt: event.scheduledAt ? new Date(event.scheduledAt).toISOString().slice(0, 16) : "",
          contentUrl: event.contentUrl ?? "",
        }
      : {
          projectId: projects.length === 1 ? projects[0].id : "",
          status: "idea" as const,
          scheduledAt: prefilledDate ? prefilledDate.toISOString().slice(0, 16) : "",
          contentUrl: "",
        },
  });

  const projectId = watch("projectId");
  const platform = watch("platform");
  const status = watch("status");

  React.useEffect(() => {
    if (open) {
      if (event) {
        reset({
          projectId: event.project.id,
          title: event.title,
          description: event.description ?? "",
          platform: event.platform ?? undefined,
          status: event.status as FormData["status"],
          scheduledAt: event.scheduledAt ? new Date(event.scheduledAt).toISOString().slice(0, 16) : "",
          contentUrl: event.contentUrl ?? "",
        });
      } else {
        reset({
          projectId: projects.length === 1 ? projects[0].id : "",
          status: "idea" as const,
          scheduledAt: prefilledDate ? prefilledDate.toISOString().slice(0, 16) : "",
          contentUrl: "",
        });
      }
    }
  }, [open, event, prefilledDate, reset]);

  async function onSubmit(data: FormData) {
    setLoading(true);
    const url = event ? `/api/calendar/${event.id}` : "/api/calendar";
    const res = await fetch(url, {
      method: event ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        scheduledAt: data.scheduledAt || null,
        platform: data.platform || null,
        description: data.description || null,
        contentUrl: data.contentUrl || null,
      }),
    });
    setLoading(false);
    if (res.ok) {
      setOpen(false);
      reset();
      onDone();
    }
  }

  const openTrigger = trigger ? (
    <div onClick={(e) => { e.stopPropagation(); setOpen(true); }} className="contents">
      {trigger}
    </div>
  ) : event ? (
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(true)}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      ) : (
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />Nova Entrada
        </Button>
      );

  return (
    <>
      {openTrigger}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>{event ? "Editar Entrada" : "Nova Entrada"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            {!event && (
              <div className="space-y-1">
                <Label>Projeto *</Label>
                <Select value={projectId || ""} onValueChange={(v: string | null) => setValue("projectId", v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar projeto...">
                      {projects.find((p) => p.id === projectId)?.name}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.projectId && <p className="text-xs text-destructive">{errors.projectId.message}</p>}
              </div>
            )}
            <div className="space-y-1">
              <Label>Título *</Label>
              <Input {...register("title")} placeholder="Ex: Post sobre tendências do mercado" />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Descrição / Ideia</Label>
              <Textarea {...register("description")} rows={3} placeholder="Notas, ângulo da publicação..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Plataforma</Label>
                <Select value={platform || ""} onValueChange={(v) => setValue("platform", v || undefined)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar...">
                      {platform}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map((pl) => <SelectItem key={pl} value={pl}>{pl}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Estado</Label>
                <Select value={status} onValueChange={(v) => setValue("status", (v ?? "idea") as FormData["status"])}>
                  <SelectTrigger>
                    <SelectValue>
                      {status === "idea" && "Ideia"}
                      {status === "draft" && "Rascunho"}
                      {status === "scheduled" && "Agendado"}
                      {status === "published" && "Publicado"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STATUS_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Data/Hora agendada</Label>
              <Input type="datetime-local" {...register("scheduledAt")} />
            </div>
            <div className="space-y-1">
              <Label>URL de publicação</Label>
              <Input {...register("contentUrl")} placeholder="Ex: https://instagram.com/p/..." />
              {errors.contentUrl && <p className="text-xs text-destructive">{errors.contentUrl.message}</p>}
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

function groupByMonth(events: CalEvent[]) {
  const groups: Record<string, CalEvent[]> = {};
  const noDate: CalEvent[] = [];
  for (const e of events) {
    if (!e.scheduledAt) { noDate.push(e); continue; }
    const key = new Date(e.scheduledAt).toLocaleDateString("pt-PT", { month: "long", year: "numeric" });
    (groups[key] ??= []).push(e);
  }
  return { groups, noDate };
}

export function CalendarClient({
  events: initial,
  projects,
  filterProjectId,
}: {
  events: CalEvent[];
  projects: Project[];
  filterProjectId?: string;
}) {
  const [events, setEvents] = useState(initial);
  const confirm = useConfirm();
  const [filterProject, setFilterProject] = useState(filterProjectId ?? "all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [currentMonth, setCurrentMonth] = useState(new Date());

  async function refresh() {
    const res = await fetch("/api/calendar");
    setEvents(await res.json());
  }

  async function remove(id: string) {
    const ok = await confirm({
      title: "Eliminar Evento?",
      description: "Tem a certeza que deseja eliminar esta entrada do calendário?",
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;
    await fetch(`/api/calendar/${id}`, { method: "DELETE" });
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  const filtered = filterProject === "all" ? events : events.filter((e) => e.project.id === filterProject);

  // Month grid calculations
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); // Sunday
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: startDate, end: endDate });

  const { groups, noDate } = groupByMonth(filtered);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">Calendário de Conteúdo</h1>
        
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex border rounded-lg overflow-hidden p-0.5 bg-muted shrink-0">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 px-3"
              onClick={() => setViewMode("grid")}
            >
              <Calendar className="h-4 w-4 mr-1.5" /> Grade
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 px-3"
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4 mr-1.5" /> Lista
            </Button>
          </div>

          <EventDialog projects={projects} onDone={refresh} />
        </div>
      </div>

      {/* Project selector (hide if page is already filtered by project props) */}
      {!filterProjectId && projects.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterProject("all")}
            className={`text-xs px-2 py-1 rounded-full border transition-colors ${filterProject === "all" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"}`}
          >
            Todos
          </button>
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => setFilterProject(filterProject === p.id ? "all" : p.id)}
              className={`text-xs px-2 py-1 rounded-full border transition-colors ${filterProject === p.id ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"}`}
            >
              <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: p.color }} />
              {p.name}
            </button>
          ))}
        </div>
      )}

      {events.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma entrada ainda.</p>}

      {viewMode === "grid" ? (
        <div className="space-y-4">
          {/* Grid view controls */}
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold uppercase tracking-wide capitalize">
              {format(currentMonth, "MMMM yyyy", { locale: ptBR })}
            </h2>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setCurrentMonth(new Date())}>
                Hoje
              </Button>
              <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Monthly Calendar Grid */}
          <div className="border rounded-lg overflow-hidden bg-card">
            {/* Week days labels */}
            <div className="grid grid-cols-7 border-b text-center text-xs font-semibold text-muted-foreground bg-muted/40 py-2">
              {["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            
            {/* Days cells */}
            <div className="grid grid-cols-7 auto-rows-[120px] divide-x divide-y border-t-0">
              {days.map((day) => {
                const dayEvents = filtered.filter((e) => e.scheduledAt && isSameDay(new Date(e.scheduledAt), day));
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const isToday = isSameDay(day, new Date());
                
                return (
                  <EventDialog
                    key={day.toString()}
                    projects={projects}
                    onDone={refresh}
                    prefilledDate={day}
                    trigger={
                      <div
                        className={`p-2 transition-colors cursor-pointer select-none overflow-hidden relative flex flex-col justify-between hover:bg-muted/30 ${!isCurrentMonth ? "bg-muted/10 text-muted-foreground/40" : ""} ${isToday ? "bg-primary/5 ring-1 ring-primary/20" : ""}`}
                      >
                        <span className={`text-xs font-bold ${isToday ? "text-primary bg-primary/10 w-5 h-5 flex items-center justify-center rounded-full" : ""}`}>
                          {day.getDate()}
                        </span>
                        
                        <div className="space-y-1 mt-1 flex-1 overflow-y-auto max-h-[85px] no-scrollbar">
                          {dayEvents.map((e) => (
                            <EventDialog
                              key={e.id}
                              event={e}
                              projects={projects}
                              onDone={refresh}
                              trigger={
                                <div
                                  className="w-full text-left truncate text-[10px] px-1.5 py-0.5 rounded text-white font-semibold cursor-pointer shadow-sm hover:brightness-95 transition-all block"
                                  style={{ backgroundColor: e.project.color }}
                                  title={`${e.title} (${e.platform ?? STATUS_LABEL[e.status]})`}
                                >
                                  {e.title}
                                </div>
                              }
                            />
                          ))}
                        </div>
                      </div>
                    }
                  />
                );
              })}
            </div>
          </div>
          
          {/* No Date Events section inside Grid mode */}
          {noDate.length > 0 && (
            <Section title="Sem data / Ideias" events={noDate} projects={projects} onRefresh={refresh} onRemove={remove} />
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {noDate.length > 0 && (
            <Section title="Sem data" events={noDate} projects={projects} onRefresh={refresh} onRemove={remove} />
          )}

          {Object.entries(groups).map(([month, evs]) => (
            <Section key={month} title={month} events={evs} projects={projects} onRefresh={refresh} onRemove={remove} />
          ))}
        </div>
      )}
    </div>
  );
}

function Section({
  title, events, projects, onRefresh, onRemove,
}: { title: string; events: CalEvent[]; projects: Project[]; onRefresh: () => void; onRemove: (id: string) => void }) {
  return (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide capitalize">{title}</h2>
      <div className="grid gap-2">
        {events.map((e) => (
          <div key={e.id} className="flex items-start gap-3 rounded-lg border px-4 py-3 bg-card">
            <span className="mt-1.5 w-2.5 h-2.5 rounded-full shrink-0" style={{ background: e.project.color }} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-medium">{e.title}</p>
                <Badge variant={STATUS_VARIANT[e.status] ?? "outline"} className="text-xs">
                  {STATUS_LABEL[e.status] ?? e.status}
                </Badge>
                {e.platform && <span className="text-xs text-muted-foreground">{e.platform}</span>}
              </div>
              {e.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{e.description}</p>}
              {e.contentUrl && (
                <a
                  href={e.contentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-primary underline truncate block mt-0.5 hover:text-primary/80"
                >
                  Link da publicação
                </a>
              )}
              <p className="text-xs text-muted-foreground mt-0.5">
                {e.project.name}
                {e.scheduledAt && ` · ${new Date(e.scheduledAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`}
              </p>
            </div>
            <div className="flex gap-1 shrink-0">
              <EventDialog event={e} projects={projects} onDone={onRefresh} />
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onRemove(e.id)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
