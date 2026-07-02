"use client";

import { useState } from "react";

interface Props {
  path: string;
  className?: string;
  children: React.ReactNode;
}

export function OpenPathButton({ path, className, children }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/obsidian/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Não foi possível abrir.");
      }
    } catch {
      setError("Não foi possível abrir.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={handleClick} disabled={loading} className={className}>
        {children}
      </button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
