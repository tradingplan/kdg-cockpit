import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { Eye, Shield, Cpu, Settings } from "lucide-react";

export const dynamic = "force-dynamic";

export default function CookiesPage() {
  return (
    <div className="min-h-screen bg-[oklch(0.9923_0.0104_91.4994)] text-[oklch(0.2151_0.0518_259.4035)] selection:bg-[oklch(0.8422_0.0900_7.0366)]/30 selection:text-[oklch(0.2151_0.0518_259.4035)] relative overflow-hidden flex flex-col justify-between">
      {/* Background Decorative Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-[oklch(0.8422_0.0900_7.0366)]/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[oklch(0.4284_0.1720_259.7023)]/10 blur-[150px] pointer-events-none" />

      <div>
        <PublicHeader />

        <main className="max-w-4xl mx-auto px-6 py-12 md:py-20 relative z-10">
          <div className="text-center mb-16">
            <div className="h-12 w-12 rounded-2xl bg-[oklch(0.4284_0.1720_259.7023)]/10 text-[oklch(0.4284_0.1720_259.7023)] flex items-center justify-center mb-6 mx-auto shadow-md">
              <Cpu className="h-6 w-6" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              Política de Cookies
            </h1>
            <p className="text-sm text-[oklch(0.4474_0.0343_261.3244)]">
              Última atualização: 15 de maio de 2026 • Versão 1.0
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-sm p-8 md:p-12 rounded-3xl border border-[oklch(0.8690_0.0198_252.8943)]/40 shadow-xl space-y-10">
            <div>
              <p className="leading-relaxed text-base">
                Explicamos de forma clara e transparente como utilizamos cookies e tecnologias semelhantes para melhorar substancialmente sua experiência na plataforma <strong>KDG Cockpit</strong>.
              </p>
            </div>

            <hr className="border-[oklch(0.8690_0.0198_252.8943)]/40" />

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">1.</span> O que são Cookies?
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                Cookies são pequenos arquivos de texto enviados pelo nosso servidor para o seu navegador web, que nos ajudam a reconhecer sua conta, lembrar das suas preferências de exibição e manter o estado da sua sessão seguro ao longo da navegação.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">2.</span> Cookies Essenciais
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                São fundamentais para o funcionamento operacional básico da plataforma. Sem esses cookies de sessão ativa, seria impossível autenticar o usuário, realizar login de forma segura ou manter a sua sessão persistida enquanto você navega entre as abas e páginas do dashboard.
              </p>
              <div className="p-4 rounded-2xl bg-[oklch(0.4284_0.1720_259.7023)]/5 border border-[oklch(0.4284_0.1720_259.7023)]/10 text-[oklch(0.4474_0.0343_261.3244)] flex items-start gap-3">
                <Shield className="h-5 w-5 shrink-0 text-[oklch(0.4284_0.1720_259.7023)] mt-0.5" />
                <p className="text-xs leading-relaxed">
                  Estes cookies são ativados automaticamente e não podem ser desabilitados no nosso painel de preferências, pois inviabilizariam o funcionamento seguro do app.
                </p>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">3.</span> Cookies de Preferência e Análise
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                Utilizamos cookies analíticos (como Google Analytics) exclusivamente para entender como os visitantes interagem com nossa página inicial, ajudando-nos a identificar melhorias de fluxo, medir velocidade de carregamento e diagnosticar bugs. Todos os dados coletados para análise estatística são rigorosamente anonimizados.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">4.</span> Como Gerenciar
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                Você pode optar por desativar, rejeitar ou excluir os cookies diretamente nas opções de configurações de privacidade do seu navegador web.
              </p>
              <div className="p-4 rounded-2xl bg-[oklch(0.8422_0.0900_7.0366)]/10 border border-[oklch(0.8422_0.0900_7.0366)]/30 text-[oklch(0.6785_0.2131_14.7192)] flex items-start gap-3">
                <Settings className="h-5 w-5 shrink-0 mt-0.5" />
                <p className="text-xs leading-relaxed font-semibold">
                  Atenção: desativar ou restringir os cookies essenciais impedirá o login e o uso correto de qualquer recurso autenticado do KDG Cockpit.
                </p>
              </div>
            </section>
          </div>
        </main>
      </div>

      <PublicFooter />
    </div>
  );
}
