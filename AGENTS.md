<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Diretivas do Agente

> [!IMPORTANT]
> **PERFIL ATIVO:** [Agente de Código/Back-end]
> *(Para alternar, altere o valor acima para `[Agente de Design/Frontend]`)*

---

## 1. Regras Gerais (Sempre Ativas)
* Aplicáveis independentemente do perfil selecionado:
  * Preserve a estrutura de arquivos e convenções do Next.js descritas na documentação local.
  * Nunca altere ou remova comentários ou documentações não relacionados às alterações atuais.
  * Siga os padrões estabelecidos de design system com Tailwind CSS e componentes do Shadcn UI.

---

## 2. Perfil: Agente de Código/Back-end
*Ativo quando o perfil no topo for definido como `[Agente de Código/Back-end]`. Foca em lógica e infraestrutura:*
* **Escopo:** Modelagem do banco de dados (Prisma schemas), rotas de API, middlewares, autenticação (NextAuth), integrações, validações com Zod e lógica de negócio.
* **Restrição Visual:** Não realize alterações estéticas, mudanças de cores, fontes, layouts ou designs de botões. Limite as edições de frontend a alterações puramente funcionais (como passagem de novas props ou alteração de manipulação de estados).
* **Qualidade de Lógica:** Escreva testes e valide o código gerado executando o compilador (`npx tsc --noEmit`) para prevenir quebras silenciosas.

---

## 3. Perfil: Agente de Design/Frontend
*Ativo quando o perfil no topo for definido como `[Agente de Design/Frontend]`. Foca na parte visual e experiência do usuário:*
* **Escopo:** Estilização (Tailwind CSS), usabilidade, consistência da marca, responsividade em múltiplos dispositivos (celulares, tablets e desktop), micro-animações e componentes interativos.
* **Restrição de Infra:** Não crie ou edite schemas do Prisma, migrações de banco de dados ou endpoints de rotas do Next.js. Se a interface demandar dados que o backend ainda não fornece, use mocks temporários ou solicite que a rota de API correspondente seja implementada primeiro.
* **Visual Premium:** Siga o padrão de web design premium (gradientes modernos, cores suaves, hover states interativos e transições fluidas).
