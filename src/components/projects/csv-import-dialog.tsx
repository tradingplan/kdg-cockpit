"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2, Loader2, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface ParsedProject {
  name: string;
  slug?: string;
  description?: string;
  status?: string;
  color?: string;
  clientName?: string;
  paymentFreq?: string;
  paymentAmt?: number;
  paymentDay?: number;
}

export function CSVImportDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"upload" | "preview" | "success">("upload");
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<ParsedProject[]>([]);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const parseCSV = (text: string) => {
    const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
    if (lines.length === 0) {
      throw new Error("O ficheiro CSV está vazio.");
    }

    // Detect separator
    const headerLine = lines[0];
    const separator = headerLine.includes(";") ? ";" : ",";

    // Split headers and clean
    const rawHeaders = headerLine.split(separator).map((h) => h.trim().replace(/^["']|["']$/g, ""));
    const headers = rawHeaders.map((h) => h.toLowerCase());

    // Verify if name column exists
    const nameIndex = headers.findIndex((h) => h === "name" || h === "nome");
    if (nameIndex === -1) {
      throw new Error("O arquivo CSV precisa ter uma coluna identificada como 'Nome' ou 'Name'.");
    }

    const slugIndex = headers.findIndex((h) => h === "slug");
    const descIndex = headers.findIndex((h) => h === "description" || h === "descrição" || h === "descricao");
    const statusIndex = headers.findIndex((h) => h === "status");
    const colorIndex = headers.findIndex((h) => h === "color" || h === "cor");
    const clientIndex = headers.findIndex((h) => h === "clientname" || h === "cliente" || h === "nome_cliente");
    const freqIndex = headers.findIndex(
      (h) => h === "paymentfreq" || h === "frequência" || h === "frequencia" || h === "frequencia_pagamento"
    );
    const amtIndex = headers.findIndex(
      (h) => h === "paymentamt" || h === "valor" || h === "valor_pagamento" || h === "quantia"
    );
    const dayIndex = headers.findIndex((h) => h === "paymentday" || h === "dia" || h === "dia_pagamento");

    const parsedProjects: ParsedProject[] = [];

    for (let i = 1; i < lines.length; i++) {
      const currentLine = lines[i];

      // Parse fields considering quotes
      const values: string[] = [];
      let currentVal = "";
      let inQuotes = false;

      for (let charIndex = 0; charIndex < currentLine.length; charIndex++) {
        const char = currentLine[charIndex];
        if (char === '"' || char === "'") {
          inQuotes = !inQuotes;
        } else if (char === separator && !inQuotes) {
          values.push(currentVal.trim().replace(/^["']|["']$/g, ""));
          currentVal = "";
        } else {
          currentVal += char;
        }
      }
      values.push(currentVal.trim().replace(/^["']|["']$/g, ""));

      const name = values[nameIndex];
      if (!name) continue; // Skip lines without a name

      const project: ParsedProject = { name };

      if (slugIndex !== -1 && values[slugIndex]) {
        // Basic slug cleanup
        project.slug = values[slugIndex].toLowerCase().replace(/[^a-z0-9-]/g, "-");
      }
      if (descIndex !== -1 && values[descIndex]) {
        project.description = values[descIndex];
      }
      if (statusIndex !== -1 && values[statusIndex]) {
        const status = values[statusIndex].toLowerCase();
        project.status = ["active", "inactive", "archived"].includes(status) ? status : "active";
      }
      if (colorIndex !== -1 && values[colorIndex]) {
        const color = values[colorIndex];
        project.color = color.startsWith("#") ? color : `#${color}`;
      }
      if (clientIndex !== -1 && values[clientIndex]) {
        project.clientName = values[clientIndex];
      }
      if (freqIndex !== -1 && values[freqIndex]) {
        const freq = values[freqIndex].toLowerCase();
        project.paymentFreq = ["mensal", "quinzenal", "semanal", "anual", "pontual"].includes(freq) ? freq : undefined;
      }
      if (amtIndex !== -1 && values[amtIndex]) {
        const amt = parseFloat(values[amtIndex].replace(/[^\d.,]/g, "").replace(",", "."));
        if (!isNaN(amt)) {
          project.paymentAmt = amt;
        }
      }
      if (dayIndex !== -1 && values[dayIndex]) {
        const day = parseInt(values[dayIndex].replace(/[^\d]/g, ""), 10);
        if (!isNaN(day) && day >= 1 && day <= 31) {
          project.paymentDay = day;
        }
      }

      parsedProjects.push(project);
    }

    if (parsedProjects.length === 0) {
      throw new Error("Nenhum projeto válido foi encontrado abaixo do cabeçalho.");
    }

    setProjects(parsedProjects);
    setStep("preview");
  };

  const handleFile = (file: File) => {
    setError(null);
    if (!file.name.endsWith(".csv")) {
      setError("Por favor, selecione apenas arquivos no formato CSV (.csv).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        parseCSV(text);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao processar o ficheiro CSV.");
      }
    };
    reader.onerror = () => {
      setError("Erro ao ler o ficheiro.");
    };
    reader.readAsText(file, "UTF-8");
  };

  const handleConfirmImport = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(projects),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Falha na importação de projetos.");
      }

      setStep("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro ao importar.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    // Reset state on close
    setTimeout(() => {
      setStep("upload");
      setProjects([]);
      setError(null);
    }, 300);
    router.refresh();
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="cursor-pointer flex items-center gap-1.5"
      >
        <FileSpreadsheet className="h-4 w-4" />
        Importar CSV
      </Button>

      <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen) handleClose();
      }}>
        <DialogContent className={step === "preview" ? "max-w-3xl" : "max-w-md"}>
          <DialogHeader>
            <DialogTitle>Importar Projetos via CSV</DialogTitle>
            <DialogDescription>
              {step === "upload" && "Envie um ficheiro CSV para cadastrar múltiplos projetos rapidamente."}
              {step === "preview" && "Verifique os dados extraídos do CSV antes de concluir o cadastro."}
              {step === "success" && "Importação de projetos concluída com sucesso."}
            </DialogDescription>
          </DialogHeader>

          {/* STEP 1: UPLOAD ZONE */}
          {step === "upload" && (
            <div className="space-y-4">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors ${
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50 hover:bg-muted/50"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".csv"
                  className="hidden"
                />
                <div className="p-3 bg-muted rounded-full text-muted-foreground group-hover:text-primary transition-colors">
                  <Upload className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Clique para fazer upload ou arraste o ficheiro
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Apenas ficheiros CSV (.csv) com colunas delimitadas por `,` ou `;`
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg border border-destructive/20 bg-destructive/10 text-destructive text-xs flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="rounded-xl border p-4 bg-muted/20 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Cabeçalhos de colunas suportados:
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Badge variant="outline">Nome / Nome (obrigatório)</Badge>
                  <Badge variant="outline">Slug</Badge>
                  <Badge variant="outline">Cliente / ClienteName</Badge>
                  <Badge variant="outline">Descrição / Description</Badge>
                  <Badge variant="outline">Status (active / inactive / archived)</Badge>
                  <Badge variant="outline">Cor / Color</Badge>
                  <Badge variant="outline">Frequencia / PaymentFreq</Badge>
                  <Badge variant="outline">Valor / PaymentAmt</Badge>
                  <Badge variant="outline">Dia / PaymentDay</Badge>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PREVIEW TABLE */}
          {step === "preview" && (
            <div className="space-y-4">
              <div className="max-h-[300px] overflow-y-auto border rounded-xl bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Slug</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Frequência</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Dia</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {projects.slice(0, 5).map((project, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium text-foreground">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: project.color || "#6366f1" }}
                            />
                            {project.name}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{project.slug || "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{project.clientName || "—"}</TableCell>
                        <TableCell className="text-muted-foreground capitalize">{project.paymentFreq || "—"}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {project.paymentAmt !== undefined ? `R$ ${project.paymentAmt.toFixed(2)}` : "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{project.paymentDay || "—"}</TableCell>
                        <TableCell className="text-muted-foreground capitalize">{project.status || "active"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {projects.length > 5 && (
                <p className="text-xs text-muted-foreground text-center">
                  A mostrar as primeiras 5 de {projects.length} linhas encontradas.
                </p>
              )}

              {error && (
                <div className="p-3 rounded-lg border border-destructive/20 bg-destructive/10 text-destructive text-xs flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex justify-between items-center gap-2 pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setStep("upload")}
                  className="cursor-pointer flex items-center gap-1"
                  disabled={loading}
                >
                  <ArrowLeft className="h-4 w-4" /> Voltar
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleClose} disabled={loading}>
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleConfirmImport}
                    disabled={loading}
                    className="cursor-pointer flex items-center gap-1.5"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> A importar...
                      </>
                    ) : (
                      `Importar ${projects.length} projetos`
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: SUCCESS BLOCK */}
          {step === "success" && (
            <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
              <div className="p-3 bg-green-500/10 rounded-full text-green-600 animate-bounce">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-bold text-foreground">Importação Concluída!</p>
                <p className="text-sm text-muted-foreground">
                  {projects.length} {projects.length === 1 ? "projeto foi cadastrado" : "projetos foram cadastrados"}{" "}
                  com sucesso no cockpit.
                </p>
              </div>
              <Button size="sm" onClick={handleClose} className="w-full mt-2 cursor-pointer">
                Concluir
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
