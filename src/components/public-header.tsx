import Link from "next/link";
import { auth } from "@/lib/auth";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Building2, ArrowRight } from "lucide-react";

export async function PublicHeader() {
  const session = await auth();
  const isLoggedIn = !!session?.user;

  return (
    <header className="border-b border-[oklch(0.8690_0.0198_252.8943)]/50 backdrop-blur-md sticky top-0 z-50 bg-[oklch(0.9923_0.0104_91.4994)]/80 transition-all w-full">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
          <div className="h-9 w-9 rounded-xl bg-[oklch(0.4284_0.1720_259.7023)] text-white flex items-center justify-center shadow-lg shadow-[oklch(0.4284_0.1720_259.7023)]/20">
            <Building2 className="h-5 w-5" />
          </div>
          <span className="font-extrabold tracking-tight text-lg bg-gradient-to-r from-[oklch(0.4284_0.1720_259.7023)] to-[oklch(0.6785_0.2131_14.7192)] bg-clip-text text-transparent">
            KDG Labs Cockpit
          </span>
        </Link>

        <nav className="flex items-center gap-4">
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ size: "sm" }),
                "bg-[oklch(0.4284_0.1720_259.7023)] hover:bg-[oklch(0.4284_0.1720_259.7023)]/90 text-white rounded-lg shadow-md font-medium transition-all duration-200"
              )}
            >
              Dashboard <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "sm", variant: "outline" }),
                "border-[oklch(0.8690_0.0198_252.8943)] text-[oklch(0.2151_0.0518_259.4035)] hover:bg-muted/40 rounded-lg font-medium transition-all"
              )}
            >
              Entrar
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
