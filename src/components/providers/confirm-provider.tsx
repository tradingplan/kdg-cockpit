"use client";

import React, { createContext, useContext, useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ConfirmOptions {
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "destructive";
}

interface AlertOptions {
  title: string;
  description: string;
  buttonText?: string;
}

interface ConfirmContextType {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  alert: (options: AlertOptions) => Promise<void>;
}

const ConfirmContext = createContext<ConfirmContextType | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"confirm" | "alert">("confirm");
  const [options, setOptions] = useState<ConfirmOptions>({ title: "", description: "" });
  const resolveRef = useRef<((value?: any) => void) | null>(null);

  const confirm = (opts: ConfirmOptions) => {
    setType("confirm");
    setOptions(opts);
    setOpen(true);
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
    });
  };

  const alertMethod = (opts: AlertOptions) => {
    setType("alert");
    setOptions({
      title: opts.title,
      description: opts.description,
      confirmText: opts.buttonText || "OK",
      cancelText: "",
    });
    setOpen(true);
    return new Promise<void>((resolve) => {
      resolveRef.current = () => resolve();
    });
  };

  const handleCancel = () => {
    setOpen(false);
    if (resolveRef.current) {
      if (type === "confirm") {
        resolveRef.current(false);
      } else {
        resolveRef.current();
      }
      resolveRef.current = null;
    }
  };

  const handleConfirm = () => {
    setOpen(false);
    if (resolveRef.current) {
      if (type === "confirm") {
        resolveRef.current(true);
      } else {
        resolveRef.current();
      }
      resolveRef.current = null;
    }
  };

  return (
    <ConfirmContext.Provider value={{ confirm, alert: alertMethod }}>
      {children}
      <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen) handleCancel();
      }}>
        <DialogContent className="max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-foreground">{options.title}</DialogTitle>
            <DialogDescription className="pt-1.5 text-muted-foreground">
              {options.description}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            {type === "confirm" && (
              <Button variant="outline" onClick={handleCancel} className="cursor-pointer">
                {options.cancelText || "Cancelar"}
              </Button>
            )}
            <Button
              variant={options.variant === "destructive" ? "destructive" : "default"}
              onClick={handleConfirm}
              className="cursor-pointer"
            >
              {options.confirmText || (type === "confirm" ? "Confirmar" : "OK")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error("useConfirm must be used within a ConfirmProvider");
  }
  return context.confirm;
}

export function useAlert() {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error("useAlert must be used within a ConfirmProvider");
  }
  return context.alert;
}
