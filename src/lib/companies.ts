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

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [Queria te apresentar|Vim te apresentar] nosso sistema de gestão para [loja|comércio].

[No dia a dia do balcão, ele resolve:|Ele organiza o dia a dia do balcão:]
• Orçamento rápido, que vira venda sem digitar tudo de novo quando o cliente aprova
• Controle de pedidos e encomendas, sem anotar em papel
• Condicional: você sabe o que saiu, com qual cliente e até quando volta
• Nota fiscal na hora (NFC-e e NF-e), PIX e cartão no caixa
• Estoque atualizado a cada venda, crediário e financeiro fechando certo

E o suporte é de gente de verdade, aqui da região.

[Posso te mostrar numa demonstração rápida?|Bora marcar uma demonstração rápida?] É grátis e sem compromisso: ${SITE}lojas.php`,
  },
  {
    name: "Roupas e calçados",
    tipo: "Loja de roupa/calçados",
    body: `[Oi|Olá], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [A gente tem|Temos] um sistema de gestão [feito pro dia a dia de|que facilita muito a vida de] loja de roupas e calçados.

• Condicional sob controle: o que cada cliente levou pra provar, o prazo pra devolver e o que virou venda
• Pedidos e encomendas de clientes, pra não perder venda daquela peça que está em falta
• Orçamento que vira venda sem digitar tudo de novo
• Crediário com limite por cliente, PIX e cartão no caixa
• Nota fiscal na hora e estoque atualizado a cada venda

[Sem caderninho, tudo num lugar só.|Tudo num lugar só, com o financeiro fechando certo.]

[Posso te mostrar como funciona?|Topa uma demonstração rápida?] É grátis e sem compromisso, online ou aí na loja: ${SITE}lojas.php`,
  },
  {
    name: "Atacado e distribuidora",
    tipo: "Atacado/distribuidora",
    body: `[Oi|Olá], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [Trabalhamos|A gente trabalha] com sistema de gestão para atacado e distribuidora.

• Orçamento que vira pedido, e pedido que vira nota, sem digitar tudo de novo
• Controle de pedidos dos clientes: o que está separado, faturado e entregue
• NF-e de atacado [na hora|em poucos cliques], sem abrir o site da Sefaz
• Estoque que se atualiza sozinho, compras e financeiro com contas a pagar e receber [fechando certo|batendo certinho]

[Posso te mostrar funcionando?|Topa ver funcionando?] Demonstração grátis e sem compromisso: ${SITE}lojas.php`,
  },
  {
    name: "Mecânica e autoelétrica",
    tipo: "Mecânica/autoelétrica",
    body: `[Oi|Olá], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [A gente tem|Temos] um sistema de gestão que [atende|funciona muito bem para] oficina, autoelétrica e autopeças.

• Orçamento que vira ordem de serviço quando o cliente aprova
• Ordem de serviço com peças e mão de obra, sem papelada
• Pedidos de peças e condicional: a peça que sai pra testar e volta se não servir fica registrada
• Nota fiscal na hora (NF-e e NFC-e), estoque de peças, PIX e cartão no caixa
• Financeiro com contas a pagar e receber

E o suporte é de gente de verdade, aqui da região.

[Posso te mostrar como funciona?|Topa uma demonstração rápida?] É grátis e sem compromisso: {demo}`,
  },
  {
    name: "Geral (outros ramos)",
    tipo: null,
    body: `[Oi|Olá], {nome}! [Tudo bem?|Tudo certo?]

Sou o Ricardo, da Dinâmica Sistemas, aqui de Erechim. [A gente ajuda|Ajudamos] empresas da região com sistema de gestão: orçamentos e pedidos, nota fiscal na hora, PDV com PIX, estoque, compras e financeiro.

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
