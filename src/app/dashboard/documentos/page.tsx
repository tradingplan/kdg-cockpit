import { BookOpen, ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function DocumentosPage() {
  const vaultFolderId = process.env.GOOGLE_DRIVE_VAULT_FOLDER_ID;
  const driveLink = vaultFolderId ? `https://drive.google.com/drive/folders/${vaultFolderId}` : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" /> Google Drive
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Documentos e arquivos organizados por pasta no Google Drive
        </p>
      </div>

      <div className="rounded-xl border border-border/60 bg-card p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[50vh]">
        <BookOpen className="h-10 w-10 text-muted-foreground/50" />
        {driveLink ? (
          <>
            <div>
              <p className="font-medium text-foreground">Os documentos do vault ficam no Google Drive</p>
              <p className="text-sm text-muted-foreground mt-1">
                Contratos, propostas e outros arquivos são organizados por pasta de cliente lá.
              </p>
            </div>
            <a
              href={driveLink}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "default", size: "sm" }), "gap-1.5 mt-2")}
            >
              Abrir vault no Google Drive <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            O vault do Google Drive não está configurado (variável <code className="text-xs bg-muted px-1 py-0.5 rounded">GOOGLE_DRIVE_VAULT_FOLDER_ID</code>).
          </p>
        )}
      </div>
    </div>
  );
}
