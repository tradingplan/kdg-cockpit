"use client";

import { useState } from "react";
import { useConfirm } from "@/components/providers/confirm-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ToolDialog } from "./tool-dialog";
import { Trash2, ExternalLink, Search, LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";

type Tool = {
  id: string;
  name: string;
  url: string;
  description: string | null;
  tags: string[];
  screenshot: string | null;
  createdAt?: string | Date;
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

export function ToolsClient({ tools: initialTools }: { tools: Tool[] }) {
  const [tools, setTools] = useState<Tool[]>(initialTools);
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"az" | "za" | "recent">("az");
  const confirm = useConfirm();

  async function refresh() {
    const res = await fetch(`/api/tools?t=${Date.now()}`);
    setTools(await res.json());
  }

  async function remove(id: string, name: string) {
    const ok = await confirm({
      title: "Eliminar Ferramenta?",
      description: `Tem a certeza que deseja eliminar a ferramenta "${name}"?`,
      confirmText: "Eliminar",
      variant: "destructive",
    });
    if (!ok) return;
    await fetch(`/api/tools/${id}`, { method: "DELETE" });
    setTools((prev) => prev.filter((t) => t.id !== id));
  }

  const allTags = Array.from(new Set(tools.flatMap((t) => t.tags))).sort();

  const filtered = tools.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(search.toLowerCase()));
    const matchesTag = !selectedTag || t.tags.includes(selectedTag);
    return matchesSearch && matchesTag;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "az") return a.name.localeCompare(b.name);
    if (sortBy === "za") return b.name.localeCompare(a.name);
    if (sortBy === "recent") {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    }
    return 0;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">Ferramentas</h1>
        <ToolDialog onDone={refresh} />
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="flex items-center gap-3 flex-1 max-w-lg">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Pesquisar ferramentas ou descrições..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="h-9 rounded-lg border border-input bg-background px-3 py-1 text-xs shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
          >
            <option value="az">Nome (A-Z)</option>
            <option value="za">Nome (Z-A)</option>
            <option value="recent">Mais Recentes</option>
          </select>

          {/* View Mode Toggle */}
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
        </div>

        {/* Tags Pills */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 items-center">
            <button
              onClick={() => setSelectedTag(null)}
              className={`text-xs px-3 py-1 rounded-full border transition-all ${
                !selectedTag
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "border-border hover:bg-accent text-muted-foreground"
              }`}
            >
              Todas
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`text-xs px-3 py-1 rounded-full border transition-all ${
                  selectedTag === tag
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "border-border hover:bg-accent text-muted-foreground"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

          {sorted.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-card">
          <p className="text-sm text-muted-foreground">Nenhuma ferramenta encontrada.</p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {sorted.map((t) => {
            const gradientIndex = t.name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
            const gradient = GRADIENTS[gradientIndex % GRADIENTS.length];
            const firstLetter = t.name.charAt(0).toUpperCase();

            return (
              <div
                key={t.id}
                className="group relative flex flex-col rounded-xl border bg-card overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 hover:-translate-y-1"
              >
                {/* Screenshot Area */}
                <div className="relative aspect-video w-full overflow-hidden border-b bg-muted">
                  {t.screenshot ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={t.screenshot}
                      alt={`Screenshot de ${t.name}`}
                      className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center transition-transform duration-500 group-hover:scale-105`}>
                      <span className="text-6xl font-black text-white/40 select-none drop-shadow-sm">
                        {firstLetter}
                      </span>
                    </div>
                  )}
                </div>

                {/* Content Area */}
                <div className="flex-1 p-4 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <h3 className="font-semibold text-base truncate group-hover:text-primary transition-colors">
                      <a href={t.url} target="_blank" rel="noopener noreferrer">
                        {t.name}
                      </a>
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 min-h-8">
                      {t.description || "Nenhuma descrição fornecida."}
                    </p>
                  </div>

                  {/* Tags */}
                  {t.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {t.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[10px] py-0 px-1.5 font-normal">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="flex items-center justify-between pt-2 border-t mt-auto">
                    <a
                      href={t.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                        "text-xs h-8 px-2 hover:bg-accent group/btn text-muted-foreground hover:text-primary"
                      )}
                    >
                      Aceder <ExternalLink className="ml-1 h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                    </a>
                    <div className="flex gap-1">
                      <ToolDialog tool={t} onDone={refresh} />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => remove(t.id, t.name)}
                      >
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
          {sorted.map((t) => {
            const gradientIndex = t.name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
            const gradient = GRADIENTS[gradientIndex % GRADIENTS.length];
            const firstLetter = t.name.charAt(0).toUpperCase();

            return (
              <div
                key={t.id}
                className="group flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-xl border bg-card hover:bg-muted/30 transition-all duration-200"
              >
                {/* Thumbnail */}
                <div className="relative h-14 w-14 rounded-lg overflow-hidden border bg-muted shrink-0">
                  {t.screenshot ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={t.screenshot}
                      alt={`Screenshot de ${t.name}`}
                      className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                      <span className="text-xl font-bold text-white/50 select-none">
                        {firstLetter}
                      </span>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-sm hover:text-primary transition-colors truncate">
                      <a href={t.url} target="_blank" rel="noopener noreferrer">
                        {t.name}
                      </a>
                    </h3>
                    {t.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {t.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-[9px] py-0 px-1.5 font-normal">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {t.description || "Nenhuma descrição fornecida."}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 shrink-0">
                  <a
                    href={t.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                      "text-xs h-8 px-2.5 hover:bg-accent group/btn text-muted-foreground hover:text-primary"
                    )}
                  >
                    Aceder <ExternalLink className="ml-1 h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                  </a>
                  <div className="flex gap-1">
                    <ToolDialog tool={t} onDone={refresh} />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => remove(t.id, t.name)}
                    >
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
