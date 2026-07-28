"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, BookOpen, ChevronRight, HelpCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ArticleItem {
  slug: string;
  title: string;
}

interface ActiveArticle {
  slug: string;
  title: string;
  content: string;
  html: string;
}

interface Props {
  articles: ArticleItem[];
  activeArticle: ActiveArticle | null;
}

export function HelpClient({ articles, activeArticle }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);

  const handleArticleClick = (slug: string) => {
    if (slug === activeArticle?.slug) return;
    setLoadingSlug(slug);
    router.push(`/dashboard/ajuda?article=${encodeURIComponent(slug)}`);
    // Reset loading state after transition
    setTimeout(() => setLoadingSlug(null), 800);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="border-b border-border/40 pb-5">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-foreground">
          <HelpCircle className="h-7 w-7 text-primary" /> Central de Ajuda
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Base de conhecimento e guias de suporte para a gestão do seu Cockpit.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Side: Navigation Links */}
        <div className="lg:col-span-1 space-y-2">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-3">
            Tópicos
          </h2>
          {articles.length === 0 ? (
            <p className="text-xs text-muted-foreground px-3">Nenhum artigo encontrado.</p>
          ) : (
            <div className="space-y-1.5">
              {articles.map((art) => {
                const isActive = activeArticle?.slug === art.slug;
                const isLoading = loadingSlug === art.slug;

                return (
                  <button
                    key={art.slug}
                    onClick={() => handleArticleClick(art.slug)}
                    disabled={isLoading}
                    className={cn(
                      "w-full flex items-center justify-between text-left px-3.5 py-2.5 rounded-xl text-xs md:text-sm font-medium transition-all group border border-transparent",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/10"
                        : "hover:bg-muted/50 hover:border-border/30 text-foreground/80 hover:text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className={cn("h-4 w-4 shrink-0", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary")} />
                      <span className="truncate">{art.title}</span>
                    </div>
                    <ChevronRight className={cn("h-3.5 w-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Article Reader */}
        <div className="lg:col-span-3">
          <Card className="border border-border/60 shadow-sm rounded-2xl overflow-hidden bg-card">
            <CardContent className="p-6 md:p-8">
              {activeArticle ? (
                <div className="space-y-6">
                  <div className="border-b border-border/40 pb-4">
                    <div className="flex items-center gap-1.5 text-xs text-primary font-semibold mb-1">
                      <BookOpen className="h-3.5 w-3.5" /> Artigo de Suporte
                    </div>
                    <h2 className="text-xl md:text-2xl font-black text-foreground">
                      {activeArticle.title}
                    </h2>
                  </div>

                  {/* Rendered HTML from Markdown */}
                  <article
                    className="prose prose-sm dark:prose-invert max-w-none text-foreground/80"
                    dangerouslySetInnerHTML={{ __html: activeArticle.html }}
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground">
                  <BookOpen className="h-12 w-12 text-muted-foreground/30 mb-3" />
                  <h3 className="font-semibold text-foreground text-sm">Selecione um artigo</h3>
                  <p className="text-xs mt-1">Escolha um dos tópicos à esquerda para ler as instruções de ajuda.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
