-- Stip: zondag-weekoverzicht (19:00 NL) en zon-seintje (elke 15 min overdag)
select cron.schedule('stip-week-17utc', '0 17 * * 0', $$select net.http_get('https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=week')$$);
select cron.schedule('stip-week-18utc', '0 18 * * 0', $$select net.http_get('https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=week')$$);
select cron.schedule('stip-zon', '*/15 7-16 * * *', $$select net.http_get('https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=zon')$$);
