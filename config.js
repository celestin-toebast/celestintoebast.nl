// Openbare instellingen. De Supabase-sleutel is de publieke (publishable) sleutel; de data is beschermd met row level security.
window.MIJN_CONFIG = {
  name: 'Célestin',
  supabaseUrl: 'https://okatsqzqhurtqxsulioe.supabase.co',
  supabaseKey: 'sb_publishable_jovLzxzlZrxNmuObbRRk5g_f12if4-8',
  sportFeed: 'https://sport.celestintoebast.nl/feeds/alles.ics',
  sportFeedFallback: 'https://raw.githubusercontent.com/celestin-toebast/sportagenda/main/feeds/alles.ics',
  // Home Assistant staat tijdelijk uit (23-12-2026) tot het eigen huis in Wezep. Weer aan: hier true én in Supabase het secret THUIS_AAN op 1.
  thuisAan: false,
  thuisUrl: 'https://home.celestintoebast.nl'
};
