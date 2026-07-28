"use client";

import React, { useState, useEffect } from "react";
import { HardDrive, Cloud, ShieldCheck, RefreshCw, Unlink, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useConfirm, useAlert } from "@/components/providers/confirm-provider";

export function StorageSettings() {
  const [activeProvider, setActiveProvider] = useState<string | null>(null);
  const [localPath, setLocalPath] = useState("");
  const [connectedProviders, setConnectedProviders] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingLocal, setIsSavingLocal] = useState(false);

  const confirm = useConfirm();
  const alert = useAlert();

  const fetchConfig = async () => {
    try {
      const res = await fetch("/api/storage/config");
      if (!res.ok) throw new Error("Erro ao carregar configurações");
      const data = await res.json();
      setActiveProvider(data.activeProvider);
      setLocalPath(data.localPath || "");
      setConnectedProviders(data.connectedProviders || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleConnectProvider = (provider: string) => {
    window.location.href = `/api/storage/connect/${provider}`;
  };

  const handleDisconnect = async () => {
    const ok = await confirm({
      title: "Desconectar Armazenamento?",
      description: "Tem certeza que deseja desconectar o serviço de nuvem ativo? Toda a criação de novas pastas e sincronização de arquivos serão suspensas até que um novo serviço seja ativado.",
      confirmText: "Desconectar",
      cancelText: "Cancelar",
      variant: "destructive",
    });
    if (!ok) return;

    try {
      setIsLoading(true);
      const res = await fetch("/api/storage/disconnect", { method: "POST" });
      if (!res.ok) throw new Error("Erro ao desconectar");
      await fetchConfig();
      alert({
        title: "Sucesso",
        description: "Serviço de armazenamento desconectado com sucesso.",
      });
    } catch (err: any) {
      alert({
        title: "Erro",
        description: err.message || "Não foi possível desconectar o serviço.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveLocalPath = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localPath.trim()) return;

    setIsSavingLocal(true);
    try {
      const res = await fetch("/api/storage/config-local", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ localPath }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Erro ao salvar");
      }

      await fetchConfig();
      alert({
        title: "Sucesso",
        description: "Caminho da pasta local sincronizado com sucesso.",
      });
    } catch (err: any) {
      alert({
        title: "Erro",
        description: err.message,
      });
    } finally {
      setIsSavingLocal(false);
    }
  };

  const providersList = [
    {
      id: "google-drive",
      name: "Google Drive",
      description: "Utiliza a API oficial do Google Drive para armazenar e organizar pastas na nuvem do cliente.",
      icon: Cloud,
      color: "text-blue-500 bg-blue-500/10",
      requiresOAuth: true,
    },
    {
      id: "dropbox",
      name: "Dropbox",
      description: "Integração oficial com a API do Dropbox para sincronizar notas, contratos e briefing institucional.",
      icon: Cloud,
      color: "text-indigo-500 bg-indigo-500/10",
      requiresOAuth: true,
    },
    {
      id: "onedrive",
      name: "OneDrive / Microsoft Graph",
      description: "Utiliza a Microsoft Graph API para criar pastas e documentos no OneDrive institucional do cliente.",
      icon: Cloud,
      color: "text-sky-500 bg-sky-500/10",
      requiresOAuth: true,
    },
    {
      id: "local",
      name: "Local Synced Folder",
      description: "Escreve diretamente em uma pasta local do seu computador sincronizada pelo app da nuvem. Ideal para desenvolvimento.",
      icon: HardDrive,
      color: "text-emerald-500 bg-emerald-500/10",
      requiresOAuth: false,
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">Carregando configurações...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-medium">Serviço de Nuvem Ativo</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Selecione e conecte a nuvem institucional onde os arquivos e pastas dos clientes e projetos serão organizados.
          </p>
        </div>
        {activeProvider && (
          <Button variant="outline" size="sm" onClick={handleDisconnect} className="gap-1.5 text-destructive border-destructive/20 hover:bg-destructive/10 hover:text-destructive">
            <Unlink className="h-3.5 w-3.5" /> Desconectar {providersList.find(p => p.id === activeProvider)?.name}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {providersList.map((prov) => {
          const isActived = activeProvider === prov.id;
          const isConnected = connectedProviders.includes(prov.id);
          const Icon = prov.icon;

          return (
            <Card key={prov.id} className={`border transition-all flex flex-col justify-between ${isActived ? "border-primary/45 bg-primary/5 shadow-sm" : "border-border/60 hover:bg-muted/15"}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${prov.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  {isActived && (
                    <span className="text-[10px] bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-semibold uppercase flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Ativo
                    </span>
                  )}
                </div>
                <CardTitle className="text-sm font-semibold mt-3">{prov.name}</CardTitle>
                <CardDescription className="text-xs leading-relaxed mt-1">{prov.description}</CardDescription>
              </CardHeader>
              
              <CardContent className="pt-0 pb-4 flex justify-end">
                {prov.requiresOAuth ? (
                  isConnected ? (
                    <Button
                      variant={isActived ? "secondary" : "default"}
                      size="sm"
                      onClick={() => handleConnectProvider(prov.id)}
                      className="text-xs h-8 rounded-lg"
                    >
                      {isActived ? "Reautorizar" : "Ativar Conexão"}
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleConnectProvider(prov.id)}
                      className="text-xs h-8 rounded-lg border-primary/20 text-primary hover:bg-primary/5"
                    >
                      Conectar Conta
                    </Button>
                  )
                ) : (
                  <span className="text-xs text-muted-foreground italic flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Configuração manual abaixo
                  </span>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Local Path Form */}
      <Card className="border border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Configuração do Caminho Local (Local Synced Folder)</CardTitle>
          <CardDescription className="text-xs">
            Esta pasta local deve apontar para o diretório de sincronização no seu disco rígido (ex: pasta sincronizada pelo aplicativo Google Drive Desktop).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveLocalPath} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="local-path" className="text-xs">Caminho do Diretório Local</Label>
              <div className="flex gap-2">
                <Input
                  id="local-path"
                  placeholder="Ex: C:\Users\Nome\Google Drive ou /Users/Nome/Dropbox"
                  value={localPath}
                  onChange={(e) => setLocalPath(e.target.value)}
                  className="text-xs h-9 bg-muted/30"
                  required
                />
                <Button type="submit" disabled={isSavingLocal} className="h-9 px-4 text-xs font-semibold shrink-0">
                  {isSavingLocal ? "Salvando..." : "Ativar Local"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
