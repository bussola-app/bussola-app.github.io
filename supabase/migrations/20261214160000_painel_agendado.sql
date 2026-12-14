-- Painel atualizado pelo próprio Supabase: pg_cron chama a Edge Function "painel" (supabase/functions/painel)
-- de hora em hora, das 9h às 18h (Brasília = UTC-3) nos dias úteis. Não depende de computador nem do Claude aberto.
-- A chave usada é a anon (pública por natureza); a função ignora chamadas a menos de 10 min da última coleta.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('painel-mercado') where exists (select 1 from cron.job where jobname = 'painel-mercado');
select cron.schedule('painel-mercado', '0 12-21 * * 1-5', $job$
  select net.http_post(
    url := 'https://dixxgbxftmqfvuhilciy.supabase.co/functions/v1/painel',
    headers := '{"Content-Type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpeHhnYnhmdG1xZnZ1aGlsY2l5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyMjk1NjIsImV4cCI6MjExMjgwNTU2Mn0.hyOCL7OqhxYrV6XzCHu9mBeHyOxvyrvZy61gGRhR0OA"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$job$);
