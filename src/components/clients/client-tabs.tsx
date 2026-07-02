"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarClient } from "../calendar/calendar-client";
import { OpenPathButton } from "@/components/obsidian/open-path-button";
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
  Eye,
  EyeOff,
  ChevronRight,
  FileText,
  File,
  Calendar,
  BookOpen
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
  password?: string;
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
};

type ObsidianDocument = {
  id: string;
  title: string;
  body: string;
  updatedAt: Date | string;
  folder: string | null;
  isMarkdown: boolean;
  extension: string;
  path: string | null;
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
    notes: string | null;
    status: string;
    representatives: Representative[];
    projects: Project[];
  };
  prompts: Prompt[];
  documents: ObsidianDocument[];
  people: { id: string; name: string }[];
}

function parseInline(text: string): React.ReactNode[] {
  const regex = /(\*\*.*?\*\*|\[.*?\]\(.*?\)|`.*?`)/g;
  const splits = text.split(regex);

  return splits.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="bg-muted px-1.5 py-0.5 rounded font-mono text-xs text-primary">
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline font-medium"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

function parseMarkdown(md: string): React.ReactNode {
  if (!md) return <p className="text-muted-foreground italic text-sm">Sem conteúdo.</p>;
  const lines = md.split("\n");
  let inCodeBlock = false;
  let codeLines: string[] = [];

  const elements: React.ReactNode[] = [];

  lines.forEach((line, idx) => {
    if (line.startsWith("```")) {
      if (inCodeBlock) {
        inCodeBlock = false;
        const code = codeLines.join("\n");
        codeLines = [];
        elements.push(
          <pre key={`code-${idx}`} className="bg-muted/70 p-4 rounded-lg font-mono text-xs overflow-x-auto my-3 border border-border/40 select-all">
            <code>{code}</code>
          </pre>
        );
      } else {
        inCodeBlock = true;
      }
      return;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      return;
    }

    if (line.startsWith("# ")) {
      elements.push(
        <h1 key={idx} className="text-2xl font-bold mt-6 mb-3 pb-1 border-b border-border/60 text-foreground">
          {line.slice(2)}
        </h1>
      );
      return;
    }
    if (line.startsWith("## ")) {
      elements.push(
        <h2 key={idx} className="text-xl font-semibold mt-5 mb-2.5 text-foreground/90">
          {line.slice(3)}
        </h2>
      );
      return;
    }
    if (line.startsWith("### ")) {
      elements.push(
        <h3 key={idx} className="text-lg font-medium mt-4 mb-2 text-foreground/80">
          {line.slice(4)}
        </h3>
      );
      return;
    }

    if (line.startsWith("- ") || line.startsWith("* ")) {
      elements.push(
        <li key={idx} className="ml-5 list-disc text-sm py-1 text-foreground/80 leading-relaxed">
          {parseInline(line.slice(2))}
        </li>
      );
      return;
    }

    if (line.trim() === "") {
      elements.push(<div key={`space-${idx}`} className="h-3" />);
      return;
    }

    elements.push(
      <p key={idx} className="text-sm text-foreground/85 leading-relaxed my-2">
        {parseInline(line)}
      </p>
    );
  });

  return <div className="space-y-1">{elements}</div>;
}

function fmtDate(d: Date | string) {
  return new Date(d).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function ClientTabs({ client, prompts, documents, people }: Props) {
  const [visibleCreds, setVisibleCreds] = useState<Record<string, boolean>>({});
  const [selectedDoc, setSelectedDoc] = useState<ObsidianDocument | null>(null);
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);

  // Set first document as default if exists
  useEffect(() => {
    if (documents.length > 0 && !selectedDoc) {
      setSelectedDoc(documents[0]);
    }
  }, [documents, selectedDoc]);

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
                  <div className="col-span-2">
                    <p className="text-muted-foreground text-xs uppercase font-medium">Endereço</p>
                    <p className="font-medium mt-0.5 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" /> {client.address}</p>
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
      <TabsContent value="credentials" className="outline-none">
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

                      {c.password && (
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
                      )}

                      {c.notes && (
                        <p className="text-xs text-muted-foreground whitespace-pre-wrap bg-muted/20 p-2 rounded border border-border/20">{c.notes}</p>
                      )}
                    </div>

                    {c.url && (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-xs text-primary hover:underline pt-1 border-t w-full"
                      >
                        Acessar link <ExternalLink className="h-3 w-3 ml-1" />
                      </a>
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
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Prompts na Pasta</h3>
              <div className="rounded-xl border border-border/50 divide-y divide-border/40 overflow-hidden bg-muted/10 max-h-[50vh] overflow-y-auto">
                {prompts.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground italic">Nenhum prompt cadastrado na pasta deste cliente no Obsidian.</p>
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
                  <div className="flex items-center gap-2 border-b border-border/30 pb-4 mb-4">
                    <BookMarked className="h-5 w-5 text-primary" />
                    <div>
                      <h4 className="font-semibold text-foreground text-base">{selectedPrompt.title}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                        Atualizado: {fmtDate(selectedPrompt.updatedAt)}
                        {selectedPrompt.model && (
                          <span className="bg-muted px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider">
                            {selectedPrompt.model}
                          </span>
                        )}
                      </p>
                    </div>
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
        <Card className="border border-border/50 min-h-[60vh]">
          <CardContent className="p-6 flex flex-col lg:flex-row gap-6">
            {/* Sidebar list */}
            <div className="w-full lg:w-1/3 space-y-3">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Arquivos na Pasta</h3>
              <div className="rounded-xl border border-border/50 divide-y divide-border/40 overflow-hidden bg-muted/10 max-h-[50vh] overflow-y-auto">
                {documents.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground italic">Nenhum arquivo encontrado na pasta deste cliente.</p>
                ) : (
                  documents.map((doc) => {
                    const isSelected = selectedDoc?.id === doc.id;
                    return (
                      <button
                        key={doc.id}
                        onClick={() => setSelectedDoc(doc)}
                        className={`w-full text-left p-3.5 flex items-center justify-between transition-all hover:bg-muted/40 outline-none ${
                          isSelected ? "bg-primary/5 border-l-2 border-primary" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-2">
                          {doc.isMarkdown ? (
                            <FileText className="h-4 w-4 shrink-0 text-muted-foreground/70" />
                          ) : (
                            <File className="h-4 w-4 shrink-0 text-muted-foreground/70" />
                          )}
                          <div className="min-w-0">
                            <p className={`text-sm font-medium truncate ${isSelected ? "text-primary font-semibold" : "text-foreground"}`}>
                              {doc.title}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1 font-mono flex-wrap">
                              <Calendar className="h-3 w-3" /> {fmtDate(doc.updatedAt)}
                              {!doc.isMarkdown && (
                                <span className="bg-muted px-1.5 py-0.5 rounded text-[9px] font-medium uppercase tracking-wider">
                                  {doc.extension}
                                </span>
                              )}
                              {doc.folder && (
                                <span className="bg-muted px-1.5 py-0.5 rounded text-[9px] font-medium uppercase tracking-wider">
                                  {doc.folder}
                                </span>
                              )}
                            </p>
                          </div>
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
              {selectedDoc ? (
                <div className="border border-border/40 rounded-xl p-6 bg-card flex flex-col h-full shadow-xs">
                  <div className="flex items-center gap-2 border-b border-border/30 pb-4 mb-4">
                    {selectedDoc.isMarkdown ? (
                      <FileText className="h-5 w-5 text-primary" />
                    ) : (
                      <File className="h-5 w-5 text-primary" />
                    )}
                    <div>
                      <h4 className="font-semibold text-foreground text-base">{selectedDoc.title}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                        Modificado: {fmtDate(selectedDoc.updatedAt)}
                        {selectedDoc.folder && (
                          <span className="bg-muted px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider">
                            {selectedDoc.folder}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  {selectedDoc.isMarkdown ? (
                    <div className="prose dark:prose-invert max-w-none text-foreground/90 overflow-y-auto max-h-[50vh] pr-2">
                      {parseMarkdown(selectedDoc.body)}
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center py-12">
                      <File className="h-10 w-10 text-muted-foreground/50" />
                      <p className="text-sm text-muted-foreground">
                        Arquivo <span className="font-medium text-foreground">.{selectedDoc.extension}</span> — a pré-visualização não é suportada aqui.
                      </p>
                      {selectedDoc.path && (
                        <OpenPathButton
                          path={selectedDoc.path}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                        >
                          Abrir no aplicativo padrão <ExternalLink className="h-3.5 w-3.5" />
                        </OpenPathButton>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="border border-border/20 border-dashed rounded-xl p-8 text-center text-muted-foreground flex items-center justify-center h-full min-h-[300px]">
                  Selecione um documento da lista para visualizar.
                </div>
              )}
            </div>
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
