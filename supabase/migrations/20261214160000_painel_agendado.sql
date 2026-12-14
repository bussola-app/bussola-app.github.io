-- Painel atualizado pelo próprio Supabase: pg_cron chama a Edge Function "painel" (supabase/functions/painel)
-- de hora em hora, das 9h às 18h (Brasília = UTC-3) nos dias úteis. Não depende de computador nem do Claude aberto.
-- A chave fica no cofre do Supabase (Vault, segredo 'painel_cron_jwt'), nunca neste arquivo; a função ignora chamadas a menos de 10 min da última coleta.
-- Para criar o segredo (uma vez, no SQL Editor): select vault.create_secret('<chave anon do projeto>', 'painel_cron_jwt');
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('painel-mercado') where exists (select 1 from cron.job where jobname = 'painel-mercado');
select cron.schedule('painel-mercado', '0 12-21 * * 1-5', $job$
  select net.http_post(
    url := 'https://dixxgbxftmqfvuhilciy.supabase.co/functions/v1/painel',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'painel_cron_jwt')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$job$);
