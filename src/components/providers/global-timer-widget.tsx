"use client";

import { useState } from "react";
import { useTimer } from "@/components/providers/timer-provider";
import { Square, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useAlert } from "@/components/providers/confirm-provider";

export function GlobalTimerWidget() {
  const { activeLog, elapsedSeconds, isRunning, stop } = useTimer();
  const [modalOpen, setModalOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const alert = useAlert();

  if (!isRunning || !activeLog) return null;

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return [
      hrs.toString().padStart(2, "0"),
      mins.toString().padStart(2, "0"),
      secs.toString().padStart(2, "0"),
    ].join(":");
  };

  const handleStopClick = () => {
    setDescription(activeLog.description || "");
    setModalOpen(true);
  };

  const handleConfirmStop = async () => {
    setIsSaving(true);
    try {
      await stop(description);
      setModalOpen(false);
      setDescription("");
    } catch (error) {
      alert({
        title: "Erro de Cronômetro",
        description: "Erro ao parar o cronômetro: " + (error instanceof Error ? error.message : "Erro desconhecido")
      });
    } finally {
      setIsSaving(false);
    }
  };

  const hourlyRate = activeLog.project.hourlyRate ?? 0;
  const estimatedEarned = (elapsedSeconds / 3600) * hourlyRate;

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-4 rounded-xl border border-primary/20 bg-background/95 p-3.5 shadow-xl backdrop-blur-md animate-in slide-in-from-bottom-5 duration-300 print:hidden">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3" style={{ backgroundColor: activeLog.project.color }} />
          </span>
          <div className="flex flex-col min-w-[120px] max-w-[180px]">
            <span className="text-xs font-semibold text-foreground truncate" title={activeLog.project.name}>
              {activeLog.project.name}
            </span>
            <span className="text-[10px] text-muted-foreground truncate">
              {activeLog.description || "Rastreador ativo"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 pl-3 border-l">
          <span className="font-mono text-sm font-bold text-foreground">
            {formatTime(elapsedSeconds)}
          </span>
          <Button
            size="icon"
            variant="destructive"
            className="h-8 w-8 rounded-lg"
            onClick={handleStopClick}
            title="Parar Timer"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </Button>
        </div>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Parar Sessão de Trabalho</DialogTitle>
            <DialogDescription>
              Insira a descrição do trabalho realizado para finalizar a contagem.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>O que foi desenvolvido nesta sessão?</Label>
              <Textarea
                placeholder="Ex: Correção de bugs, Reunião com cliente, Criação de layouts..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            
            {hourlyRate > 0 && (
              <div className="rounded-lg bg-muted/50 border p-3 text-sm space-y-1">
                <div className="flex justify-between text-muted-foreground text-xs">
                  <span>Tempo decorrido:</span>
                  <span className="font-medium text-foreground">{(elapsedSeconds / 3600).toFixed(2)}h ({formatTime(elapsedSeconds)})</span>
                </div>
                <div className="flex justify-between text-muted-foreground text-xs">
                  <span>Taxa horária:</span>
                  <span className="font-medium text-foreground">R$ {hourlyRate.toFixed(2)}/h</span>
                </div>
                <div className="flex justify-between border-t pt-2 mt-2 font-semibold text-foreground">
                  <span>Ganhos Estimados:</span>
                  <span className="text-primary">R$ {estimatedEarned.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmStop}
              disabled={isSaving}
              className="gap-2"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirmar e Gravar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
