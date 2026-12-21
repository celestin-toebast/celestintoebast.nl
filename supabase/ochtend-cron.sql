-- Ochtendmelding om 07:00 (Amsterdam): roept de functie "mijn" aan; de functie stuurt alleen in het juiste uur en hooguit 1x per dag.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule(jobid) from cron.job where jobname like 'mijn-ochtend%';
select cron.schedule('mijn-ochtend-05utc', '0 5 * * *', $$ select net.http_get('https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=ochtend'); $$);
select cron.schedule('mijn-ochtend-06utc', '0 6 * * *', $$ select net.http_get('https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=ochtend'); $$);
select jobname, schedule from cron.job where jobname like 'mijn-ochtend%';
