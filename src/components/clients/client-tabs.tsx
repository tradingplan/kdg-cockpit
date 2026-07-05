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
import {
  CreditCard,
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
    links: { id: string; label: string; url: string; category: string; createdAt: string | Date }[];
  };
  prompts: Prompt[];
  driveLink: string | null;
  people: { id: string; name: string }[];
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

export function ClientTabs({ client, prompts, driveLink, people }: Props) {
  const [visibleCreds, setVisibleCreds] = useState<Record<string, boolean>>({});
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const confirm = useConfirm();

  const alert = useAlert();
  const router = useRouter();

  const [clientLinks, setClientLinks] = useState<any[]>(client.links || []);
  const [isAddLinkOpen, setIsAddLinkOpen] = useState(false);
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [newLinkCategory, setNewLinkCategory] = useState<"cloud" | "repository" | "other">("cloud");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkLabel || !newLinkUrl) {
      setErrorMessage("Por favor, preencha todos os campos.");
      return;
    }
    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const res = await fetch(`/api/clients/${client.id}/links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: newLinkLabel,
          url: newLinkUrl,
          category: newLinkCategory,
        }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Erro ao adicionar link");
      }
      const created = await res.json();
      setClientLinks([...clientLinks, created]);
      setNewLinkLabel("");
      setNewLinkUrl("");
      setNewLinkCategory("cloud");
      setIsAddLinkOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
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

  // Aggregate Links across all projects
  const aggregatedLinks = client.projects.flatMap((p) =>
    p.links.map((l) => ({
      ...l,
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
      <TabsContent value="links" className="outline-none">
        <Card className="border border-border/50">
          <CardContent className="p-6 space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2"><Link2 className="h-5 w-5 text-primary" /> Links Úteis dos Projetos</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {aggregatedLinks.length === 0 ? (
                <p className="text-sm text-muted-foreground italic col-span-3 py-4 text-center">Nenhum link cadastrado para os projetos deste cliente.</p>
              ) : (
                aggregatedLinks.map((l) => (
                  <a
                    key={l.id}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-xl border border-border/40 hover:border-primary/50 hover:bg-muted/10 transition-all flex flex-col justify-between min-h-24 bg-card shadow-xs group"
                  >
                    <div className="space-y-1">
                      <div className="flex justify-between items-start gap-1">
                        <p className="font-semibold text-sm group-hover:text-primary transition-colors text-foreground">{l.label}</p>
                        <Badge className="text-[9px] font-normal" style={{ background: l.projectColor, color: "#fff" }}>
                          {l.projectName}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono truncate max-w-full">{l.url}</p>
                    </div>
                    <p className="text-[10px] text-muted-foreground/80 mt-2 uppercase tracking-wider">{l.category}</p>
                  </a>
                ))
              )}
            </div>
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
                          <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1 font-mono flex-wrap">
                            <Calendar className="h-3 w-3" /> {fmtDate(p.updatedAt)}
                            {p.model && (
                              <span className="bg-muted px-1.5 py-0.5 rounded text-[9px] font-medium uppercase tracking-wider">
                                {p.model}
                              </span>
                            )}
                          </p>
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
              <Button size="sm" onClick={() => setIsAddLinkOpen(true)} className="gap-1.5">
                <Link2 className="h-4 w-4" /> Adicionar Repositório
              </Button>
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
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive h-8 w-8 rounded-lg shrink-0"
                        onClick={() => handleDeleteLink(link.id)}
                        title="Excluir link"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
      {isAddLinkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card border border-border/80 w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-border/40">
              <h3 className="font-semibold text-lg text-foreground">Adicionar Repositório / Link</h3>
              <p className="text-xs text-muted-foreground mt-1">Insira um atalho para um serviço de arquivos ou código.</p>
            </div>
            <form onSubmit={handleAddLink}>
              <div className="p-6 space-y-4">
                {errorMessage && (
                  <div className="p-3 text-xs bg-destructive/10 text-destructive border border-destructive/20 rounded-lg">
                    {errorMessage}
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Título / Nome</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Google Drive Compartilhado, GitHub Repo"
                    className="w-full text-sm bg-muted/50 border border-border/60 rounded-lg px-3 py-2 outline-none focus:border-primary transition-colors text-foreground"
                    value={newLinkLabel}
                    onChange={(e) => setNewLinkLabel(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">URL do Link</label>
                  <input
                    type="url"
                    required
                    placeholder="https://..."
                    className="w-full text-sm bg-muted/50 border border-border/60 rounded-lg px-3 py-2 outline-none focus:border-primary transition-colors text-foreground"
                    value={newLinkUrl}
                    onChange={(e) => setNewLinkUrl(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Categoria</label>
                  <select
                    className="w-full text-sm bg-muted/50 border border-border/60 rounded-lg px-3 py-2 outline-none focus:border-primary transition-colors text-foreground"
                    value={newLinkCategory}
                    onChange={(e) => setNewLinkCategory(e.target.value as any)}
                  >
                    <option value="cloud">Cloud Drive (Arquivos na nuvem)</option>
                    <option value="repository">Repositório (Código / Git)</option>
                    <option value="other">Outros</option>
                  </select>
                </div>
              </div>
              <div className="p-6 border-t border-border/40 bg-muted/20 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsAddLinkOpen(false);
                    setErrorMessage("");
                  }}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isSubmitting ? "A guardar..." : "Guardar Link"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Tabs>
  );
}
