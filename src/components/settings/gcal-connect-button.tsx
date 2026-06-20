"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/providers/confirm-provider";

export function GCalConnectButton({ connected }: { connected: boolean }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const confirm = useConfirm();

  async function handleDisconnect() {
    const ok = await confirm({
      title: "Desconectar Google Calendar?",
      description: "Tem a certeza que deseja desconectar o Google Calendar? Isso desativará as sincronizações nos projetos.",
      confirmText: "Desconectar",
      variant: "destructive",
    });
    if (!ok) return;
    setLoading(true);
    const res = await fetch("/api/gcal/disconnect", { method: "POST" });
    setLoading(false);
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant={connected ? "outline" : "default"}
        size="sm"
        disabled={loading}
        onClick={() => signIn("google", { callbackUrl: "/dashboard/settings" })}
      >
        {connected ? "Reconectar Google Calendar" : "Conectar Google Calendar"}
      </Button>

      {connected && (
        <Button
          variant="destructive"
          size="sm"
          disabled={loading}
          onClick={handleDisconnect}
        >
          {loading ? "A desconectar..." : "Desconectar"}
        </Button>
      )}
    </div>
  );
}
