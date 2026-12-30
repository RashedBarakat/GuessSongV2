// Optional catalogs use public read-only endpoints. Keep playback and answer
// checking on the same normalized track structure as the main catalog.
const audiusApi="https://api.audius.co/v1";
const additionalTracks=new Map();
async function requestList(url){
  const res=await fetch(url,{signal:AbortSignal.timeout(5000)});
  if(!res.ok)throw Error("Catalog temporarily unavailable");
  const body=await res.json();
  return Array.isArray(body)?body:body.data;
}
async function audiusTracks(name){
  const key=name||"__trending";
  if(additionalTracks.has(key))return additionalTracks.get(key);
  let path="/tracks/trending?limit=100";
  if(name){
    const users=await requestList(audiusApi+"/users/search?query="+encodeURIComponent(name));
    const user=users.find(a=>a.is_verified&&norm(a.name)===norm(name)&&a.track_count);
    if(!user){additionalTracks.set(key,[]);return [];}
    path="/users/"+encodeURIComponent(user.id)+"/tracks?limit=100";
  }
  const tracks=(await requestList(audiusApi+path))
    .filter(t=>t.is_streamable&&!t.is_stream_gated&&!t.is_unlisted&&!t.stream_conditions&&
      t.duration>=30&&t.duration<=600&&t.user?.name&&t.title&&t.permalink?.startsWith("/"))
    .map(t=>{
      const artist=t.user.name.trim();
      const parts=t.title.split(/\s+[-–—]\s+/);
      if(parts.length>1&&norm(parts[0])===norm(artist))parts.shift();
      if(parts.length>1&&norm(parts.at(-1))===norm(artist))parts.pop();
      return {
        provider:"Audius",id:"au-"+t.id,artist:{id:"au-"+t.user.id,name:artist},
        title:parts.join(" - ").trim(),duration:t.duration,isrc:t.isrc,
        release_date:t.release_date||"",album:{cover_big:t.artwork?.["480x480"]},
        preview:audiusApi+"/tracks/"+encodeURIComponent(t.id)+"/stream",
        link:"https://audius.co"+t.permalink
      };
    });
  additionalTracks.set(key,tracks);
  return tracks;
}

function yearOf(t){
  return parseInt((t.release_date||t.album?.release_date||"").slice(0,4),10);
}
function fitsEra(t,era){
  if(!era)return true;
  const year=yearOf(t);
  return era===1?year>=1900&&year<1990:year>=era&&year<era+10;
}
function lyricPuzzle(text,title){
  const titleWords=new Set(norm(title).split(" "));
  const candidates=[];
  for(const line of text.split(/\r?\n/)){
    const words=line.trim().split(/\s+/);
    if(words.length<5||words.length>10||/[\[\]<>]|https?:|www\.|@/.test(line))continue;
    const hints=[];
    words.forEach((word,i)=>{
      const w=norm(word);
      if(w&&!titleWords.has(w))hints.push(i);
    });
    if(hints.length>=5)candidates.push({words,hints:shuffled(hints)});
  }
  const richer=candidates.filter(c=>c.hints.length>=7);
  const pick=shuffled(richer.length?richer:candidates)[0];
  if(!pick)return;
  // Solo still gets its random clue. Party play can advance through the
  // existing eligible lines in order, without making more provider requests.
  if(typeof partyHost!=="undefined"&&partyHost)return {...pick,lines:candidates};
  return pick;
}
function lyricLine(puzzle,stage){
  const {words,hints}=puzzle;
  const start=Math.min(hints.length-4,3);
  const open=new Set(hints.slice(0,start+Math.floor(stage*(hints.length-start)/4)));
  return words.map((word,i)=>open.has(i)?word:"____").join(" ");
}
const noLyrics=new Set();
const retryLyrics={lrc:0,ovh:0};
async function lyricsRequest(provider,url){
  if(Date.now()<retryLyrics[provider])return null;
  try{
    const res=await fetch(url,{signal:AbortSignal.timeout(3600)});
    if(res.status===429){
      const limit=res.headers.get("Retry-After");
      const seconds=Number(limit)||((Date.parse(limit)-Date.now())/1000)||60;
      retryLyrics[provider]=Date.now()+Math.max(60,seconds)*1000;
      return null;
    }
    if(res.status===404)return [];
    if(!res.ok)return null;
    return await res.json();
  }catch{return null;}
}
async function puzzleFor(t,riddle=false){
  const title=t.title_short||t.title;
  const params=new URLSearchParams({artist_name:t.artist.name,track_name:title});
  const rows=await lyricsRequest("lrc","https://lrclib.net/api/search?"+params);
  const make=text=>riddle?lyricRiddle(text):lyricPuzzle(text,title);
  for(const row of Array.isArray(rows)?rows:[]){
    if(!row.plainLyrics||row.instrumental||norm(row.artistName)!==norm(t.artist.name)||
       norm(row.trackName)!==norm(title))continue;
    if(t.duration&&row.duration&&Math.abs(t.duration-row.duration)>15)continue;
    const puzzle=make(row.plainLyrics);
    if(puzzle)return {...puzzle,provider:"LRCLIB"};
  }
  const parts=[t.artist.name,title].map(encodeURIComponent);
  const backup=await lyricsRequest("ovh","https://api.lyrics.ovh/v1/"+parts.join("/"));
  if(backup?.lyrics){
    const text=backup.lyrics.replace(/^Paroles de la chanson .*? par .*?(?:\r?\n|$)/i,"");
    const puzzle=make(text);
    if(puzzle)return {...puzzle,provider:"Lyrics.ovh"};
  }
  // A provider timeout or rate limit must not mark a track permanently unavailable.
  if(rows&&backup)(riddle?noRiddle:noLyrics).add(t.id);
}
function artistAnswers(t,aliases){
  const names=[t.artist.name,...(t.contributors||[]).filter(c=>c.role==="Main"||c.role==="Featured").map(c=>c.name)];
  return names.flatMap(name=>[name,name.replace(/^the\s+/i,""),...(aliases[name]||[])]);
}
