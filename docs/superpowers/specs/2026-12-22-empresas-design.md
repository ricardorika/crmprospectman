# CRM ProspectMan — Empresas (listas separadas por empresa)

## Intenção
O CRM é da Dinâmica Sistemas e serve a vários negócios que prospectam: hoje o **Criapet** (canis e gatis) e a
**Dinâmica Sistemas** (sistema de gestão para lojas, mercados, mecânicas, atacados…). Cada empresa precisa da sua
lista de leads, dos seus modelos de mensagem, do seu link de demonstração e dos seus números, sem misturar.

## Decisões
- Nova entidade **Empresa** (`companies`: nome, link de demonstração, ordem). Leads e modelos pertencem a uma empresa.
  Dados existentes migram para "Criapet". Contas novas e existentes ganham "Criapet" e "Dinâmica Sistemas" com
  modelos padrão (modelos só são semeados numa empresa que não tem nenhum).
- Lead único por `(dono, empresa, chave)`. Chave = Instagram se começar com `@`, senão o nome (evita juntar leads
  cujo "Instagram" é `api.whatsapp.com`/site; Criapet inalterado — todos têm `@`).
- Modelo pode valer para a empresa toda (`tipo` vazio) ou só para um tipo (ex. `Supermercado/mercado`).
  Rodízio: entre modelos ativos da empresa do lead com o mesmo tipo; se não houver, entre os gerais; se não houver,
  todos da empresa. Criapet (só modelos gerais) gera exatamente as mesmas mensagens de antes.
- Placeholders: `{tipo}` = canil/gatil/criatório quando for pet, senão o tipo da planilha em minúsculas;
  `{ramo}` = coluna "Raças" (detalhe do ramo); `{raca}` mantém a regra pet ("seus filhotes").
- UI: seletor de empresa global (barra lateral) filtra Leads, Dashboard e Mensagens ("Todas" em Leads/Dashboard).
  Importar exige escolher a empresa. Configurações: lista de empresas (nome, link de demonstração, adicionar).
- Card: link vira site/Facebook quando o campo não é `@handle`; seguidores só aparecem se tiverem número.
- Modelos padrão da Dinâmica (um por tipo + um geral), tom do site (“Chega de…”, “suporte de gente de verdade”,
  demonstração grátis e sem compromisso), assinatura “Ricardo, da Dinâmica Sistemas, aqui de Erechim”, sem citar
  ordem de serviço (não confirmado), preço, nº de clientes ou teste grátis.

## Fora de escopo
Excluir empresa, permissões por empresa, histórico (etapa 2).
