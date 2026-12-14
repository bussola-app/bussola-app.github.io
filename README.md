# Empresa de especialistas

App da equipe de especialistas (finanças, controladoria, fiscal, comex, custos, jurídico e outras áreas): apresentação, recepção, abas de especialistas, módulos e calculadora de importação com NCM, TEC, listas Gecex e TIPI.

- **Página:** https://cesartrebil.github.io/empresa-especialistas/
- **No Claude** (com respostas dos especialistas): https://claude.ai/artifact/X7CfXBf4qaxJYAnXJ25gwp

## Como funciona fora do claude.ai
- A página é estática (`index.html` + `dados-comex.json`), publicada pelo GitHub Pages.
- O painel de cotações e notícias vem da tabela `public.app_painel` no Supabase, lida com a chave pública (só leitura, protegida por RLS). Uma tarefa agendada grava o painel nos dias úteis, de hora em hora.
- As respostas dos especialistas usam o Claude: só funcionam com o app aberto no claude.ai.

Valores e manchetes são informativos, com atraso; não são recomendação de investimento.
