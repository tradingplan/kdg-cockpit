import Link from "next/link";
import { auth } from "@/lib/auth";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Building2,
  ShieldCheck,
  Sparkles,
  CalendarDays,
  RefreshCw,
  ChevronRight,
  CheckCircle2,
  FileText,
  DollarSign,
  ArrowRight
} from "lucide-react";

export default async function Home() {
  const session = await auth();
  const isLoggedIn = !!session?.user;

  return (
    <div className="min-h-screen bg-[oklch(0.9923_0.0104_91.4994)] text-[oklch(0.2151_0.0518_259.4035)] selection:bg-[oklch(0.8422_0.0900_7.0366)]/30 selection:text-[oklch(0.2151_0.0518_259.4035)] relative overflow-hidden">
      {/* Background Decorative Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-[oklch(0.8422_0.0900_7.0366)]/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[oklch(0.4284_0.1720_259.7023)]/10 blur-[150px] pointer-events-none" />

      {/* Header */}
      <header className="border-b border-[oklch(0.8690_0.0198_252.8943)]/50 backdrop-blur-md sticky top-0 z-50 bg-[oklch(0.9923_0.0104_91.4994)]/80 transition-all">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[oklch(0.4284_0.1720_259.7023)] text-white flex items-center justify-center shadow-lg shadow-[oklch(0.4284_0.1720_259.7023)]/20">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="font-extrabold tracking-tight text-lg bg-gradient-to-r from-[oklch(0.4284_0.1720_259.7023)] to-[oklch(0.6785_0.2131_14.7192)] bg-clip-text text-transparent">
              KDG Labs Cockpit
            </span>
          </div>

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

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-32 md:pb-24 max-w-7xl mx-auto px-6 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[oklch(0.8422_0.0900_7.0366)]/15 border border-[oklch(0.8422_0.0900_7.0366)]/30 text-[oklch(0.6785_0.2131_14.7192)] text-xs font-semibold uppercase tracking-wide mb-6 animate-pulse">
          <Sparkles className="h-3.5 w-3.5" /> Nova Versão 2.0
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight max-w-4xl mx-auto leading-[1.1] mb-6 text-[oklch(0.2151_0.0518_259.4035)]">
          O Cockpit Pessoal Definitivo para a Gestão de{" "}
          <span className="bg-gradient-to-r from-[oklch(0.4284_0.1720_259.7023)] via-[oklch(0.6785_0.2131_14.7192)] to-[oklch(0.8422_0.0900_7.0366)] bg-clip-text text-transparent">
            Clientes e Projetos
          </span>
        </h1>

        <p className="text-lg md:text-xl text-[oklch(0.4474_0.0343_261.3244)] max-w-2xl mx-auto mb-10 leading-relaxed">
          Centralize credenciais de forma segura, organize links rápidos, sincronize sua agenda de produção de conteúdo, gerencie pagamentos e controle tudo em um único lugar.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full sm:w-auto bg-[oklch(0.4284_0.1720_259.7023)] hover:bg-[oklch(0.4284_0.1720_259.7023)]/90 text-white rounded-xl shadow-lg shadow-[oklch(0.4284_0.1720_259.7023)]/20 px-8 py-6 font-semibold transition-all duration-300 transform hover:-translate-y-0.5"
              )}
            >
              Ir para o Dashboard <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          ) : (
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full sm:w-auto bg-[oklch(0.4284_0.1720_259.7023)] hover:bg-[oklch(0.4284_0.1720_259.7023)]/90 text-white rounded-xl shadow-lg shadow-[oklch(0.4284_0.1720_259.7023)]/20 px-8 py-6 font-semibold transition-all duration-300 transform hover:-translate-y-0.5"
              )}
            >
              Acessar o Sistema <ChevronRight className="ml-1 h-5 w-5" />
            </Link>
          )}
          <a
            href="#features"
            className={cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              "w-full sm:w-auto border-[oklch(0.8690_0.0198_252.8943)] text-[oklch(0.2151_0.0518_259.4035)] hover:bg-muted/40 rounded-xl px-8 py-6 font-semibold transition-all"
            )}
          >
            Saber mais
          </a>
        </div>
      </section>

      {/* Pain Section (A dor que resolve) */}
      <section className="py-20 bg-[oklch(0.9365_0.0158_266.2758)]/40 border-y border-[oklch(0.8690_0.0198_252.8943)]/50 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold tracking-tight mb-4">
              Chega de caos operacional
            </h2>
            <p className="text-[oklch(0.4474_0.0343_261.3244)] text-base md:text-lg">
              Freelancers e criadores de conteúdo sofrem para manter a rotina organizada quando escalam a operação. Resolvemos essas dores de forma nativa.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-[oklch(0.8690_0.0198_252.8943)]/40 shadow-sm relative group hover:border-[oklch(0.6785_0.2131_14.7192)]/40 transition-all duration-300">
              <div className="h-12 w-12 rounded-xl bg-[oklch(0.6785_0.2131_14.7192)]/10 text-[oklch(0.6785_0.2131_14.7192)] flex items-center justify-center mb-6">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Informações Dispersas</h3>
              <p className="text-sm text-[oklch(0.4474_0.0343_261.3244)] leading-relaxed">
                Senhas em blocos de notas, links em conversas de chat e arquivos soltos em pastas do Drive. O Cockpit unifica tudo em abas estruturadas por cliente e projeto.
              </p>
            </div>

            <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-[oklch(0.8690_0.0198_252.8943)]/40 shadow-sm relative group hover:border-[oklch(0.6785_0.2131_14.7192)]/40 transition-all duration-300">
              <div className="h-12 w-12 rounded-xl bg-[oklch(0.6785_0.2131_14.7192)]/10 text-[oklch(0.6785_0.2131_14.7192)] flex items-center justify-center mb-6">
                <DollarSign className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Cobranças Esquecidas</h3>
              <p className="text-sm text-[oklch(0.4474_0.0343_261.3244)] leading-relaxed">
                Esquecer a data de faturamento de um projeto ou perder o histórico de recebimentos. Visualize e controle pagamentos futuros e pendentes de forma clara e ágil.
              </p>
            </div>

            <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-[oklch(0.8690_0.0198_252.8943)]/40 shadow-sm relative group hover:border-[oklch(0.6785_0.2131_14.7192)]/40 transition-all duration-300">
              <div className="h-12 w-12 rounded-xl bg-[oklch(0.6785_0.2131_14.7192)]/10 text-[oklch(0.6785_0.2131_14.7192)] flex items-center justify-center mb-6">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Desconexão com IAs</h3>
              <p className="text-sm text-[oklch(0.4474_0.0343_261.3244)] leading-relaxed">
                Criar os mesmos prompts repetidamente para diferentes clientes. Nossa biblioteca de prompts armazena suas melhores estruturas de IA associadas direto aos projetos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section (Destaques do Sistema) */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-extrabold tracking-tight mb-4">
            Recursos construídos para profissionais produtivos
          </h2>
          <p className="text-[oklch(0.4474_0.0343_261.3244)] text-base md:text-lg">
            Muito mais do que um gerenciador de tarefas. Uma central de inteligência para o seu negócio de um homem só.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-2xl border border-[oklch(0.8690_0.0198_252.8943)] bg-white shadow-sm flex flex-col justify-between">
            <div>
              <div className="h-10 w-10 rounded-lg bg-[oklch(0.4284_0.1720_259.7023)]/10 text-[oklch(0.4284_0.1720_259.7023)] flex items-center justify-center mb-5">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-lg mb-2">Criptografia Forte</h4>
              <p className="text-xs text-[oklch(0.4474_0.0343_261.3244)] leading-relaxed">
                Logins, senhas e chaves criptografados a nível de banco com algoritmo AES-256-GCM. Segurança máxima para os dados dos seus clientes.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/40 text-[10px] text-[oklch(0.4284_0.1720_259.7023)] font-semibold flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Padrão militar
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-[oklch(0.8690_0.0198_252.8943)] bg-white shadow-sm flex flex-col justify-between">
            <div>
              <div className="h-10 w-10 rounded-lg bg-[oklch(0.4284_0.1720_259.7023)]/10 text-[oklch(0.4284_0.1720_259.7023)] flex items-center justify-center mb-5">
                <CalendarDays className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-lg mb-2">Google Calendar</h4>
              <p className="text-xs text-[oklch(0.4474_0.0343_261.3244)] leading-relaxed">
                Planeje suas publicações e cronogramas de forma visual. Sincronize eventos de conteúdo do cockpit de maneira integrada ao seu Google Calendar.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/40 text-[10px] text-[oklch(0.4284_0.1720_259.7023)] font-semibold flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Sincronização em tempo real
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-[oklch(0.8690_0.0198_252.8943)] bg-white shadow-sm flex flex-col justify-between">
            <div>
              <div className="h-10 w-10 rounded-lg bg-[oklch(0.4284_0.1720_259.7023)]/10 text-[oklch(0.4284_0.1720_259.7023)] flex items-center justify-center mb-5">
                <RefreshCw className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-lg mb-2">Obsidian & Google Drive</h4>
              <p className="text-xs text-[oklch(0.4474_0.0343_261.3244)] leading-relaxed">
                Sincronize notas e documentações locais do seu vault no Obsidian diretamente com pastas compartilhadas do Drive de forma automática.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/40 text-[10px] text-[oklch(0.4284_0.1720_259.7023)] font-semibold flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Backup local e nuvem
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-[oklch(0.8690_0.0198_252.8943)] bg-white shadow-sm flex flex-col justify-between">
            <div>
              <div className="h-10 w-10 rounded-lg bg-[oklch(0.4284_0.1720_259.7023)]/10 text-[oklch(0.4284_0.1720_259.7023)] flex items-center justify-center mb-5">
                <Sparkles className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-lg mb-2">Biblioteca de Prompts</h4>
              <p className="text-xs text-[oklch(0.4474_0.0343_261.3244)] leading-relaxed">
                Estruture prompts de IA avançados categorizados por tags, modelos ideais e clientes, prontos para uso em qualquer etapa de criação.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/40 text-[10px] text-[oklch(0.4284_0.1720_259.7023)] font-semibold flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Produtividade acelerada
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer Section */}
      <section className="bg-gradient-to-r from-[oklch(0.4284_0.1720_259.7023)] to-[oklch(0.6785_0.2131_14.7192)] text-white py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.05] pointer-events-none" />
        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-6">
            Pronto para revolucionar seu fluxo de trabalho?
          </h2>
          <p className="text-[oklch(0.9365_0.0158_266.2758)]/90 text-base md:text-lg mb-8 max-w-xl mx-auto">
            Experimente o controle absoluto sobre seus clientes, projetos e entregáveis em uma única tela.
          </p>
          <div className="flex justify-center">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-white text-[oklch(0.4284_0.1720_259.7023)] hover:bg-neutral-100 rounded-xl px-8 py-6 font-semibold shadow-xl transition-all duration-300"
                )}
              >
                Entrar no Cockpit <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            ) : (
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-white text-[oklch(0.4284_0.1720_259.7023)] hover:bg-neutral-100 rounded-xl px-8 py-6 font-semibold shadow-xl transition-all duration-300"
                )}
              >
                Acessar Minha Conta <ChevronRight className="ml-1 h-5 w-5" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-[oklch(0.8690_0.0198_252.8943)]/50 text-center text-xs text-[oklch(0.4474_0.0343_261.3244)]">
        <p>&copy; {new Date().getFullYear()} KDG Labs Cockpit. Desenvolvido para máxima produtividade.</p>
      </footer>
    </div>
  );
}
