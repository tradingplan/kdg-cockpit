"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CompanyNameForm({ initialValue }: { initialValue: string }) {
  const [value, setValue] = useState(initialValue);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "companyName", value }),
      });
      if (!res.ok) throw new Error("Erro ao guardar as definições.");

      setSuccess(true);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="companyName">Nome da Empresa (Logo)</Label>
        <Input
          id="companyName"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ex: KDG Labs"
          required
          className="max-w-xs"
        />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={loading}>
          {loading ? "A guardar..." : "Guardar"}
        </Button>
        {success && <p className="text-xs text-emerald-500 font-medium">Guardado com sucesso!</p>}
        {error && <p className="text-xs text-destructive font-medium">{error}</p>}
      </div>
    </form>
  );
}
