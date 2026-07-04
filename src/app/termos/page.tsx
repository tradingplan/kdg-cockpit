import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { FileText, ShieldAlert, CheckCircle, Scale } from "lucide-react";

export const dynamic = "force-dynamic";

export default function TermsPage() {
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
              <Scale className="h-6 w-6" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              Termos de Uso
            </h1>
            <p className="text-sm text-[oklch(0.4474_0.0343_261.3244)]">
              Última atualização: 15 de maio de 2026 • Versão 1.0
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-sm p-8 md:p-12 rounded-3xl border border-[oklch(0.8690_0.0198_252.8943)]/40 shadow-xl space-y-10">
            <div>
              <p className="leading-relaxed text-base">
                Bem-vindo ao <strong>KDG Cockpit</strong>. Ao utilizar nossa plataforma, você concorda com as regras e condições descritas abaixo. Por favor, leia este documento atentamente.
              </p>
            </div>

            <hr className="border-[oklch(0.8690_0.0198_252.8943)]/40" />

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">1.</span> Aceitação dos Termos
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                Ao criar uma conta ou utilizar os serviços do KDG Cockpit, você concorda integralmente com estes termos. Se você não concorda com qualquer parte deste documento, não deve utilizar a plataforma.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">2.</span> Natureza Educacional e de Gestão
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                O KDG Cockpit é uma ferramenta de monitoramento comportamental de uso autônomo e diário de operações. Não somos uma corretora, não realizamos operações financeiras e não fornecemos recomendações de investimento.
              </p>
              <div className="p-4 rounded-2xl bg-[oklch(0.8422_0.0900_7.0366)]/10 border border-[oklch(0.8422_0.0900_7.0366)]/30 text-[oklch(0.6785_0.2131_14.7192)] flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
                <p className="text-xs leading-relaxed font-semibold">
                  O mercado financeiro envolve riscos. Você é o único responsável por suas decisões e resultados financeiros.
                </p>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">3.</span> Uso Aceitável
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                Ao utilizar o Cockpit, você se compromete formalmente a:
              </p>
              <ul className="space-y-2.5 pl-1">
                {[
                  "Fornecer informações verdadeiras, atualizadas e completas no cadastro.",
                  "Não tentar burlar, comprometer ou testar a segurança da plataforma.",
                  "Não utilizar o sistema para quaisquer atividades ilícitas, fraudulentas ou abusivas.",
                  "Não compartilhar os dados de acesso da sua conta com terceiros."
                ].map((item, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-sm text-[oklch(0.4474_0.0343_261.3244)]">
                    <CheckCircle className="h-4.5 w-4.5 text-[oklch(0.4284_0.1720_259.7023)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">4.</span> Limitação de Responsabilidade
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                Não nos responsabilizamos sob nenhuma circunstância por perdas financeiras decorrentes de erros de input do usuário, indisponibilidades de conexão de terceiros, falhas em APIs externas ou quaisquer decisões de investimento e negócios baseadas nas métricas ou prompts exibidos na plataforma.
              </p>
            </section>
          </div>
        </main>
      </div>

      <PublicFooter />
    </div>
  );
}
