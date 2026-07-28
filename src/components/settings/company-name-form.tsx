"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CompanyNameForm({ initialValue, initialLogo }: { initialValue: string; initialLogo?: string }) {
  const [value, setValue] = useState(initialValue);
  const [logoUrl, setLogoUrl] = useState(initialLogo || "");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setSuccess(false);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro no upload.");
      }
      setLogoUrl(data.url);
    } catch (err: any) {
      setError("Falha no upload do logo: " + err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // 1. Guardar nome da empresa
      const resName = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "companyName", value }),
      });
      if (!resName.ok) throw new Error("Erro ao guardar o nome da empresa.");

      // 2. Guardar logotipo
      const resLogo = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "companyLogo", value: logoUrl }),
      });
      if (!resLogo.ok) throw new Error("Erro ao guardar o logotipo.");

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
        <Label htmlFor="companyName">Nome da Empresa</Label>
        <Input
          id="companyName"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ex: KDG Labs"
          required
          className="max-w-xs"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="companyLogo">Logótipo da Empresa</Label>
        <div className="flex items-center gap-4">
          {logoUrl ? (
            <div className="relative h-16 w-16 rounded-lg border overflow-hidden bg-muted flex items-center justify-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt="Logo" className="h-full w-full object-contain bg-white" />
              <button
                type="button"
                onClick={() => setLogoUrl("")}
                className="absolute top-1 right-1 bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-full p-1 text-[10px] h-4 w-4 flex items-center justify-center shadow font-bold"
                title="Remover logotipo"
              >
                ×
              </button>
            </div>
          ) : (
            <div className="h-16 w-16 rounded-lg border border-dashed flex items-center justify-center text-muted-foreground bg-muted/20 text-xs shrink-0 select-none">
              Sem Logo
            </div>
          )}
          <div className="space-y-1">
            <Input
              id="companyLogo"
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              disabled={uploading || loading}
              className="max-w-xs text-xs cursor-pointer"
            />
            {uploading && <p className="text-[10px] text-muted-foreground animate-pulse">A carregar imagem...</p>}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button type="submit" size="sm" disabled={loading || uploading}>
          {loading ? "A guardar..." : "Guardar"}
        </Button>
        {success && <p className="text-xs text-emerald-500 font-medium">Guardado com sucesso!</p>}
        {error && <p className="text-xs text-destructive font-medium">{error}</p>}
      </div>
    </form>
  );
}
