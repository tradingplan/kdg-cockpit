"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  FolderKanban,
  Users,
  BookMarked,
  BookOpen,
  HardDrive,
  CalendarDays,
  CreditCard,
  Settings,
  Wrench,
  LogOut,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";

import { ThemeToggle } from "@/components/theme-toggle";
import { SyncVaultButton } from "@/components/obsidian/sync-vault-button";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/clients", label: "Clientes", icon: Building2 },
  { href: "/dashboard/projects", label: "Projetos", icon: FolderKanban },
  { href: "/dashboard/people", label: "Pessoas", icon: Users },
  { href: "/dashboard/prompts", label: "Banco de Prompts", icon: BookMarked },
  { href: "/dashboard/documentos", label: "Cloud Drive", icon: BookOpen },
  { href: "/dashboard/documentos-locais", label: "Documentos Locais", icon: HardDrive },
  { href: "/dashboard/calendar", label: "Calendário", icon: CalendarDays },
  { href: "/dashboard/payments", label: "Pagamentos", icon: CreditCard },
  { href: "/dashboard/tools", label: "Ferramentas", icon: Wrench },
  { href: "/dashboard/settings", label: "Config", icon: Settings },
  { href: "/dashboard/ajuda", label: "Ajuda", icon: HelpCircle },
];

export function Sidebar({ companyName, companyLogo, hasLocalVault }: { companyName: string; companyLogo?: string; hasLocalVault?: boolean }) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setIsCollapsed(true);
      } else {
        const stored = localStorage.getItem("sidebar-collapsed");
        setIsCollapsed(stored === "true");
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    localStorage.setItem("sidebar-collapsed", String(next));
  };

  const sidebarWidth = !isMounted ? "w-56" : isCollapsed ? "w-16" : "w-56";

  return (
    <aside className={cn(
      "shrink-0 border-r bg-card flex flex-col h-screen sticky top-0 transition-all duration-300 print:hidden",
      sidebarWidth
    )}>
      {/* Header */}
      <div className={cn("py-5 border-b flex items-center justify-between px-4", isCollapsed && "px-2 justify-center")}>
        {!isCollapsed ? (
          <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
            {companyLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={companyLogo} alt={companyName} className="h-8 w-8 object-contain rounded-md shrink-0 border bg-white" />
            ) : null}
            <div className="min-w-0 flex-1">
              <span className="font-semibold text-sm tracking-wide text-primary truncate block" title={companyName}>
                {companyName}
              </span>
              <p className="text-xs text-muted-foreground">Cockpit</p>
            </div>
          </div>
        ) : (
          companyLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={companyLogo} alt={companyName} className="h-8 w-8 object-contain rounded-md shrink-0 border bg-white" title={companyName} />
          ) : (
            <span className="font-bold text-sm text-primary select-none" title={companyName}>
              {companyName.substring(0, 2).toUpperCase()}
            </span>
          )
        )}
        
        {/* Toggle Button */}
        <button
          onClick={toggleCollapse}
          className="p-1 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground hidden md:block"
          title={isCollapsed ? "Expandir menu" : "Contrair menu"}
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Local Vault Sync */}
      {hasLocalVault && (
        <div className={cn("px-4 py-2.5 border-b", isCollapsed && "px-2 flex justify-center")}>
          <SyncVaultButton collapsed={isCollapsed} />
        </div>
      )}

      {/* Nav Links */}
      <nav className="flex-1 px-2 py-3 space-y-1 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            title={isCollapsed ? label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"))
                ? "bg-primary text-primary-foreground font-medium"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              isCollapsed && "justify-center px-0"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="truncate">{label}</span>}
          </Link>
        ))}
      </nav>

      {/* Logout Button */}
      <div className="px-2 pb-2">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          title={isCollapsed ? "Sair" : undefined}
          className={cn(
            "w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors font-medium",
            isCollapsed && "justify-center px-0"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Sair</span>}
        </button>
      </div>

      {/* Footer */}
      <div className={cn(
        "p-3 border-t flex items-center bg-card transition-all duration-300", 
        isCollapsed ? "justify-center px-0" : "justify-between"
      )}>
        {!isCollapsed && <span className="text-xs text-muted-foreground font-medium">Tema</span>}
        <ThemeToggle />
      </div>
    </aside>
  );
}
