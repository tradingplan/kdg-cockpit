"use client";

import { useEffect, useId, useRef } from "react";
import mermaid from "mermaid";

const chart = `flowchart TD
    A[Clientes] --> B[Projetos]
    A --> J[Credenciais]
    B --> J[Credenciais]
    B --> C[Links Úteis]
    B --> D[Pagamentos]
    B --> E[Prompts]
    B --> F[Documentos]
    B --> G[Calendário]
    H[Pessoas] --> A
    A --> I[Visão Geral]
  `;

export function OverviewFlowchart() {
  const id = useId().replace(/:/g, "");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;

    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "loose",
      theme: "neutral",
      themeVariables: {
        fontFamily: "Inter, sans-serif",
      },
    });

    // Unique per effect run (not just per component instance) so two
    // overlapping renders — e.g. React Strict Mode's double-invoke in dev —
    // never race on the same internal Mermaid DOM id.
    const renderId = `diagram-${id}-${Date.now()}`;

    mermaid
      .render(renderId, chart)
      .then(({ svg }) => {
        if (!cancelled) container.innerHTML = svg;
      })
      .catch((err) => {
        if (!cancelled) {
          container.innerHTML = `<div class="text-sm text-destructive">Erro ao gerar diagrama: ${String(err.message)}</div>`;
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className="rounded-xl border border-border/60 bg-card p-4">
      <div className="mb-3">
        <h2 className="text-base font-semibold">Mapa da operação</h2>
        <p className="text-sm text-muted-foreground">
          Veja como clientes, projetos, pessoas e entregas se conectam no cockpit.
        </p>
      </div>
      <div ref={containerRef} className="overflow-x-auto" />
    </div>
  );
}
