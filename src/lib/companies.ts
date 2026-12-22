import { DEFAULT_TEMPLATES } from "./defaultTemplates";

export interface DefaultTemplate { name: string; body: string; tipo: string | null }
export interface DefaultCompany { name: string; demo_url: string; templates: DefaultTemplate[] }

const SITE = "https://www.sistemasdinamica.com.br/";

// Tom do site da Dinâmica: direto, "Chega de…", "suporte de gente de verdade", demonstração grátis e sem compromisso.
// Sem preço, nº de clientes ou teste grátis (não constam no site).
const DINAMICA: DefaultTemplate[] = [
  {
    name: "Supermercado e mercado",
    tipo: "Supermercado/mercado",
    body: `[Oi|Olá|Bom dia], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [A gente trabalha|Trabalhamos] com sistema de gestão para [mercados e supermercados|supermercados e mercados] da região.

[Chega de fila travada no caixa:|Pra acabar com fila no caixa:] frente de caixa rápida com PIX e TEF integrado (cartão direto no caixa, sem digitar valor na maquininha), tributação por item, promoção que já vale em todos os caixas e aviso quando o produto está acabando.

E a gestão fiscal e financeira completa: NFC-e e NF-e na hora, sem abrir o site da Sefaz, pronto para a Reforma Tributária (IBS/CBS), compras, estoque, contas a pagar e receber, fechamento de caixa e margem por setor.

[Posso te mostrar funcionando?|Topa ver funcionando?] A demonstração é grátis e sem compromisso, online ou aí no mercado: ${SITE}supermercados.php`,
  },
  {
    name: "Loja e varejo",
    tipo: "Loja/varejo",
    body: `[Oi|Olá], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [Queria te apresentar|Vim apresentar] nosso sistema de gestão para [loja|comércio].

[Chega de caderninho no balcão:|Pra largar o caderninho do balcão:] nota fiscal na hora (NFC-e e NF-e), PDV com PIX e cartão, crediário com limite por cliente e estoque que se atualiza sozinho a cada venda. Financeiro com contas a pagar e receber e caixa fechando certo.

E o suporte é de gente de verdade, aqui da região.

[Posso te mostrar numa demonstração rápida?|Bora marcar uma demonstração rápida?] É grátis e sem compromisso: ${SITE}lojas.php`,
  },
  {
    name: "Roupas e calçados",
    tipo: "Loja de roupa/calçados",
    body: `[Oi|Olá], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [A gente tem|Temos] um sistema de gestão que [facilita muito a vida de|ajuda muito] loja de roupas e calçados.

Crediário com limite por cliente, PDV com PIX e cartão, nota fiscal na hora e estoque [atualizado a cada venda|que se atualiza sozinho]. [Sem caderninho e sem digitar tudo de novo.|Tudo num lugar só, com o financeiro fechando certo.]

[Posso te mostrar como funciona?|Topa uma demonstração rápida?] É grátis e sem compromisso, online ou aí na loja: ${SITE}lojas.php`,
  },
  {
    name: "Atacado e distribuidora",
    tipo: "Atacado/distribuidora",
    body: `[Oi|Olá], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [Trabalhamos|A gente trabalha] com sistema de gestão para atacado e distribuidora.

NF-e de atacado [na hora|em poucos cliques], sem abrir o site da Sefaz e sem digitar tudo de novo. Estoque que se atualiza sozinho, compras, e financeiro com contas a pagar e receber [fechando certo|batendo certinho].

[Posso te mostrar funcionando?|Topa ver funcionando?] Demonstração grátis e sem compromisso: ${SITE}lojas.php`,
  },
  {
    name: "Mecânica e autoelétrica",
    tipo: "Mecânica/autoelétrica",
    body: `[Oi|Olá], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [A gente tem|Temos] um sistema de gestão que [atende|funciona muito bem para] oficina, autoelétrica e autopeças.

Ordem de serviço, nota fiscal na hora (NF-e e NFC-e), controle do estoque de peças, PIX e cartão no caixa e financeiro com contas a pagar e receber. [Tudo num lugar só.|Sem papelada.]

E o suporte é de gente de verdade, aqui da região.

[Posso te mostrar como funciona?|Topa uma demonstração rápida?] É grátis e sem compromisso: {demo}`,
  },
  {
    name: "Geral (outros ramos)",
    tipo: null,
    body: `[Oi|Olá], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [A gente ajuda|Ajudamos] empresas da região com sistema de gestão: nota fiscal na hora, PDV com PIX, estoque, compras e financeiro.

[Sem digitar tudo de novo e com suporte de gente de verdade.|E com suporte de gente de verdade, aqui de Erechim.]

[Posso te mostrar funcionando?|Topa ver funcionando?] Demonstração grátis e sem compromisso: {demo}`,
  },
];

export const DEFAULT_COMPANIES: DefaultCompany[] = [
  {
    name: "Criapet",
    demo_url: "https://demonstracao.criapet.app/",
    templates: DEFAULT_TEMPLATES.map((t) => ({ ...t, tipo: null })),
  },
  { name: "Dinâmica Sistemas", demo_url: SITE, templates: DINAMICA },
];
