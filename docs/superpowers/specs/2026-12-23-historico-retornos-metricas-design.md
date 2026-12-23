# Etapa 2 — Histórico, retornos (follow-up) e métricas · design

Aprovado pelo usuário em 23/12/2026 ("pode ser assim"). Objetivo: nenhum lead que não respondeu fica esquecido; tudo simples.

## O que entra
1. **Histórico por lead** (botão "Histórico" no cartão): linha do tempo com data/hora e quem fez.
   Registro automático de: clique no WhatsApp (com o modelo), troca de status, cada anotação salva, retorno marcado/concluído.
2. **Retorno**: no cartão, "Retornar em 1 · 3 · 7 dias · data" e "Concluir".
   Automático: ao virar *contatado* sem retorno marcado → hoje + 3 dias. *Sem interesse* apaga o retorno.
   Menu **Retornos** com contador do dia: atrasados + hoje (e os próximos 7 dias), com o botão do WhatsApp.
3. **Métricas no Dashboard** (sem kanban): por vendedor no período (7/30/90): leads contatados, respostas, taxa.
   Retornos: hoje, atrasados, próximos 7 dias. Filtros de empresa/estado/cidade continuam valendo.

## Fora
Kanban, notificação push, integração com WhatsApp.

## Dados (supabase/schema.sql, idempotente)
- `leads.follow_up_at date`, `leads.contacted_by text` (quem contatou primeiro; vem de "Contatando como").
- `lead_events(id, owner_id, lead_id, kind in (whatsapp,status,note,followup), detail, vendedor, created_at)`,
  FK composta `(lead_id, owner_id) → leads(id, owner_id)` on delete cascade, RLS por dono, anon sem acesso.
- Histórico carregado só ao abrir o painel do lead (não pesa no carregamento).
- Contatos anteriores à mudança: sem histórico; nas métricas aparecem como "Sem nome".

## Decisões do builder
- Métricas por vendedor usam `contacted_at` + `contacted_by` do lead (primeiro contato), sem varrer eventos.
- Resposta = status Respondeu/Interessado, atribuída a quem contatou.
- Datas de retorno são dias locais (YYYY-MM-DD), comparadas com o dia de hoje do aparelho.
- O SQL precisa rodar antes da publicação (o app passa a ler as colunas novas).
