import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { GCalConnectButton } from "@/components/settings/gcal-connect-button";
import { Badge } from "@/components/ui/badge";
import { CompanyNameForm } from "@/components/settings/company-name-form";

export default async function SettingsPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const gcalAccount = userId
    ? await prisma.account.findFirst({
        where: { userId, provider: "google" },
        select: { access_token: true, scope: true },
      })
    : null;

  let companyName = "KDG Labs";
  try {
    const companyNameSetting = await prisma.systemSetting.findUnique({
      where: { key: "companyName" },
    });
    if (companyNameSetting?.value) {
      companyName = companyNameSetting.value;
    }
  } catch (err) {
    console.warn("Error fetching companyName from DB:", err);
  }

  const hasGcal = !!(gcalAccount?.access_token && gcalAccount?.scope?.includes("calendar"));
  const hasGDrive = !!(gcalAccount?.access_token && gcalAccount?.scope?.includes("drive"));


  return (
    <div className="space-y-8 max-w-lg">
      <h1 className="text-2xl font-bold">Configurações</h1>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Empresa</h2>
        <div className="rounded-lg border p-4">
          <CompanyNameForm initialValue={companyName} />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Conta</h2>
        <div className="rounded-lg border p-4 space-y-2">
          <div className="flex items-center gap-3">
            {session?.user?.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={session.user.image} alt="" className="h-10 w-10 rounded-full" />
            )}
            <div>
              <p className="font-medium text-sm">{session?.user?.name}</p>
              <p className="text-xs text-muted-foreground">{session?.user?.email}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Google (Calendar &amp; Drive)</h2>
        <div className="rounded-lg border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Sincronização com Google Calendar</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Permite criar e gerir eventos directamente no Google Calendar.
              </p>
            </div>
            <Badge variant={hasGcal ? "default" : "secondary"}>
              {hasGcal ? "Conectado" : "Desconectado"}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Documentos do Google Drive</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Permite ler e editar os documentos/prompts do vault direto do Google Drive.
              </p>
            </div>
            <Badge variant={hasGDrive ? "default" : "secondary"}>
              {hasGDrive ? "Conectado" : "Desconectado"}
            </Badge>
          </div>
          <GCalConnectButton connected={hasGcal || hasGDrive} />
        </div>
      </section>
    </div>
  );
}

