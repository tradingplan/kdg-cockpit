"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

type Status = { type: "success" | "error"; message: string } | null;

export function SyncVaultButton({ collapsed }: { collapsed?: boolean }) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  async function handleClick() {
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/obsidian/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: "error", message: data.error || "Erro ao sincronizar." });
        return;
      }
      const parts: string[] = [];
      if (data.filesCreated) parts.push(`${data.filesCreated} criado(s)`);
      if (data.filesUpdated) parts.push(`${data.filesUpdated} atualizado(s)`);
      if (data.foldersCreated) parts.push(`${data.foldersCreated} pasta(s) nova(s)`);
      if (data.promptsUpserted) parts.push(`${data.promptsUpserted} prompt(s) no banco`);
      if (parts.length === 0) parts.push("Já estava atualizado");

      if (data.errors?.length) {
        setStatus({
          type: "error",
          message: `${parts.join(", ")} — ${data.errors.length} erro(s): ${data.errors[0]}`,
        });
        return;
      }
      setStatus({ type: "success", message: parts.join(", ") });
    } catch {
      setStatus({ type: "error", message: "Erro ao sincronizar." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cn("flex flex-col", collapsed ? "items-center" : "items-stretch gap-1")}>
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        title={status?.message || "Sincronizar vault local com o Google Drive"}
        className={cn(
          "flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50",
          collapsed && "justify-center"
        )}
      >
        <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
        {!collapsed && <span>{loading ? "Sincronizando..." : "Sincronizar Vault"}</span>}
      </button>
      {!collapsed && status && (
        <p className={cn("text-[10px] leading-tight", status.type === "error" ? "text-destructive" : "text-muted-foreground")}>
          {status.message}
        </p>
      )}
    </div>
  );
}
