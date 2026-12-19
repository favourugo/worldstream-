// Scheduled/admin-only metadata ingestion. Never enables playback automatically.
// Configure TMDB_API_READ_ACCESS_TOKEN as a Supabase Edge Function secret.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods':'POST, OPTIONS' };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok',{headers:cors});
  const auth = req.headers.get('Authorization');
  const expected = Deno.env.get('CATALOG_SYNC_SECRET');
  if (!expected || auth !== `Bearer ${expected}`) return new Response(JSON.stringify({error:'Unauthorized'}),{status:401,headers:{...cors,'Content-Type':'application/json'}});
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const results: Record<string,unknown> = {};
  try {
    // Import country reference rows first because channels.country_code has a foreign key.
    const countryRes = await fetch('https://iptv-org.github.io/api/countries.json');
    if (!countryRes.ok) throw new Error(`Country directory returned ${countryRes.status}`);
    const rawCountries = await countryRes.json();
    const countryRows = rawCountries.filter((x:any)=>x.code && x.name).map((x:any)=>({code:x.code,name:x.name,flag_emoji:x.flag||null,region:x.region||null,languages:x.languages||[],is_active:true}));
    const {error:countryError}=await supabase.from('countries').upsert(countryRows,{onConflict:'code'});
    if(countryError) throw countryError;
    const countryNames=new Map(countryRows.map((x:any)=>[x.code,x.name]));
    results.countries={received:rawCountries.length,upserted:countryRows.length};

    // Import country reference rows first because channels.country_code has a foreign key.
    const countryRes = await fetch('https://iptv-org.github.io/api/countries.json');
    if (!countryRes.ok) throw new Error(`Country directory returned ${countryRes.status}`);
    const rawCountries = await countryRes.json();
    const countryRows = rawCountries.filter((x:any)=>x.code && x.name).map((x:any)=>({code:x.code,name:x.name,flag_emoji:x.flag||null,region:x.region||null,languages:x.languages||[],is_active:true}));
    const {error:countryError}=await supabase.from('countries').upsert(countryRows,{onConflict:'code'});
    if(countryError) throw countryError;
    const countryNames=new Map(countryRows.map((x:any)=>[x.code,x.name]));
    results.countries={received:rawCountries.length,upserted:countryRows.length};

    // IPTV-org channel metadata is directory data only. No stream URL is activated.
    const chRes = await fetch('https://iptv-org.github.io/api/channels.json');
    if (!chRes.ok) throw new Error(`Channel directory returned ${chRes.status}`);
    const rawChannels = await chRes.json();
    const channelRows = rawChannels.filter((x:any)=>x.id && x.name && x.country && x.is_nsfw!==true).slice(0,20000).map((x:any)=>({
      id:x.id,name:x.name,alt_names:x.alt_names||[],country:countryNames.get(x.country)||x.country,country_code:x.country,
      category:Array.isArray(x.categories)?x.categories[0]||'general':'general',language:Array.isArray(x.languages)?x.languages[0]||null:null,
      logo_url:null,website_url:x.website||null,source_name:'iptv-org',source_record:{owners:x.owners||[],network:x.network||null},
      rights_status:'unreviewed',is_active:true
    }));
    let channelUpserts=0;
    for(let i=0;i<channelRows.length;i+=500){const {error}=await supabase.from('channels').upsert(channelRows.slice(i,i+500),{onConflict:'id'});if(error)throw error;channelUpserts+=Math.min(500,channelRows.length-i);}
    results.channels={received:rawChannels.length,upserted:channelUpserts,playbackEnabled:0};

    const tmdbToken=Deno.env.get('TMDB_API_READ_ACCESS_TOKEN');
    if(tmdbToken){
      const headers={Authorization:`Bearer ${tmdbToken}`,accept:'application/json'};
      const [popular,upcoming,genreResponse]=await Promise.all([
        fetch('https://api.themoviedb.org/3/movie/popular?language=en-US&page=1',{headers}),
        fetch('https://api.themoviedb.org/3/movie/upcoming?language=en-US&page=1',{headers}),
        fetch('https://api.themoviedb.org/3/genre/movie/list?language=en-US',{headers})
      ]);
      if(!popular.ok||!upcoming.ok||!genreResponse.ok)throw new Error('TMDB metadata request failed');
      const [popularData,upcomingData,genreData]=await Promise.all([popular.json(),upcoming.json(),genreResponse.json()]);
      const genreNames=new Map((genreData.genres||[]).map((g:any)=>[g.id,g.name]));
      const list=[...popularData.results,...upcomingData.results];
      const unique=[...new Map(list.map((x:any)=>[x.id,x])).values()];
      const movieRows=unique.map((x:any)=>({id:`tmdb-${x.id}`,tmdb_id:x.id,title:x.title,original_title:x.original_title,overview:x.overview,release_date:x.release_date||null,release_year:x.release_date?Number(x.release_date.slice(0,4)):null,original_language:x.original_language,genres:(x.genre_ids||[]).map((id:number)=>genreNames.get(id)).filter(Boolean),poster_path:x.poster_path,backdrop_path:x.backdrop_path,source_name:'tmdb',availability_status:'metadata_only',rights_status:'unreviewed',is_active:true}));
      const {error}=await supabase.from('movies').upsert(movieRows,{onConflict:'id'});if(error)throw error;
      results.movies={received:movieRows.length,availability:'metadata only; no viewing rights implied'};
    } else results.movies={skipped:'Set TMDB_API_READ_ACCESS_TOKEN in Edge Function secrets'};
    return new Response(JSON.stringify({ok:true,results,notice:'Directory and movie metadata imports do not grant streaming or redistribution rights.'}),{headers:{...cors,'Content-Type':'application/json'}});
  } catch(error){return new Response(JSON.stringify({ok:false,error:String(error)}),{status:500,headers:{...cors,'Content-Type':'application/json'}})}
});
