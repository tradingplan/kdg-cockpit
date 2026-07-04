"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type ActiveTimeLog = {
  id: string;
  projectId: string;
  description: string | null;
  startTime: string;
  endTime: string | null;
  durationSec: number | null;
  hourlyRate: number | null;
  status: string;
  project: {
    id: string;
    name: string;
    color: string;
    hourlyRate: number | null;
  };
};

type TimerContextType = {
  activeLog: ActiveTimeLog | null;
  elapsedSeconds: number;
  isRunning: boolean;
  loading: boolean;
  start: (projectId: string, description?: string) => Promise<ActiveTimeLog>;
  stop: (description?: string) => Promise<ActiveTimeLog>;
  refresh: () => Promise<void>;
};

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [activeLog, setActiveLog] = useState<ActiveTimeLog | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [loading, setLoading] = useState(true);

  // Busca inicial do timer ativo
  const refresh = async () => {
    try {
      const res = await fetch("/api/time-logs/active");
      if (res.status === 204) {
        setActiveLog(null);
      } else if (res.ok) {
        const data = await res.json();
        setActiveLog(data);
      } else {
        setActiveLog(null);
      }
    } catch (error) {
      console.error("Erro ao buscar timer ativo:", error);
      setActiveLog(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, []);

  // Intervalo local para incrementar e calcular o tempo real decorrido
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (activeLog) {
      const startTime = new Date(activeLog.startTime).getTime();
      
      const updateElapsed = () => {
        const now = Date.now();
        const diff = Math.max(0, Math.floor((now - startTime) / 1000));
        setElapsedSeconds(diff);
      };
      
      updateElapsed();
      interval = setInterval(updateElapsed, 1000);
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setElapsedSeconds(0);
    }
    
    return () => clearInterval(interval);
  }, [activeLog]);

  // Iniciar timer
  const start = async (projectId: string, description?: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/time-logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startTime: new Date().toISOString(),
          description: description || null,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao iniciar o timer");
      }

      const data = await res.json();
      setActiveLog(data);
      return data;
    } catch (error) {
      console.error("Erro ao iniciar o timer:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Parar timer
  const stop = async (description?: string) => {
    if (!activeLog) {
      throw new Error("Nenhum timer ativo rodando");
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${activeLog.projectId}/time-logs/${activeLog.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endTime: new Date().toISOString(),
          description: description !== undefined ? description : activeLog.description,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Erro ao parar o timer");
      }

      const data = await res.json();
      setActiveLog(null);
      setElapsedSeconds(0);
      return data;
    } catch (error) {
      console.error("Erro ao parar o timer:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return (
    <TimerContext.Provider
      value={{
        activeLog,
        elapsedSeconds,
        isRunning: !!activeLog,
        loading,
        start,
        stop,
        refresh,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (context === undefined) {
    throw new Error("useTimer deve ser usado dentro de um TimerProvider");
  }
  return context;
}
