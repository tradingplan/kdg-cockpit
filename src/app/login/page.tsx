import { signIn } from "@/lib/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { prisma } from "@/lib/db";
import { PublicFooter } from "@/components/public-footer";


interface PageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const { error } = await searchParams;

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

  let errorMessage = "";

  if (error === "CredentialsSignin") {
    errorMessage = "E-mail ou senha incorretos.";
  } else if (error === "AccessDenied") {
    errorMessage = "Acesso negado. Apenas o e-mail autorizado pode acessar.";
  } else if (error) {
    errorMessage = "Erro ao realizar login. Tente novamente.";
  }

  async function handleCredentialsLogin(formData: FormData) {
    "use server";
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      await signIn("credentials", {
        email,
        password,
        redirectTo: "/dashboard",
      });
    } catch (error) {
      if (error instanceof AuthError) {
        return redirect(`/login?error=${error.type}`);
      }
      throw error;
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background">
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-lg border border-border bg-card">
        <CardHeader className="text-center space-y-2 pb-6">
          <CardTitle className="text-3xl font-bold tracking-tight text-foreground">{companyName}</CardTitle>

          <CardDescription className="text-muted-foreground text-sm">
            Cockpit de projetos e automação
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {errorMessage && (
            <div className="p-3 text-sm font-medium text-destructive bg-destructive/10 border border-destructive/20 rounded-lg text-center transition-all duration-300">
              {errorMessage}
            </div>
          )}

          {/* Login com E-mail e Senha (Principal) */}
          <form action={handleCredentialsLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-foreground font-medium">E-mail</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="exemplo@email.com"
                required
                className="bg-background text-foreground placeholder:text-muted-foreground/60 focus:border-primary"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-foreground font-medium">Senha</Label>
              <PasswordInput
                id="password"
                name="password"
                placeholder="••••••••"
                required
                className="bg-background text-foreground placeholder:text-muted-foreground/60 focus:border-primary"
              />
            </div>
            <Button type="submit" className="w-full py-5 font-semibold transition-transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer">
              Entrar com E-mail
            </Button>
          </form>

          {/* Divisor */}
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <span className="relative bg-card px-3 text-xs text-muted-foreground uppercase font-medium tracking-wider">
              ou
            </span>
          </div>

          {/* Login com Google (Secundário) */}
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/dashboard" });
            }}
          >
            <Button
              type="submit"
              variant="outline"
              className="w-full flex items-center justify-center gap-2 py-5 font-semibold text-foreground border-border hover:bg-muted transition-colors cursor-pointer"
            >
              <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
                <g transform="matrix(1, 0, 0, 1, 0, 0)">
                  <path d="M21.35,11.1H12v2.7h5.38c-0.24,1.28 -0.96,2.37 -2.04,3.1v2.58h3.3c1.93,-1.78 3.04,-4.4 3.04,-7.38C21.68,11.83 21.56,11.44 21.35,11.1z" fill="#4285F4" />
                  <path d="M12,20.62c2.32,0 4.28,-0.77 5.7,-2.09l-3.3,-2.58c-0.92,0.62 -2.1,0.98 -3.4,0.98 -2.62,0 -4.84,-1.77 -5.63,-4.15H2.03v2.66C3.47,18.3 7.47,20.62 12,20.62z" fill="#34A853" />
                  <path d="M6.37,12.78C6.17,12.18 6.06,11.54 6.06,10.87c0,-0.67 0.11,-1.31 0.31,-1.91V6.3H2.03C1.35,7.66 0.97,9.2 0.97,10.87c0,1.67 0.38,3.21 1.06,4.57L6.37,12.78z" fill="#FBBC05" />
                  <path d="M12,5.13c1.26,0 2.4,0.44 3.3,1.28l2.47,-2.47C16.27,2.51 14.3,1.75 12,1.75 7.47,1.75 3.47,4.07 2.03,6.3l4.34,3.37C7.16,7.29 9.38,5.13 12,5.13z" fill="#EA4335" />
                </g>
              </svg>
              Entrar com Google
            </Button>
          </form>
        </CardContent>
      </Card>
      </div>
      <PublicFooter />
    </div>
  );
}

