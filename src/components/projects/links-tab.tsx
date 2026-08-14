"use client";

import { useState } from "react";
import { useConfirm } from "@/components/providers/confirm-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProjectLinkDialog } from "./project-link-dialog";
import { Trash2, ExternalLink, LayoutGrid, List, Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";

type ProjectLink = {
  id: string;
  label: string;
  url: string;
  category: string;
  icon: string | null;
  description?: string | null;
  tags?: string[];
  screenshot?: string | null;
};

const CATEGORIES: Record<string, string> = {
  admin: "Admin",
  repo: "Repositório",
  design: "Design",
  staging: "Staging",
  production: "Produção",
  other: "Outro",
};

const GRADIENTS = [
  "from-indigo-500 via-purple-500 to-pink-500",
  "from-blue-600 via-cyan-500 to-teal-400",
  "from-emerald-400 to-teal-600",
  "from-orange-400 to-rose-500",
  "from-fuchsia-600 to-pink-500",
  "from-violet-600 to-indigo-700",
  "from-rose-400 via-fuchsia-500 to-indigo-500",
];

function gradientFor(label: string) {
  const idx = label.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return GRADIENTS[idx % GRADIENTS.length];
}

export function LinksTab({ projectId, links: initial }: { projectId: string; links: ProjectLink[] }) {
  const [links, setLinks] = useState(initial);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const confirm = useConfirm();

  function copy(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedLinkId(id);
    setTimeout(() => setCopiedLinkId(null), 2000);
  }

  function handleSave(saved: ProjectLink) {
    setLinks((prev) => {
      const exists = prev.some((l) => l.id === saved.id);
      if (exists) return prev.map((l) => (l.id === saved.id ? saved : l));
      return [...prev, saved];
    });
  }

  async function remove(id: string) {
    const ok = await confirm({
      title: "Eliminar Link?",
      description: "Tem a certeza que deseja eliminar este link do projeto?",
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;
    await fetch(`/api/projects/${projectId}/links/${id}`, { method: "DELETE" });
    setLinks((prev) => prev.filter((l) => l.id !== id));
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end items-center gap-3">
        <div className="flex items-center border rounded-lg p-0.5 bg-muted/40 shrink-0 h-9">
          <button
            type="button"
            className={cn(
              "h-8 w-8 rounded-md flex items-center justify-center transition-all",
              viewMode === "grid"
                ? "bg-background text-foreground shadow-xs border"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setViewMode("grid")}
            title="Visualização em Grelha"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            className={cn(
              "h-8 w-8 rounded-md flex items-center justify-center transition-all",
              viewMode === "list"
                ? "bg-background text-foreground shadow-xs border"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setViewMode("list")}
            title="Visualização em Lista"
          >
            <List className="h-4 w-4" />
          </button>
        </div>
        <ProjectLinkDialog projectId={projectId} onDone={handleSave} />
      </div>

      {links.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Nenhum link ainda.</p>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {links.map((l) => {
            const gradient = gradientFor(l.label);
            const firstLetter = l.label.charAt(0).toUpperCase();
            return (
              <div key={l.id} className="group flex flex-col rounded-xl border bg-card overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 hover:-translate-y-1">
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
                    <h3 className="font-semibold text-base truncate group-hover:text-primary transition-colors" title={l.label}>{l.label}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 min-h-8">{l.description || "Nenhuma descrição fornecida."}</p>
                  </div>
                  {l.tags && l.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {l.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[10px] py-0 px-1.5 font-normal">{tag}</Badge>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t mt-auto">
                    <span className="text-[10px] text-muted-foreground/80 uppercase tracking-wider">{CATEGORIES[l.category] ?? l.category}</span>
                    <div className="flex items-center gap-1">
                      <a
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-xs h-8 px-2 hover:bg-accent text-muted-foreground hover:text-primary")}
                      >
                        Aceder <ExternalLink className="ml-1 h-3.5 w-3.5" />
                      </a>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-accent"
                        onClick={() => copy(l.id, l.url)}
                        title="Copiar Link"
                      >
                        {copiedLinkId === l.id ? (
                          <Check className="h-4 w-4 text-green-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                      <ProjectLinkDialog projectId={projectId} link={l} onDone={handleSave} />
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => remove(l.id)}>
                        <Trash2 className="h-4 w-4" />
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
          {links.map((l) => {
            const gradient = gradientFor(l.label);
            const firstLetter = l.label.charAt(0).toUpperCase();
            return (
              <div key={l.id} className="group flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-xl border bg-card hover:bg-muted/30 transition-all duration-200">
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
                    <h3 className="font-semibold text-sm truncate">{l.label}</h3>
                    <span className="text-[9px] text-muted-foreground/80 uppercase tracking-wider">{CATEGORIES[l.category] ?? l.category}</span>
                    {l.tags && l.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {l.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-[9px] py-0 px-1.5 font-normal">{tag}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1">{l.description || l.url}</p>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 shrink-0">
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-xs h-8 px-2.5 hover:bg-accent text-muted-foreground hover:text-primary")}
                  >
                    Aceder <ExternalLink className="ml-1 h-3.5 w-3.5" />
                  </a>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-accent"
                      onClick={() => copy(l.id, l.url)}
                      title="Copiar Link"
                    >
                      {copiedLinkId === l.id ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                    <ProjectLinkDialog projectId={projectId} link={l} onDone={handleSave} />
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => remove(l.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
