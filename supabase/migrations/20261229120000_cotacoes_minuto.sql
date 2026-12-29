-- Cotações quase em tempo real: além da coleta completa de hora em hora (painel-mercado), uma coleta rápida
-- só de moedas, cripto e bolsa a cada minuto, das 9h às 18h59 de Brasília (UTC-3: 12h às 21h59 UTC), nos dias úteis.
-- Pula o minuto 0, quando roda a coleta completa, para uma não sobrescrever a outra.
-- A função "painel" com {"modo":"cotacoes"} troca só as cotações e ignora chamadas a menos de 45 s da última.
-- Custo: cerca de 600 chamadas por dia útil (~13 mil por mês), dentro da cota grátis do Supabase (500 mil por mês).
select cron.unschedule('painel-cotacoes') where exists (select 1 from cron.job where jobname = 'painel-cotacoes');
select cron.schedule('painel-cotacoes', '1-59 12-21 * * 1-5', $job$
  select net.http_post(
    url := 'https://dixxgbxftmqfvuhilciy.supabase.co/functions/v1/painel',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'painel_cron_jwt')),
    body := '{"modo":"cotacoes"}'::jsonb,
    timeout_milliseconds := 50000);
$job$);
