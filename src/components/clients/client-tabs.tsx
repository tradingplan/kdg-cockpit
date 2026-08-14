"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarClient } from "../calendar/calendar-client";
import { OpenLinkButton } from "@/components/obsidian/open-link-button";
import { useConfirm, useAlert } from "@/components/providers/confirm-provider";
import { CredentialDialog } from "../projects/credentials-tab";
import { ClientLinkDialog } from "./client-link-dialog";
import { ProjectLinkDialog } from "../projects/project-link-dialog";
import { cn } from "@/lib/utils";
import {
  CreditCard,
  LayoutGrid,
  List,
  Link2,
  Users,
  Info,
  BookMarked,
  CalendarDays,
  Key,
  FolderKanban,
  Building2,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  Eye,
  EyeOff,
  ChevronRight,
  Calendar,
  BookOpen,
  Trash2,
  FolderOpen,
  Cloud,
  FolderGit,
  Folder

} from "lucide-react";

type Person = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string | null;
  notes: string | null;
};

type Representative = {
  person: Person;
  role: string;
};

type Credential = {
  id: string;
  label: string;
  username: string | null;
  password: string;
  url: string | null;
  notes: string | null;
};

type ProjectLink = {
  id: string;
  label: string;
  url: string;
  category: string;
  icon: string | null;
  description?: string | null;
  tags?: string[];
  screenshot?: string | null;
  position: number;
};

type CalEvent = {
  id: string;
  title: string;
  description: string | null;
  platform: string | null;
  status: string;
  scheduledAt: string | Date | null;
  contentUrl: string | null;
  project: { id: string; name: string; color: string };
};

type Payment = {
  id: string;
  amount: number;
  currency: string;
  dueDate: string | Date;
  paidAt: string | Date | null;
  status: string;
  notes: string | null;
};

type Project = {
  id: string;
  name: string;
  slug: string;
  color: string;
  status: string;
  paymentFreq: string | null;
  paymentAmt: number | null;
  paymentDay: number | null;
  credentials: Credential[];
  links: ProjectLink[];
  events: any[];
  payments: Payment[];
};

type Prompt = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  model: string | null;
  updatedAt: Date | string;
  projects?: { id: string; name: string; color: string }[];
};


interface Props {
  client: {
    id: string;
    name: string;
    slug: string;
    type: string;
    document: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    website: string | null;
    notes: string | null;
    status: string;
    representatives: Representative[];
    projects: Project[];
    credentials: Credential[];
    links: { id: string; label: string; url: string; category: string; description: string | null; tags: string[]; screenshot: string | null; position: number; createdAt: string | Date }[];
  };
  prompts: Prompt[];
  driveLink: string | null;
  people: { id: string; name: string }[];
}

const LINK_GRADIENTS = [
  "from-indigo-500 via-purple-500 to-pink-500",
  "from-blue-600 via-cyan-500 to-teal-400",
  "from-emerald-400 to-teal-600",
  "from-orange-400 to-rose-500",
  "from-fuchsia-600 to-pink-500",
  "from-violet-600 to-indigo-700",
  "from-rose-400 via-fuchsia-500 to-indigo-500",
];

function linkGradient(label: string) {
  const idx = label.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return LINK_GRADIENTS[idx % LINK_GRADIENTS.length];
}

function fmtDate(d: Date | string) {
  return new Date(d).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getLinkIcon(url: string, label: string) {
  const target = (url + " " + label).toLowerCase();
  if (target.includes("github") || target.includes("gitlab") || target.includes("bitbucket")) {
    return FolderGit;
  }
  if (target.includes("onedrive") || target.includes("sharepoint") || target.includes("microsoft") || target.includes("cloud")) {
    return Cloud;
  }
  if (target.includes("drive.google") || target.includes("google")) {
    return FolderOpen;
  }
  if (target.includes("dropbox") || target.includes("box.com")) {
    return Folder;
  }
  return Link2;
}

const PROJECT_CATEGORIES: Record<string, string> = {
  admin: "Admin",
  repo: "Repositório",
  design: "Design",
  staging: "Staging",
  production: "Produção",
  other: "Outro",
};

function sortItems<T extends { label: string; createdAt?: string | Date; position?: number }>(
  items: T[],
  sortBy: "custom" | "az" | "za" | "recent"
): T[] {
  const list = [...items];
  if (sortBy === "az") {
    return list.sort((a, b) => a.label.localeCompare(b.label));
  }
  if (sortBy === "za") {
    return list.sort((a, b) => b.label.localeCompare(a.label));
  }
  if (sortBy === "recent") {
    return list.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
  }
  // "custom"
  return list.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}

export function ClientTabs({ client, prompts, driveLink, people }: Props) {
  const [visibleCreds, setVisibleCreds] = useState<Record<string, boolean>>({});
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const confirm = useConfirm();

  const alert = useAlert();
  const router = useRouter();

  const [clientLinks, setClientLinks] = useState<any[]>(client.links || []);
  const [linksViewMode, setLinksViewMode] = useState<"grid" | "list">("grid");
  const [clientLinksSort, setClientLinksSort] = useState<"custom" | "az" | "za" | "recent">("custom");

  const [projectLinks, setProjectLinks] = useState<any[]>(() =>
    client.projects.flatMap((p) =>
      p.links.map((l) => ({
        ...l,
        projectName: p.name,
        projectColor: p.color,
        projectId: p.id,
      }))
    )
  );
  const [projectLinksViewMode, setProjectLinksViewMode] = useState<"grid" | "list">("grid");
  const [projectLinksSort, setProjectLinksSort] = useState<"custom" | "az" | "za" | "recent">("custom");

  const [draggedLinkId, setDraggedLinkId] = useState<string | null>(null);
  const [draggedProjectLinkId, setDraggedProjectLinkId] = useState<string | null>(null);

  // Client Links drag handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedLinkId(id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedLinkId || draggedLinkId === targetId) return;

    const draggedIdx = clientLinks.findIndex((l) => l.id === draggedLinkId);
    const targetIdx = clientLinks.findIndex((l) => l.id === targetId);

    if (draggedIdx !== -1 && targetIdx !== -1) {
      const updated = [...clientLinks];
      const [removed] = updated.splice(draggedIdx, 1);
      updated.splice(targetIdx, 0, removed);
      setClientLinks(updated);
    }
  };

  const handleDragEnd = async () => {
    setDraggedLinkId(null);
    const linkIds = clientLinks.map((l) => l.id);
    try {
      const res = await fetch(`/api/clients/${client.id}/links/reorder`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkIds }),
      });
      if (!res.ok) throw new Error("Erro ao salvar ordenação dos links");
    } catch (err: any) {
      console.error(err);
      alert({
        title: "Erro ao Reordenar",
        description: err.message,
      });
    }
  };

  // Project Links drag handlers
  const handleProjectDragStart = (e: React.DragEvent, id: string) => {
    setDraggedProjectLinkId(id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleProjectDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedProjectLinkId || draggedProjectLinkId === targetId) return;

    const draggedIdx = projectLinks.findIndex((l) => l.id === draggedProjectLinkId);
    const targetIdx = projectLinks.findIndex((l) => l.id === targetId);

    if (draggedIdx !== -1 && targetIdx !== -1) {
      const updated = [...projectLinks];
      const [removed] = updated.splice(draggedIdx, 1);
      updated.splice(targetIdx, 0, removed);
      setProjectLinks(updated);
    }
  };

  const handleProjectDragEnd = async () => {
    setDraggedProjectLinkId(null);
    const projectsAffected = Array.from(new Set(projectLinks.map((l) => l.projectId)));
    
    try {
      await Promise.all(
        projectsAffected.map((projId) => {
          const projectSpecificLinks = projectLinks.filter((l) => l.projectId === projId);
          const linkIds = projectSpecificLinks.map((l) => l.id);
          return fetch(`/api/projects/${projId}/links/reorder`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ linkIds }),
          });
        })
      );
    } catch (err: any) {
      console.error(err);
      alert({
        title: "Erro ao Reordenar",
        description: err.message,
      });
    }
  };

  const sortedClientLinks = sortItems(clientLinks, clientLinksSort);
  const sortedProjectLinks = sortItems(projectLinks, projectLinksSort);

  useEffect(() => {
    setProjectLinks(
      client.projects.flatMap((p) =>
        p.links.map((l) => ({
          ...l,
          projectName: p.name,
          projectColor: p.color,
          projectId: p.id,
        }))
      )
    );
  }, [client.projects]);

  const handleLinkSave = (saved: any) => {
    setClientLinks((prev) => {
      const exists = prev.some((l) => l.id === saved.id);
      if (exists) {
        return prev.map((l) => (l.id === saved.id ? saved : l));
      }
      return [...prev, saved];
    });
  };

  const handleDeleteLink = async (linkId: string) => {
    const ok = await confirm({
      title: "Excluir Link",
      description: "Tem certeza de que deseja excluir este link? Esta ação não pode ser desfeita.",
      confirmText: "Excluir",
      cancelText: "Cancelar",
      variant: "destructive"
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/clients/${client.id}/links/${linkId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Erro ao excluir link");
      }
      setClientLinks(clientLinks.filter((l) => l.id !== linkId));
    } catch (err: any) {
      alert({
        title: "Erro de Exclusão",
        description: err.message
      });
    }
  };

  const handleProjectLinkSave = (saved: any) => {
    setProjectLinks((prev) => {
      const proj = client.projects.find((p) => p.id === saved.projectId);
      const enhancedSaved = {
        ...saved,
        projectName: proj ? proj.name : "",
        projectColor: proj ? proj.color : "",
        projectId: saved.projectId,
      };
      const exists = prev.some((l) => l.id === saved.id);
      if (exists) {
        return prev.map((l) => (l.id === saved.id ? enhancedSaved : l));
      }
      return [...prev, enhancedSaved];
    });
  };

  const handleDeleteProjectLink = async (projectId: string, linkId: string) => {
    const ok = await confirm({
      title: "Excluir Link do Projeto",
      description: "Tem certeza de que deseja excluir este link do projeto? Esta ação não pode ser desfeita.",
      confirmText: "Excluir",
      cancelText: "Cancelar",
      variant: "destructive"
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/links/${linkId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Erro ao excluir link do projeto");
      }
      setProjectLinks((prev) => prev.filter((l) => l.id !== linkId));
    } catch (err: any) {
      alert({
        title: "Erro de Exclusão",
        description: err.message
      });
    }
  };

  const handleDeleteCredential = async (id: string, label: string) => {
    const ok = await confirm({
      title: "Eliminar Credencial?",
      description: `Tem a certeza que deseja eliminar a credencial "${label}"? Esta ação não pode ser desfeita.`,
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;

    const res = await fetch(`/api/clients/${client.id}/credentials/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.refresh();
    }
  };

  const refreshData = () => {
    router.refresh();
  };

  // Set first prompt as default if exists
  useEffect(() => {
    if (prompts.length > 0 && !selectedPrompt) {
      setSelectedPrompt(prompts[0]);
    }
  }, [prompts, selectedPrompt]);

  // Aggregate Credentials across all projects
  const aggregatedCredentials = client.projects.flatMap((p) =>
    p.credentials.map((c) => ({
      ...c,
      projectName: p.name,
      projectColor: p.color,
      projectId: p.id,
    }))
  );


  // Aggregate Calendar events across all projects
  const aggregatedEvents: CalEvent[] = client.projects.flatMap((p) =>
    p.events.map((e) => ({
      ...e,
      project: { id: p.id, name: p.name, color: p.color },
    }))
  );

  // Aggregate Payments
  const aggregatedPayments = client.projects.flatMap((p) =>
    p.payments.map((pay) => ({
      ...pay,
      projectName: p.name,
      projectColor: p.color,
    }))
  );

  const toggleCredVisibility = (id: string) => {
    setVisibleCreds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handleCopyPrompt = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPromptId(id);
    setTimeout(() => setCopiedPromptId(null), 2000);
  };

  const handleCopyLink = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLinkId(id);
    setTimeout(() => setCopiedLinkId(null), 2000);
  };


  return (
    <Tabs defaultValue="info" className="space-y-6">
      <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/50 p-1 rounded-xl">
        <TabsTrigger value="info" className="gap-1.5"><Info className="h-4 w-4" />Info</TabsTrigger>
        <TabsTrigger value="projects" className="gap-1.5"><FolderKanban className="h-4 w-4" />Projetos</TabsTrigger>
        <TabsTrigger value="credentials" className="gap-1.5"><Key className="h-4 w-4" />Credenciais</TabsTrigger>
        <TabsTrigger value="links" className="gap-1.5"><Link2 className="h-4 w-4" />Links</TabsTrigger>
        <TabsTrigger value="prompts" className="gap-1.5"><BookMarked className="h-4 w-4" />Prompts</TabsTrigger>
        <TabsTrigger value="documents" className="gap-1.5"><BookOpen className="h-4 w-4" />Documentos</TabsTrigger>
        <TabsTrigger value="calendar" className="gap-1.5"><CalendarDays className="h-4 w-4" />Calendário</TabsTrigger>
        <TabsTrigger value="payments" className="gap-1.5"><CreditCard className="h-4 w-4" />Pagamentos</TabsTrigger>
      </TabsList>

      {/* Info Tab */}
      <TabsContent value="info" className="space-y-6 outline-none">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-2 border border-border/50">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-semibold text-lg flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" /> Detalhes do Cliente</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs uppercase font-medium">Nome / Razão Social</p>
                  <p className="font-semibold mt-0.5 text-foreground">{client.name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs uppercase font-medium">Tipo</p>
                  <p className="font-medium mt-0.5 capitalize">{client.type === "company" ? "Empresa (PJ)" : "Pessoa Física (PF)"}</p>
                </div>
                {client.document && (
                  <div>
                    <p className="text-muted-foreground text-xs uppercase font-medium">{client.type === "company" ? "CNPJ" : "CPF"}</p>
                    <p className="font-mono mt-0.5 text-foreground/80">{client.document}</p>
                  </div>
                )}
                {client.status && (
                  <div>
                    <p className="text-muted-foreground text-xs uppercase font-medium">Status</p>
                    <Badge variant={client.status === "active" ? "default" : "secondary"} className="mt-0.5">
                      {client.status === "active" ? "Ativo" : client.status === "inactive" ? "Inativo" : "Arquivado"}
                    </Badge>
                  </div>
                )}
                {client.email && (
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-muted-foreground text-xs uppercase font-medium">E-mail de Contato</p>
                    <p className="font-medium mt-0.5 flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-muted-foreground" /> {client.email}</p>
                  </div>
                )}
                {client.phone && (
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-muted-foreground text-xs uppercase font-medium">Telefone</p>
                    <p className="font-medium mt-0.5 flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-muted-foreground" /> {client.phone}</p>
                  </div>
                )}
                {client.address && (
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-muted-foreground text-xs uppercase font-medium">Endereço</p>
                    <p className="font-medium mt-0.5 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" /> {client.address}</p>
                  </div>
                )}
                {client.website && (
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-muted-foreground text-xs uppercase font-medium">Website</p>
                    <p className="font-medium mt-0.5 flex items-center gap-1.5">
                      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <a href={client.website.startsWith("http") ? client.website : `https://${client.website}`} target="_blank" rel="noopener noreferrer" className="hover:underline text-primary">
                        {client.website}
                      </a>
                    </p>
                  </div>
                )}
                {client.notes && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground text-xs uppercase font-medium">Notas</p>
                    <p className="font-medium mt-1 text-muted-foreground/90 whitespace-pre-wrap bg-muted/30 p-3 rounded-lg border border-border/20">{client.notes}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Representatives Pane */}
          <Card className="border border-border/50">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-semibold text-lg flex items-center gap-2"><Users className="h-5 w-5 text-primary" /> Representantes</h3>
              <div className="space-y-3">
                {client.representatives.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic py-2">Nenhum representante associado.</p>
                ) : (
                  client.representatives.map(({ person, role }) => (
                    <div key={person.id} className="p-3.5 rounded-lg border border-border/40 bg-muted/20 space-y-2 hover:bg-muted/40 transition-colors">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-sm text-foreground">{person.name}</p>
                          {person.role && <p className="text-xs text-muted-foreground">{person.role}</p>}
                        </div>
                        <Badge variant="outline" className="text-[10px] bg-background">{role}</Badge>
                      </div>
                      <div className="text-xs space-y-1 pt-1.5 border-t border-border/30">
                        {person.email && (
                          <p className="flex items-center gap-1.5 text-foreground/80"><Mail className="h-3.5 w-3.5 text-muted-foreground" /> {person.email}</p>
                        )}
                        {person.phone && (
                          <p className="flex items-center gap-1.5 text-foreground/80"><Phone className="h-3.5 w-3.5 text-muted-foreground" /> {person.phone}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      {/* Projects Tab */}
      <TabsContent value="projects" className="outline-none">
        <Card className="border border-border/50">
          <CardContent className="p-0 overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground uppercase border-b border-border/40">
                <tr>
                  <th className="px-6 py-4">Projeto</th>
                  <th className="px-6 py-4">Faturamento</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {client.projects.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground italic">Nenhum projeto cadastrado para este cliente.</td>
                  </tr>
                ) : (
                  client.projects.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-6 py-4.5 flex items-center gap-3">
                        <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: p.color }} />
                        <div>
                          <p className="font-semibold text-foreground">{p.name}</p>
                          <p className="text-xs text-muted-foreground font-mono mt-0.5">{p.slug}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4.5">
                        {p.paymentAmt ? (
                          <div>
                            <p className="font-semibold">R$ {p.paymentAmt.toFixed(2)}</p>
                            <p className="text-[10px] text-muted-foreground capitalize">{p.paymentFreq} {p.paymentDay && `· Dia ${p.paymentDay}`}</p>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Não especificado</span>
                        )}
                      </td>
                      <td className="px-6 py-4.5">
                        <Badge variant={p.status === "active" ? "default" : "secondary"}>
                          {p.status === "active" ? "Ativo" : "Inativo"}
                        </Badge>
                      </td>
                      <td className="px-6 py-4.5 text-right">
                        <Link href={`/dashboard/projects/${p.slug}`} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                          Gerenciar <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Credentials Tab */}
      <TabsContent value="credentials" className="outline-none space-y-6">
        {/* Credenciais Gerais do Cliente */}
        <Card className="border border-border/50">
          <CardContent className="p-6 space-y-4">
            <div className="flex justify-between items-center gap-4 flex-wrap">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Key className="h-5 w-5 text-primary" /> Credenciais Gerais do Cliente
              </h3>
              <CredentialDialog clientId={client.id} onDone={refreshData} />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {client.credentials && client.credentials.length === 0 ? (
                <p className="text-sm text-muted-foreground italic col-span-full py-4 text-center">Nenhuma credencial geral cadastrada para este cliente.</p>
              ) : (
                client.credentials && client.credentials.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl border border-border/40 bg-card shadow-xs space-y-3 flex flex-col justify-between hover:border-border/80 transition-all">
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <p className="font-semibold text-foreground text-sm">{c.label}</p>
                        <div className="flex gap-1 shrink-0">
                          <CredentialDialog clientId={client.id} cred={c} onDone={refreshData} />
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDeleteCredential(c.id, c.label)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {c.username && (
                        <div className="flex items-center justify-between text-xs p-2 rounded-md bg-muted/40 font-mono">
                          <span className="truncate max-w-[80%]">{c.username}</span>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => copyToClipboard(c.username || "")}>
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      )}

                      {c.password ? (
                        <div className="flex items-center justify-between text-xs p-2 rounded-md bg-muted/40 font-mono">
                          <span>{visibleCreds[c.id] ? c.password : "••••••••"}</span>
                          <div className="flex gap-0.5">
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => toggleCredVisibility(c.id)}>
                              {visibleCreds[c.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => copyToClipboard(c.password || "")}>
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs p-2 rounded-md bg-destructive/10 text-destructive">
                          Senha indisponível — verificar ENCRYPTION_KEY no servidor
                        </p>
                      )}

                      {c.notes && (
                        <p className="text-xs text-muted-foreground whitespace-pre-wrap bg-muted/20 p-2 rounded border border-border/20">{c.notes}</p>
                      )}
                    </div>

                    {c.url && (
                      <div className="flex items-center gap-1.5 text-xs text-primary max-w-full pt-1.5 border-t border-border/20">
                        {/^(https?:\/\/)/i.test(c.url) ? (
                          <a
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline truncate block flex-1 font-mono text-[11px] inline-flex items-center gap-1"
                          >
                            Acessar link <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="truncate block flex-1 font-mono text-muted-foreground text-[11px]">
                            {c.url}
                          </span>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-primary shrink-0"
                          onClick={() => copyToClipboard(c.url!)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Credenciais dos Projetos */}
        <Card className="border border-border/50">
          <CardContent className="p-6 space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2"><Key className="h-5 w-5 text-primary" /> Credenciais dos Projetos</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {aggregatedCredentials.length === 0 ? (
                <p className="text-sm text-muted-foreground italic col-span-full py-4 text-center">Nenhuma credencial cadastrada para os projetos deste cliente.</p>
              ) : (
                aggregatedCredentials.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl border border-border/40 bg-card shadow-xs space-y-3 flex flex-col justify-between hover:border-border/80 transition-all">
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <p className="font-semibold text-foreground text-sm">{c.label}</p>
                        <Badge className="text-[10px] font-normal" style={{ background: c.projectColor, color: "#fff" }}>
                          {c.projectName}
                        </Badge>
                      </div>

                      {c.username && (
                        <div className="flex items-center justify-between text-xs p-2 rounded-md bg-muted/40 font-mono">
                          <span className="truncate max-w-[80%]">{c.username}</span>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => copyToClipboard(c.username || "")}>
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      )}

                      {c.password ? (
                        <div className="flex items-center justify-between text-xs p-2 rounded-md bg-muted/40 font-mono">
                          <span>{visibleCreds[c.id] ? c.password : "••••••••"}</span>
                          <div className="flex gap-0.5">
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => toggleCredVisibility(c.id)}>
                              {visibleCreds[c.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => copyToClipboard(c.password || "")}>
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs p-2 rounded-md bg-destructive/10 text-destructive">
                          Senha indisponível — verificar ENCRYPTION_KEY no servidor
                        </p>
                      )}

                      {c.notes && (
                        <p className="text-xs text-muted-foreground whitespace-pre-wrap bg-muted/20 p-2 rounded border border-border/20">{c.notes}</p>
                      )}
                    </div>

                    {c.url && (
                      <div className="flex items-center gap-1.5 text-xs text-primary max-w-full pt-1.5 border-t border-border/20">
                        {/^(https?:\/\/)/i.test(c.url) ? (
                          <a
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline truncate block flex-1 font-mono text-[11px] inline-flex items-center gap-1"
                          >
                            Acessar link <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="truncate block flex-1 font-mono text-muted-foreground text-[11px]">
                            {c.url}
                          </span>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-primary shrink-0"
                          onClick={() => copyToClipboard(c.url!)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Links Tab */}
      <TabsContent value="links" className="outline-none space-y-6">
        {/* Links Gerais do Cliente */}
        <Card className="border border-border/50">
          <CardContent className="p-6 space-y-4">
            <div className="flex justify-between items-center gap-4 flex-wrap">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Link2 className="h-5 w-5 text-primary" /> Links Gerais do Cliente
              </h3>
              <div className="flex items-center gap-3">
                <select
                  value={clientLinksSort}
                  onChange={(e) => setClientLinksSort(e.target.value as any)}
                  className="h-9 rounded-lg border border-input bg-background px-3 py-1 text-xs shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
                >
                  <option value="custom">Ordenação Manual</option>
                  <option value="az">Nome (A-Z)</option>
                  <option value="za">Nome (Z-A)</option>
                  <option value="recent">Mais Recentes</option>
                </select>

                <div className="flex items-center border rounded-lg p-0.5 bg-muted/40 shrink-0 h-9">
                  <button
                    type="button"
                    className={cn(
                      "h-8 w-8 rounded-md flex items-center justify-center transition-all",
                      linksViewMode === "grid"
                        ? "bg-background text-foreground shadow-xs border"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    onClick={() => setLinksViewMode("grid")}
                    title="Visualização em Grelha"
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "h-8 w-8 rounded-md flex items-center justify-center transition-all",
                      linksViewMode === "list"
                        ? "bg-background text-foreground shadow-xs border"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    onClick={() => setLinksViewMode("list")}
                    title="Visualização em Lista"
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
                <ClientLinkDialog clientId={client.id} onDone={handleLinkSave} />
              </div>
            </div>

            {sortedClientLinks.length === 0 ? (
              <p className="text-sm text-muted-foreground italic py-4 text-center">Nenhum link geral cadastrado para este cliente.</p>
            ) : linksViewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {sortedClientLinks.map((l) => {
                  const gradient = linkGradient(l.label);
                  const firstLetter = l.label.charAt(0).toUpperCase();
                  return (
                    <div
                      key={l.id}
                      draggable={clientLinksSort === "custom"}
                      onDragStart={(e) => handleDragStart(e, l.id)}
                      onDragOver={(e) => handleDragOver(e, l.id)}
                      onDragEnd={handleDragEnd}
                      className={cn(
                        "group flex flex-col rounded-xl border bg-card overflow-hidden shadow-xs hover:shadow-md transition-all duration-300",
                        clientLinksSort === "custom" && "cursor-grab active:cursor-grabbing",
                        draggedLinkId === l.id && "opacity-50 border-primary",
                        clientLinksSort === "custom" ? "" : "hover:-translate-y-1"
                      )}
                    >
                      <div className="relative aspect-video w-full overflow-hidden border-b bg-muted">
                        {l.screenshot ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.screenshot} alt={`Screenshot de ${l.label}`} className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                        ) : (
                          <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center transition-transform duration-500 group-hover:scale-105`}>
                            <span className="text-6xl font-black text-white/40 select-none drop-shadow-sm">{firstLetter}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 p-4 flex flex-col justify-between space-y-3">
                        <div className="space-y-1">
                          <h4 className="font-semibold text-sm truncate group-hover:text-primary transition-colors" title={l.label}>{l.label}</h4>
                          <p className="text-xs text-muted-foreground line-clamp-2 min-h-8">{l.description || "Nenhuma descrição fornecida."}</p>
                        </div>
                        {l.tags && l.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {l.tags.map((tag: string) => (
                              <Badge key={tag} variant="secondary" className="text-[10px] py-0 px-1.5 font-normal">{tag}</Badge>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-2 border-t mt-auto">
                          <span className="text-[10px] text-muted-foreground/80 uppercase tracking-wider">
                            {l.category === "cloud" ? "Cloud Drive" : l.category === "repository" ? "Repositório" : "Outro"}
                          </span>
                          <div className="flex items-center gap-1">
                            <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer">
                              Acessar <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-accent/50 cursor-pointer"
                              onClick={() => handleCopyLink(l.id, l.url)}
                              title="Copiar Link"
                            >
                              {copiedLinkId === l.id ? (
                                <Check className="h-3.5 w-3.5 text-green-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <ClientLinkDialog clientId={client.id} link={l} onDone={handleLinkSave} />
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer" onClick={() => handleDeleteLink(l.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {sortedClientLinks.map((l) => {
                  const gradient = linkGradient(l.label);
                  const firstLetter = l.label.charAt(0).toUpperCase();
                  return (
                    <div
                      key={l.id}
                      draggable={clientLinksSort === "custom"}
                      onDragStart={(e) => handleDragStart(e, l.id)}
                      onDragOver={(e) => handleDragOver(e, l.id)}
                      onDragEnd={handleDragEnd}
                      className={cn(
                        "group flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-xl border bg-card hover:bg-muted/30 transition-all duration-200",
                        clientLinksSort === "custom" && "cursor-grab active:cursor-grabbing",
                        draggedLinkId === l.id && "opacity-50 border-primary"
                      )}
                    >
                      <div className="relative h-14 w-14 rounded-lg overflow-hidden border bg-muted shrink-0">
                        {l.screenshot ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.screenshot} alt={`Screenshot de ${l.label}`} className="object-cover w-full h-full" loading="lazy" />
                        ) : (
                          <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                            <span className="text-xl font-bold text-white/50 select-none">{firstLetter}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold text-sm truncate">{l.label}</h4>
                          <span className="text-[9px] text-muted-foreground/80 uppercase tracking-wider">
                            {l.category === "cloud" ? "Cloud Drive" : l.category === "repository" ? "Repositório" : "Outro"}
                          </span>
                          {l.tags && l.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {l.tags.map((tag: string) => (
                                <Badge key={tag} variant="secondary" className="text-[9px] py-0 px-1.5 font-normal">{tag}</Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1">{l.description || l.url}</p>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 shrink-0">
                        <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer">
                          Acessar <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-accent/50 cursor-pointer"
                            onClick={() => handleCopyLink(l.id, l.url)}
                            title="Copiar Link"
                          >
                            {copiedLinkId === l.id ? (
                              <Check className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                          <ClientLinkDialog clientId={client.id} link={l} onDone={handleLinkSave} />
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer" onClick={() => handleDeleteLink(l.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Links dos Projetos */}
        <Card className="border border-border/50">
          <CardContent className="p-6 space-y-4">
            <div className="flex justify-between items-center gap-4 flex-wrap">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Link2 className="h-5 w-5 text-primary" /> Links dos Projetos
              </h3>
              <div className="flex items-center gap-3">
                <select
                  value={projectLinksSort}
                  onChange={(e) => setProjectLinksSort(e.target.value as any)}
                  className="h-9 rounded-lg border border-input bg-background px-3 py-1 text-xs shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
                >
                  <option value="custom">Ordenação Manual</option>
                  <option value="az">Nome (A-Z)</option>
                  <option value="za">Nome (Z-A)</option>
                  <option value="recent">Mais Recentes</option>
                </select>

                <div className="flex items-center border rounded-lg p-0.5 bg-muted/40 shrink-0 h-9">
                  <button
                    type="button"
                    className={cn(
                      "h-8 w-8 rounded-md flex items-center justify-center transition-all",
                      projectLinksViewMode === "grid"
                        ? "bg-background text-foreground shadow-xs border"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    onClick={() => setProjectLinksViewMode("grid")}
                    title="Visualização em Grelha"
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "h-8 w-8 rounded-md flex items-center justify-center transition-all",
                      projectLinksViewMode === "list"
                        ? "bg-background text-foreground shadow-xs border"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    onClick={() => setProjectLinksViewMode("list")}
                    title="Visualização em Lista"
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {sortedProjectLinks.length === 0 ? (
              <p className="text-sm text-muted-foreground italic py-4 text-center">Nenhum link cadastrado para os projetos deste cliente.</p>
            ) : projectLinksViewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {sortedProjectLinks.map((l) => {
                  const gradient = linkGradient(l.label);
                  const firstLetter = l.label.charAt(0).toUpperCase();
                  return (
                    <div
                      key={l.id}
                      draggable={projectLinksSort === "custom"}
                      onDragStart={(e) => handleProjectDragStart(e, l.id)}
                      onDragOver={(e) => handleProjectDragOver(e, l.id)}
                      onDragEnd={handleProjectDragEnd}
                      className={cn(
                        "group flex flex-col rounded-xl border bg-card overflow-hidden shadow-xs hover:shadow-md transition-all duration-300",
                        projectLinksSort === "custom" && "cursor-grab active:cursor-grabbing",
                        draggedProjectLinkId === l.id && "opacity-50 border-primary",
                        projectLinksSort === "custom" ? "" : "hover:-translate-y-1"
                      )}
                    >
                      <div className="relative aspect-video w-full overflow-hidden border-b bg-muted">
                        {l.screenshot ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.screenshot} alt={`Screenshot de ${l.label}`} className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                        ) : (
                          <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center transition-transform duration-500 group-hover:scale-105`}>
                            <span className="text-6xl font-black text-white/40 select-none drop-shadow-sm">{firstLetter}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 p-4 flex flex-col justify-between space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-start gap-2">
                            <h4 className="font-semibold text-sm truncate group-hover:text-primary transition-colors flex-1" title={l.label}>{l.label}</h4>
                            <Badge className="text-[9px] font-normal text-white shrink-0" style={{ background: l.projectColor }}>
                              {l.projectName}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2 min-h-8">{l.description || "Nenhuma descrição fornecida."}</p>
                        </div>
                        {l.tags && l.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {l.tags.map((tag: string) => (
                              <Badge key={tag} variant="secondary" className="text-[10px] py-0 px-1.5 font-normal">{tag}</Badge>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-2 border-t mt-auto">
                          <span className="text-[10px] text-muted-foreground/80 uppercase tracking-wider">
                            {PROJECT_CATEGORIES[l.category] ?? l.category}
                          </span>
                          <div className="flex items-center gap-1">
                            <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer mr-1">
                              Acessar <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-accent/50 cursor-pointer"
                              onClick={() => handleCopyLink(l.id, l.url)}
                              title="Copiar Link"
                            >
                              {copiedLinkId === l.id ? (
                                <Check className="h-3.5 w-3.5 text-green-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <ProjectLinkDialog projectId={l.projectId} link={l} onDone={handleProjectLinkSave} />
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer" onClick={() => handleDeleteProjectLink(l.projectId, l.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {sortedProjectLinks.map((l) => {
                  const gradient = linkGradient(l.label);
                  const firstLetter = l.label.charAt(0).toUpperCase();
                  return (
                    <div
                      key={l.id}
                      draggable={projectLinksSort === "custom"}
                      onDragStart={(e) => handleProjectDragStart(e, l.id)}
                      onDragOver={(e) => handleProjectDragOver(e, l.id)}
                      onDragEnd={handleProjectDragEnd}
                      className={cn(
                        "group flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-xl border bg-card hover:bg-muted/30 transition-all duration-200",
                        projectLinksSort === "custom" && "cursor-grab active:cursor-grabbing",
                        draggedProjectLinkId === l.id && "opacity-50 border-primary"
                      )}
                    >
                      <div className="relative h-14 w-14 rounded-lg overflow-hidden border bg-muted shrink-0">
                        {l.screenshot ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.screenshot} alt={`Screenshot de ${l.label}`} className="object-cover w-full h-full" loading="lazy" />
                        ) : (
                          <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                            <span className="text-xl font-bold text-white/50 select-none">{firstLetter}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold text-sm truncate">{l.label}</h4>
                          <Badge className="text-[9px] font-normal text-white shrink-0" style={{ background: l.projectColor }}>
                            {l.projectName}
                          </Badge>
                          <span className="text-[9px] text-muted-foreground/80 uppercase tracking-wider">
                            {PROJECT_CATEGORIES[l.category] ?? l.category}
                          </span>
                          {l.tags && l.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {l.tags.map((tag: string) => (
                                <Badge key={tag} variant="secondary" className="text-[9px] py-0 px-1.5 font-normal">{tag}</Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1">{l.description || l.url}</p>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 shrink-0">
                        <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer mr-1">
                          Acessar <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-accent/50 cursor-pointer"
                            onClick={() => handleCopyLink(l.id, l.url)}
                            title="Copiar Link"
                          >
                            {copiedLinkId === l.id ? (
                              <Check className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                          <ProjectLinkDialog projectId={l.projectId} link={l} onDone={handleProjectLinkSave} />
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer" onClick={() => handleDeleteProjectLink(l.projectId, l.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Prompts Tab */}
      <TabsContent value="prompts" className="outline-none">
        <Card className="border border-border/50 min-h-[60vh]">
          <CardContent className="p-6 flex flex-col lg:flex-row gap-6">
            {/* Sidebar list */}
            <div className="w-full lg:w-1/3 space-y-3">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Prompts dos Projetos</h3>
              <div className="rounded-xl border border-border/50 divide-y divide-border/40 overflow-hidden bg-muted/10 max-h-[50vh] overflow-y-auto">
                {prompts.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground italic">Nenhum prompt vinculado aos projetos deste cliente no banco de dados.</p>
                ) : (
                  prompts.map((p) => {
                    const isSelected = selectedPrompt?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setSelectedPrompt(p)}
                        className={`w-full text-left p-3.5 flex items-center justify-between transition-all hover:bg-muted/40 outline-none ${
                          isSelected ? "bg-primary/5 border-l-2 border-primary" : ""
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className={`text-sm font-medium truncate ${isSelected ? "text-primary font-semibold" : "text-foreground"}`}>
                            {p.title}
                          </p>
                          {p.projects && p.projects.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {p.projects.map((proj) => (
                                <Badge
                                  key={proj.id}
                                  variant="outline"
                                  className="text-[9px] px-1 py-0 font-normal shrink-0 border-l-2 bg-background/50"
                                  style={{ borderLeftColor: proj.color }}
                                >
                                  {proj.name}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {p.model && (
                            <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1 font-mono flex-wrap">
                              <span className="bg-muted px-1.5 py-0.5 rounded text-[9px] font-medium uppercase tracking-wider">
                                {p.model}
                              </span>
                            </p>
                          )}
                        </div>
                        <ChevronRight className={`h-4 w-4 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground/60"}`} />
                      </button>
                    );
                  })
                )}
              </div>
            </div>


            {/* Viewer Pane */}
            <div className="flex-1 min-h-[45vh]">
              {selectedPrompt ? (
                <div className="border border-border/40 rounded-xl p-6 bg-card flex flex-col h-full shadow-xs">
                  <div className="flex items-center justify-between border-b border-border/30 pb-4 mb-4">
                    <div className="flex items-center gap-2">
                      <BookMarked className="h-5 w-5 text-primary" />
                      <div>
                        <h4 className="font-semibold text-foreground text-base">{selectedPrompt.title}</h4>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                            Atualizado: {fmtDate(selectedPrompt.updatedAt)}
                          </p>
                          {selectedPrompt.model && (
                            <span className="bg-muted px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider">
                              {selectedPrompt.model}
                            </span>
                          )}
                          {selectedPrompt.projects && selectedPrompt.projects.map((proj) => (
                            <Badge
                              key={proj.id}
                              className="text-[10px] text-white"
                              style={{ backgroundColor: proj.color }}
                            >
                              {proj.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 h-8 shrink-0"
                      onClick={() => handleCopyPrompt(selectedPrompt.id, selectedPrompt.body)}
                    >
                      {copiedPromptId === selectedPrompt.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-green-500" />
                          <span>Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </Button>
                  </div>


                  <pre className="bg-muted/70 p-3.5 rounded-lg font-mono text-xs overflow-auto whitespace-pre-wrap select-all flex-1 max-h-[45vh]">
                    <code>{selectedPrompt.body}</code>
                  </pre>

                  {selectedPrompt.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-border/30">
                      {selectedPrompt.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[10px] py-0 px-2">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="border border-border/20 border-dashed rounded-xl p-8 text-center text-muted-foreground flex items-center justify-center h-full min-h-[300px]">
                  Selecione um prompt da lista para visualizar.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Documents Tab */}
      <TabsContent value="documents" className="outline-none">
        <Card className="border border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between border-b border-border/40 pb-4 mb-6">
              <div>
                <h3 className="font-semibold text-foreground">Repositórios e Arquivos do Cliente</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Pastas na nuvem, repositórios de código e links de arquivos compartilhados.</p>
              </div>
              <ClientLinkDialog clientId={client.id} onDone={handleLinkSave} triggerText="Adicionar Repositório" />
            </div>

            {/* List of client links */}
            {clientLinks.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground flex flex-col items-center justify-center gap-3">
                <BookOpen className="h-10 w-10 text-muted-foreground/30" />
                <div>
                  <p className="font-medium text-foreground">Nenhum repositório ou link associado</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">Adicione atalhos para pastas compartilhadas do Google Drive, Dropbox, OneDrive ou repositórios como GitHub.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {clientLinks.map((link) => {
                  const IconComponent = getLinkIcon(link.url, link.label);
                  return (
                    <div key={link.id} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-card hover:bg-accent/10 transition-all shadow-sm">
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <IconComponent className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold text-primary uppercase tracking-wider block">
                            {link.category === "cloud" ? "Cloud Drive" : link.category === "repository" ? "Repositório" : "Outro"}
                          </span>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-sm text-foreground hover:text-primary transition-colors inline-flex items-center gap-1 truncate max-w-full"
                          >
                            {link.label} <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <ClientLinkDialog clientId={client.id} link={link} onDone={handleLinkSave} />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive h-8 w-8 rounded-lg shrink-0 cursor-pointer"
                          onClick={() => handleDeleteLink(link.id)}
                          title="Excluir link"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Calendar Tab */}
      <TabsContent value="calendar" className="outline-none">
        <Card className="border border-border/50">
          <CardContent className="p-6">
            <CalendarClient
              events={aggregatedEvents}
              projects={client.projects.map((p) => ({ id: p.id, name: p.name, color: p.color }))}
            />
          </CardContent>
        </Card>
      </TabsContent>

      {/* Payments Tab */}
      <TabsContent value="payments" className="outline-none">
        <Card className="border border-border/50">
          <CardContent className="p-0 overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground uppercase border-b border-border/40">
                <tr>
                  <th className="px-6 py-4">Projeto</th>
                  <th className="px-6 py-4">Valor</th>
                  <th className="px-6 py-4">Vencimento</th>
                  <th className="px-6 py-4">Pagamento</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {aggregatedPayments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground italic">Nenhuma fatura ou pagamento registrado para este cliente.</td>
                  </tr>
                ) : (
                  aggregatedPayments.map((pay) => (
                    <tr key={pay.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-6 py-4 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: pay.projectColor }} />
                        <span className="font-medium text-foreground">{pay.projectName}</span>
                      </td>
                      <td className="px-6 py-4 font-semibold">
                        {pay.currency} {pay.amount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground font-mono">
                        {fmtDate(pay.dueDate)}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground font-mono">
                        {pay.paidAt ? fmtDate(pay.paidAt) : <span className="italic text-xs text-muted-foreground/60">Pendente</span>}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={pay.status === "paid" ? "default" : "secondary"}>
                          {pay.status === "paid" ? "Pago" : "Pendente"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
