"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Printer, Filter } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type InvoiceLog = {
  id: string;
  description: string | null;
  startTime: string;
  endTime: string;
  durationSec: number;
  hourlyRate: number;
  status: string;
};

type InvoiceViewProps = {
  companyName: string;
  companyLogo?: string;
  project: {
    name: string;
    slug: string;
    description: string | null;
    hourlyRate: number | null;
  };
  client: {
    name: string;
    document: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
  } | null;
  logs: InvoiceLog[];
  initialScope: "pending" | "all" | "billed";
  initialFrom: string;
  initialTo: string;
};

function formatDuration(seconds: number) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  return `${mins}m`;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

const SCOPE_LABELS: Record<"pending" | "all" | "billed", string> = {
  pending: "Horas em aberto (a cobrar)",
  all: "Todas as sessões registradas",
  billed: "Horas já faturadas",
};

export function InvoiceView({
  companyName,
  companyLogo,
  project,
  client,
  logs,
  initialScope,
  initialFrom,
  initialTo,
}: InvoiceViewProps) {
  const router = useRouter();
  const [scope, setScope] = useState<"pending" | "all" | "billed">(initialScope);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [paymentInstructions, setPaymentInstructions] = useState("");

  const applyFilters = (nextScope: "pending" | "all" | "billed", nextFrom: string, nextTo: string) => {
    const params = new URLSearchParams();
    params.set("scope", nextScope);
    if (nextFrom) params.set("from", nextFrom);
    if (nextTo) params.set("to", nextTo);
    router.push(`/dashboard/projects/${project.slug}/invoice?${params.toString()}`);
  };

  const totalSeconds = logs.reduce((acc, l) => acc + l.durationSec, 0);
  const totalHours = totalSeconds / 3600;
  const totalAmount = logs.reduce((acc, l) => acc + (l.durationSec / 3600) * l.hourlyRate, 0);

  const now = new Date();
  const issueDateStr = now.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const invoiceCode = `FAT-${project.slug.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6)}-${now.getFullYear()}${String(
    now.getMonth() + 1
  ).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      {/* Toolbar (oculta na impressão) */}
      <div className="print:hidden rounded-xl border bg-card p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href={`/dashboard/projects/${project.slug}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Voltar ao Projeto
            </Link>
            <div>
              <h1 className="text-base font-semibold">Pré-visualização da Fatura (A4)</h1>
              <p className="text-xs text-muted-foreground">
                Configure o escopo e clique em Imprimir / Salvar PDF para enviar ao cliente.
              </p>
            </div>
          </div>

          <Button onClick={() => window.print()} size="sm">
            <Printer className="h-4 w-4 mr-1.5" />
            Imprimir / Salvar PDF
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t items-end">
          <div className="space-y-1">
            <Label className="text-xs">Escopo das horas</Label>
            <select
              value={scope}
              onChange={(e) => {
                const val = e.target.value as "pending" | "all" | "billed";
                setScope(val);
                applyFilters(val, from, to);
              }}
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="pending">Apenas em aberto (Pendente)</option>
              <option value="all">Todas as sessões</option>
              <option value="billed">Apenas já faturadas</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">De</Label>
            <Input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-9"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Até</Label>
            <Input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-9"
            />
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => applyFilters(scope, from, to)}
            >
              <Filter className="h-3.5 w-3.5 mr-1.5" />
              Filtrar Datas
            </Button>
            {(from || to) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9"
                onClick={() => {
                  setFrom("");
                  setTo("");
                  applyFilters(scope, "", "");
                }}
              >
                Limpar
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Observações / Dados para pagamento (opcional, aparece no rodapé do PDF)</Label>
          <Textarea
            value={paymentInstructions}
            onChange={(e) => setPaymentInstructions(e.target.value)}
            placeholder="Ex: Chave PIX: 00.000.000/0001-00 | Banco X - Ag 0001 CC 12345-6 | Vencimento em 5 dias úteis."
            rows={2}
          />
        </div>
      </div>

      {/* Folha A4 da Fatura */}
      <div className="mx-auto max-w-[210mm] rounded-xl border bg-white text-slate-900 p-8 sm:p-10 shadow-sm print:shadow-none print:border-0 print:p-0 print:max-w-none print:rounded-none">
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-3">
            {companyLogo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={companyLogo}
                alt={companyName}
                className="h-10 w-10 object-contain rounded"
              />
            )}
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">{companyName}</h2>
              <p className="text-xs text-slate-500">Relatório de Horas &amp; Fatura de Serviços</p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Fatura / Demonstrativo</p>
            <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5">{invoiceCode}</p>
            <p className="text-xs text-slate-500 mt-0.5">Emissão: {issueDateStr}</p>
          </div>
        </div>

        {/* Dados do Cliente e Projeto */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-sm">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Cliente</p>
            {client ? (
              <>
                <p className="font-semibold text-slate-900">{client.name}</p>
                {client.document && <p className="text-xs text-slate-600">CPF/CNPJ: {client.document}</p>}
                {client.email && <p className="text-xs text-slate-600">{client.email}</p>}
                {client.phone && <p className="text-xs text-slate-600">{client.phone}</p>}
                {client.address && <p className="text-xs text-slate-600">{client.address}</p>}
              </>
            ) : (
              <p className="text-xs text-slate-500">Não informado</p>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Projeto</p>
            <p className="font-semibold text-slate-900">{project.name}</p>
            {project.description && (
              <p className="text-xs text-slate-600 leading-relaxed">{project.description}</p>
            )}
            <p className="text-xs text-slate-500 pt-1">
              Escopo: <span className="font-medium text-slate-700">{SCOPE_LABELS[scope]}</span>
              {(from || to) && (
                <span>
                  {" "}
                  ({from ? formatDate(from + "T00:00:00") : "início"} até{" "}
                  {to ? formatDate(to + "T00:00:00") : "hoje"})
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Resumo Financeiro */}
        <div className="grid grid-cols-3 gap-4 py-6 border-b border-slate-200">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Total de Horas</p>
            <p className="text-lg font-bold text-slate-900 mt-1">
              {totalHours.toFixed(2)}h{" "}
              <span className="text-xs font-normal text-slate-500">({formatDuration(totalSeconds)})</span>
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Taxa Base</p>
            <p className="text-lg font-bold text-slate-900 mt-1">
              {project.hourlyRate ? `${formatCurrency(project.hourlyRate)}/h` : "Por sessão"}
            </p>
          </div>

          <div className="rounded-lg border border-slate-900/15 bg-slate-900 text-white p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">Valor Total</p>
            <p className="text-lg font-bold mt-1">{formatCurrency(totalAmount)}</p>
          </div>
        </div>

        {/* Tabela de Tarefas / Sessões */}
        <div className="py-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Detalhamento de Tarefas / Sessões ({logs.length})
          </h3>

          {logs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
              Nenhuma sessão encontrada para o filtro selecionado.
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 pr-3">Data</th>
                  <th className="py-2.5 px-3">Horário</th>
                  <th className="py-2.5 px-3">Descrição</th>
                  <th className="py-2.5 px-3 text-right">Duração</th>
                  <th className="py-2.5 pl-3 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {logs.map((log) => {
                  const value = (log.durationSec / 3600) * log.hourlyRate;
                  return (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-3 whitespace-nowrap font-medium text-slate-800">
                        {formatDate(log.startTime)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-slate-500 font-mono">
                        {formatTime(log.startTime)} – {formatTime(log.endTime)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800">
                        {log.description || <span className="italic text-slate-400">Atividade sem descrição</span>}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap font-mono text-slate-700">
                        {formatDuration(log.durationSec)}
                      </td>
                      <td className="py-2.5 pl-3 text-right whitespace-nowrap font-semibold text-slate-900">
                        {formatCurrency(value)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="py-3 px-3 text-right uppercase text-[11px] tracking-wider text-slate-600">
                    Total ({logs.length} {logs.length === 1 ? "sessão" : "sessões"})
                  </td>
                  <td className="py-3 px-3 text-right font-mono">{formatDuration(totalSeconds)}</td>
                  <td className="py-3 pl-3 text-right text-sm">{formatCurrency(totalAmount)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        {/* Observações / Dados de Pagamento */}
        {paymentInstructions.trim() && (
          <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 whitespace-pre-line">
            <p className="font-semibold uppercase tracking-wider text-[10px] text-slate-500 mb-1">
              Observações / Dados para Pagamento
            </p>
            {paymentInstructions}
          </div>
        )}

        {/* Rodapé */}
        <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-400">
          <span>{companyName}</span>
          <span>Documento gerado em {issueDateStr}</span>
        </div>
      </div>
    </div>
  );
}
