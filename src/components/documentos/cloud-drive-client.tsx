"use client";

import React, { useState } from "react";
import {
  BookOpen,
  ExternalLink,
  Plus,
  Trash2,
  FolderGit,
  Cloud,
  FolderOpen,
  Folder,
  Link2,
  HardDrive
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useConfirm, useAlert } from "@/components/providers/confirm-provider";

interface SystemLink {
  id: string;
  label: string;
  url: string;
  category: string;
  createdAt: string | Date;
}

interface Props {
  initialLinks: SystemLink[];
  driveVaultFolderId: string | null;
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

export function CloudDriveClient({ initialLinks, driveVaultFolderId }: Props) {
  const [links, setLinks] = useState<SystemLink[]>(initialLinks);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState<"cloud" | "repository">("cloud");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const confirm = useConfirm();
  const alert = useAlert();

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label || !url) {
      setErrorMessage("Por favor, preencha todos os campos.");
      return;
    }
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/cloud-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, url, category }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Erro ao criar atalho");
      }

      const newLink = await res.json();
      setLinks([...links, newLink]);
      setLabel("");
      setUrl("");
      setCategory("cloud");
      setIsAddOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteLink = async (id: string, linkLabel: string) => {
    const ok = await confirm({
      title: "Excluir Atalho?",
      description: `Tem certeza que deseja excluir o atalho "${linkLabel}"?`,
      confirmText: "Excluir",
      cancelText: "Cancelar",
      variant: "destructive",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/cloud-links/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Erro ao excluir atalho");
      setLinks(links.filter((l) => l.id !== id));
    } catch (err: any) {
      alert({
        title: "Erro de Exclusão",
        description: err.message
      });
    }
  };

  const cloudLinks = links.filter((l) => l.category === "cloud");
  const repoLinks = links.filter((l) => l.category === "repository");
  const driveLink = driveVaultFolderId ? `https://drive.google.com/drive/folders/${driveVaultFolderId}` : null;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2 text-foreground">
          <BookOpen className="h-8 w-8 text-primary" /> Cloud Drive
        </h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          Documentos e arquivos organizados por pasta no Cloud Drive (Google Drive, OneDrive, Dropbox, etc.) e repositórios.
        </p>
      </div>

      {/* Mockup Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">

        {/* Left Column: Cloud Drive links */}
        <Card className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm flex flex-col min-h-[350px]">
          <div className="p-4 border-b border-border/40 bg-muted/20">
            <h2 className="font-bold text-sm tracking-wide uppercase text-primary">Arquivos na Nuvem</h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">Dropbox, OneDrive, Google Drive, etc.</p>
          </div>
          <CardContent className="p-4 flex-1 flex flex-col justify-start gap-3">
            {cloudLinks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                <Cloud className="h-8 w-8 text-muted-foreground/30 mb-2" />
                <p className="text-xs">Nenhum serviço conectado.</p>
              </div>
            ) : (
              cloudLinks.map((link) => {
                const IconComponent = getLinkIcon(link.url, link.label);
                return (
                  <div key={link.id} className="group flex items-center justify-between p-3.5 rounded-xl border border-border/40 bg-muted/10 hover:bg-primary/5 transition-all shadow-sm">
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 min-w-0 pr-2 font-medium text-sm text-foreground hover:text-primary transition-colors truncate"
                    >
                      <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <IconComponent className="h-4 w-4" />
                      </div>
                      <span className="truncate">{link.label}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive h-7 w-7 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                      onClick={() => handleDeleteLink(link.id, link.label)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Center: Main Vault shortcut */}
        <Card className="border border-primary/20 bg-primary/5 flex flex-col justify-center items-center text-center p-8 relative overflow-hidden shadow-md min-h-[350px]">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/10 rounded-full blur-xl pointer-events-none" />

          <div className="h-16 w-16 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shadow-inner mb-4">
            <BookOpen className="h-8 w-8 animate-pulse" />
          </div>

          <h3 className="text-lg font-bold text-foreground mb-2">Documentos no Google Drive</h3>
          <p className="text-xs text-muted-foreground max-w-xs leading-relaxed mb-6">
            Contratos, propostas e outros arquivos são organizados por pasta de cliente lá.
          </p>

          {driveLink ? (
            <a
              href={driveLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm px-6 py-2.5 rounded-xl transition-all shadow-md hover:scale-[1.02]"
            >
              Abrir Vault no Drive <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <span className="text-xs text-muted-foreground italic bg-muted px-3 py-1.5 rounded-lg border border-border/40">
              Vault principal não configurado no .env
            </span>
          )}
        </Card>

        {/* Right Column: Repositories */}
        <Card className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm flex flex-col min-h-[350px]">
          <div className="p-4 border-b border-border/40 bg-muted/20">
            <h2 className="font-bold text-sm tracking-wide uppercase text-primary">Repositórios</h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">GitHub, GitLab, Bitbucket, etc.</p>
          </div>
          <CardContent className="p-4 flex-1 flex flex-col justify-start gap-3">
            {repoLinks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                <FolderGit className="h-8 w-8 text-muted-foreground/30 mb-2" />
                <p className="text-xs">Nenhum repositório conectado.</p>
              </div>
            ) : (
              repoLinks.map((link) => {
                const IconComponent = getLinkIcon(link.url, link.label);
                return (
                  <div key={link.id} className="group flex items-center justify-between p-3.5 rounded-xl border border-border/40 bg-muted/10 hover:bg-primary/5 transition-all shadow-sm">
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 min-w-0 pr-2 font-medium text-sm text-foreground hover:text-primary transition-colors truncate"
                    >
                      <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <IconComponent className="h-4 w-4" />
                      </div>
                      <span className="truncate">{link.label}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive h-7 w-7 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                      onClick={() => handleDeleteLink(link.id, link.label)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Button to add link */}
      <div className="flex justify-center mt-6">
        <Button onClick={() => setIsAddOpen(true)} className="gap-1.5 shadow-md py-5 px-6 rounded-xl hover:scale-[1.01] transition-transform">
          <Plus className="h-4 w-4" /> Adicionar Recurso
        </Button>
      </div>

      {/* Modal Dialog */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card border border-border/80 w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-border/40">
              <h3 className="font-semibold text-lg text-foreground">Adicionar Recurso</h3>
              <p className="text-xs text-muted-foreground mt-1">Conecte um novo serviço de arquivos ou repositório de código.</p>
            </div>
            <form onSubmit={handleAddLink}>
              <div className="p-6 space-y-4">
                {errorMessage && (
                  <div className="p-3 text-xs bg-destructive/10 text-destructive border border-destructive/20 rounded-lg">
                    {errorMessage}
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Nome do Serviço</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: OneDrive Pessoal, Meu GitHub, Dropbox Geral"
                    className="w-full text-sm bg-muted/50 border border-border/60 rounded-lg px-3 py-2 outline-none focus:border-primary transition-colors text-foreground"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Link / URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://..."
                    className="w-full text-sm bg-muted/50 border border-border/60 rounded-lg px-3 py-2 outline-none focus:border-primary transition-colors text-foreground"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Categoria</label>
                  <select
                    className="w-full text-sm bg-muted/50 border border-border/60 rounded-lg px-3 py-2 outline-none focus:border-primary transition-colors text-foreground"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                  >
                    <option value="cloud">Arquivos na Nuvem (OneDrive, Dropbox, etc.)</option>
                    <option value="repository">Repositório (GitHub, GitLab, etc.)</option>
                  </select>
                </div>
              </div>
              <div className="p-6 border-t border-border/40 bg-muted/20 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsAddOpen(false);
                    setErrorMessage("");
                  }}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isSubmitting ? "Conectando..." : "Conectar Serviço"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
