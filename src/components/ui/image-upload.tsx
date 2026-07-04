"use client";

import React, { useState, useRef } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAlert } from "@/components/providers/confirm-provider";


interface ImageUploadProps {
  value?: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  disabled?: boolean;
}

export function ImageUpload({ value, onChange, label, disabled }: ImageUploadProps) {
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const alert = useAlert();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Basic file validation
    if (!file.type.startsWith("image/")) {
      alert({ title: "Arquivo Inválido", description: "Por favor, selecione um arquivo de imagem." });
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Falha ao enviar arquivo.");
      }

      const data = await res.json();
      onChange(data.url);
    } catch (error: any) {
      console.error("Upload error:", error);
      alert({ title: "Erro de Upload", description: "Erro ao fazer upload da imagem: " + error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    onChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      {label && <label className="text-xs font-semibold text-foreground">{label}</label>}
      <div className="flex items-center gap-4">
        {value ? (
          <div className="relative h-20 w-20 rounded-xl overflow-hidden border bg-muted flex items-center justify-center shrink-0 shadow-sm">
            <img src={value} alt="Preview" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-1 right-1 p-1 bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-full shadow-md transition-colors"
              disabled={disabled}
              title="Remover imagem"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div
            onClick={() => !disabled && fileInputRef.current?.click()}
            className={`h-20 w-20 rounded-xl border border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors shrink-0 ${
              disabled ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {loading ? (
              <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
            ) : (
              <>
                <Upload className="h-5 w-5 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground mt-1">Upload</span>
              </>
            )}
          </div>
        )}

        <div className="flex-1 text-left">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
            disabled={disabled || loading}
          />
          <p className="text-xs text-muted-foreground">
            Selecione uma imagem (PNG, JPG, SVG, etc.). Limite recomendado: 2MB.
          </p>
          {!value && !loading && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              className="mt-2 h-8 text-[11px] font-medium"
            >
              Selecionar Arquivo
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
