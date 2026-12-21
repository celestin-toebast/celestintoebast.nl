-- stip-sport elk kwartier
select cron.schedule('stip-sport', '*/15 * * * *', $$select net.http_get('https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=sport')$$);
