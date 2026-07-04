import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { ShieldCheck, Database, Check, Eye } from "lucide-react";

export const dynamic = "force-dynamic";

export default function PrivacyPage() {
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
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              Política de Privacidade
            </h1>
            <p className="text-sm text-[oklch(0.4474_0.0343_261.3244)]">
              Última atualização: 15 de maio de 2026 • Versão 1.0
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-sm p-8 md:p-12 rounded-3xl border border-[oklch(0.8690_0.0198_252.8943)]/40 shadow-xl space-y-10">
            <div>
              <p className="leading-relaxed text-base">
                Sua privacidade é nossa prioridade absoluta. Este documento explica detalhadamente como tratamos seus dados pessoais e de negócios no <strong>KDG Cockpit</strong> de pleno acordo com a <strong>LGPD (Lei Geral de Proteção de Dados)</strong>.
              </p>
            </div>

            <hr className="border-[oklch(0.8690_0.0198_252.8943)]/40" />

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">1.</span> Informações que Coletamos
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)] animate-in">
                Coletamos apenas as informações estritamente necessárias para fornecer e melhorar nossos serviços de gestão operacional, incluindo:
              </p>
              <ul className="space-y-2.5 pl-1">
                {[
                  "Dados cadastrais básicos: nome e endereço de e-mail.",
                  "Dados de operações, credenciais de projetos e registros inseridos diretamente por você.",
                  "Dados de uso técnico: logs de acesso, endereços IP de conexão e metadados do navegador."
                ].map((item, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-sm text-[oklch(0.4474_0.0343_261.3244)]">
                    <Database className="h-4.5 w-4.5 text-[oklch(0.4284_0.1720_259.7023)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">2.</span> Como Utilizamos seus Dados
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                Os seus dados coletados são processados exclusivamente para as seguintes finalidades:
              </p>
              <ul className="space-y-2.5 pl-1">
                {[
                  "Processar, organizar e analisar suas métricas de projetos e clientes no dashboard.",
                  "Garantir a integridade, segurança cibernética e autenticação da sua conta.",
                  "Enviar notificações administrativas importantes e novidades do sistema (com seu consentimento prévio)."
                ].map((item, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-sm text-[oklch(0.4474_0.0343_261.3244)]">
                    <Check className="h-4.5 w-4.5 text-[oklch(0.4284_0.1720_259.7023)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">3.</span> Segurança da Informação
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                Utilizamos criptografia de ponta a ponta (AES-256-GCM) em dados sensíveis de credenciais antes de persistir no banco de dados e as melhores práticas de segurança da informação para proteger seus dados contra acessos não autorizados. Os seus registros de operações e dados de clientes são estritamente privados e nunca serão compartilhados, vendidos ou expostos a terceiros.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <span className="text-[oklch(0.4284_0.1720_259.7023)]">4.</span> Seus Direitos (LGPD)
              </h2>
              <p className="text-sm leading-relaxed text-[oklch(0.4474_0.0343_261.3244)]">
                Em conformidade com a Lei Geral de Proteção de Dados, garantimos a você o exercício pleno dos seguintes direitos:
              </p>
              <ul className="space-y-2.5 pl-1">
                {[
                  "Acessar, retificar, atualizar ou excluir integralmente seus dados pessoais do sistema a qualquer momento.",
                  "Revogar o consentimento para envios de e-mails informativos ou novidades.",
                  "Solicitar a portabilidade e exportação de seus dados associados."
                ].map((item, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-sm text-[oklch(0.4474_0.0343_261.3244)]">
                    <Eye className="h-4.5 w-4.5 text-[oklch(0.4284_0.1720_259.7023)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground italic mt-4 pt-2">
                * Você pode excluir definitivamente sua conta e todos os dados associados a ela diretamente no painel de configurações do Cockpit.
              </p>
            </section>
          </div>
        </main>
      </div>

      <PublicFooter />
    </div>
  );
}
