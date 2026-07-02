"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { BookOpen, Calendar, Search, FileText, File, ChevronRight, ExternalLink } from "lucide-react";
import { OpenPathButton } from "@/components/obsidian/open-path-button";

interface LocalDocument {
  id: string;
  title: string;
  body: string;
  updatedAt: Date | string;
  clientSlug: string | null;
  folder: string | null;
  isMarkdown: boolean;
  extension: string;
  path: string | null;
}

interface ClientInfo {
  id: string;
  name: string;
  slug: string;
}

interface Props {
  initialDocuments: LocalDocument[];
  clients: ClientInfo[];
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
    // Code blocks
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

    // Headings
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

    // List items
    if (line.startsWith("- ") || line.startsWith("* ")) {
      elements.push(
        <li key={idx} className="ml-5 list-disc text-sm py-1 text-foreground/80 leading-relaxed">
          {parseInline(line.slice(2))}
        </li>
      );
      return;
    }

    // Empty lines
    if (line.trim() === "") {
      elements.push(<div key={`space-${idx}`} className="h-3" />);
      return;
    }

    // Paragraph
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
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function LocalDocumentsClient({ initialDocuments, clients }: Props) {
  const [documents] = useState<LocalDocument[]>(initialDocuments);
  const [selectedDoc, setSelectedDoc] = useState<LocalDocument | null>(null);
  const [activeFolder, setActiveFolder] = useState<string>("all");
  const [search, setSearch] = useState("");

  const folders = [
    { slug: "all", name: "Todos os Documentos", count: documents.length },
    { slug: "root", name: "Geral (Raiz)", count: documents.filter((d) => !d.clientSlug).length },
    ...clients.map((c) => ({
      slug: c.slug,
      name: c.name,
      count: documents.filter((d) => d.clientSlug === c.slug).length,
    })),
  ];

  const filtered = documents.filter((d) => {
    // Folder filter
    if (activeFolder === "root") {
      if (d.clientSlug) return false;
    } else if (activeFolder !== "all") {
      if (d.clientSlug !== activeFolder) return false;
    }

    // Search filter
    const matchesSearch =
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.body.toLowerCase().includes(search.toLowerCase());

    return matchesSearch;
  });

  useEffect(() => {
    if (filtered.length > 0) {
      const isSelectedInFiltered = filtered.some((d) => d.id === selectedDoc?.id);
      if (!isSelectedInFiltered) {
        setSelectedDoc(filtered[0]);
      }
    } else {
      setSelectedDoc(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFolder, search, documents]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" /> Documentos Locais
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Lidos direto do vault do Obsidian no seu disco — só funciona rodando localmente
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Cliente:</span>
        {folders.map((folder) => (
          <button
            key={folder.slug}
            onClick={() => setActiveFolder(folder.slug)}
            className={`text-xs px-2 py-1 rounded-full border transition-colors ${
              activeFolder === folder.slug ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"
            }`}
          >
            {folder.name} ({folder.count})
          </button>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Document List */}
        <div className="w-full lg:w-1/3 space-y-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Pesquisar..."
              className="pl-9 h-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="rounded-xl border border-border/60 bg-card overflow-hidden max-h-[60vh] overflow-y-auto divide-y divide-border/40 shadow-sm">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Nenhum arquivo encontrado.
              </div>
            ) : (
              filtered.map((doc) => {
                const isSelected = selectedDoc?.id === doc.id;
                return (
                  <button
                    key={doc.id}
                    onClick={() => setSelectedDoc(doc)}
                    className={`w-full text-left p-3 flex items-center justify-between transition-all hover:bg-muted/30 focus-visible:bg-muted/40 outline-none ${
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
                        <p className={`text-sm font-medium truncate ${isSelected ? "text-primary" : "text-foreground"}`}>
                          {doc.title}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1 flex-wrap">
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
                    <ChevronRight className={`h-4 w-4 shrink-0 transition-transform ${isSelected ? "text-primary translate-x-0.5" : "text-muted-foreground/60"}`} />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Document Viewer */}
        <div className="flex-1 min-w-0 w-full">
          {selectedDoc ? (
            <div className="rounded-xl border border-border/60 bg-card p-6 shadow-sm min-h-[65vh] flex flex-col">
              <div className="flex items-center gap-2 border-b border-border/50 pb-4 mb-4">
                {selectedDoc.isMarkdown ? (
                  <FileText className="h-5 w-5 text-primary" />
                ) : (
                  <File className="h-5 w-5 text-primary" />
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold truncate text-foreground">{selectedDoc.title}</h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 text-xs text-muted-foreground">
                    <span>Atualizado em: {fmtDate(selectedDoc.updatedAt)}</span>
                    {selectedDoc.folder && (
                      <>
                        <span>•</span>
                        <span className="bg-muted text-muted-foreground px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider">
                          {selectedDoc.folder}
                        </span>
                      </>
                    )}
                    {selectedDoc.clientSlug && (
                      <>
                        <span>•</span>
                        <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider">
                          Pasta: {clients.find((c) => c.slug === selectedDoc.clientSlug)?.name || selectedDoc.clientSlug}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              {selectedDoc.isMarkdown ? (
                <div className="flex-1 prose dark:prose-invert max-w-none text-foreground/90 overflow-y-auto max-h-[60vh] pr-2">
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
            <div className="rounded-xl border border-border/60 bg-card p-6 text-center text-muted-foreground flex items-center justify-center min-h-[65vh]">
              Selecione um documento para visualizar o conteúdo.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
