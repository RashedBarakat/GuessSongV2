// Presets share the existing challenge, source filters and run history.
const presets=[
  ["title","Classic","Name the song from a short clip.","music"],
  ["choice","Multiple Choice","Pick one of four titles. Use 50/50 once.","sliders"],
  ["reverse","Reverse","Recognize a clip played backwards.","restart"],
  ["cover","Album Cover","Name the album as tiles disappear.","disc"],
  ["timeline","Artist Timeline","Order one artist’s releases by year and month.","calendar"],
  ["double","Double Trouble","Hear two songs together. Name both.","audio"],
  ["false","False Lyrics","Restore the lyric in English or Arabic.","music"],
  ["artist","Guess the Artist","Identify the performer.","artists"],
  ["lyrics","Lyrics","Identify the song from a line of lyrics.","help"],
  ["instrumental","Instrumental","Name the song without vocals.","volume"],
  ["vocals","Vocals Only (Song)","Name the song from the isolated vocals.","music"],
  ["vocals-artist","Vocals Only (Artist)","Identify the singer from the isolated vocals.","artists"]
];
const audioModes=["classic","vocals","instrumental","reverse"];
const targets=["title","artist","lyrics","false","cover","timeline","choice","double"];
const visual=()=>["cover","timeline","lyrics","false"].includes(target);
const fixedAudio=()=>visual()||target==="double";
function presetSettings(id){
  if(id==="vocals-artist")return {target:"artist",mode:"vocals"};
  return {target:targets.includes(id)?id:"title",mode:audioModes.includes(id)?id:"classic"};
}
function presetId(answer=target,audioStyle=mode){
  if(answer==="artist"&&audioStyle==="vocals")return "vocals-artist";
  return answer==="title"&&audioStyle!=="classic"?audioStyle:answer;
}
function initModes(){
  for(const [id,name,description,symbol] of presets){
    const b=document.createElement("button");
    b.dataset.preset=id;
    b.innerHTML=icon(symbol)+"<span>"+name+"<small>"+description+"</small></span>";
    b.onclick=()=>{
      $("modes").close();
      const settings=presetSettings(id);
      if(target===settings.target&&mode===settings.mode)return;
      target=settings.target;
      mode=settings.mode;
      store.set("target",target);store.set("mode",mode);
      rebuild();saveRun();newRound();
    };
    $("presetList").append(b);
  }
  $("changeMode").onclick=()=>{
    stopClip();$("modes").showModal();
    $("presetList").querySelector('[aria-pressed="true"]')?.focus();
  };
  $("closeModes").onclick=()=>$("modes").close();
}
function reflectMode(){
  const id=presetId();
  $("modeName").textContent=presets.find(row=>row[0]===id)[1];
  for(const button of $("presetList").children)button.setAttribute("aria-pressed",button.dataset.preset===id);
  $("mode").disabled=fixedAudio();
  $("mode").value=visual()?"silent":target==="double"?"mix":mode;
}
const titleOf=t=>t.title_short||t.title;
function sameSong(a,b){
  return songKeys(a).some(key=>songKeys(b).includes(key))||norm(titleOf(a))===norm(titleOf(b));
}
function releaseMonth(t){
  const date=t.release_date||t.album?.release_date||"";
  return /^\d{4}-(0[1-9]|1[0-2])(?:-|$)/.test(date)?date.slice(0,7):"";
}
function monthLabel(t){
  const [y,m]=releaseMonth(t).split("-");
  return ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m-1]+" "+y;
}
function timelineTracks(first,others){
  if(!releaseMonth(first))return [];
  const tracks=[first];
  for(const t of others){
    if(!t||t.artist?.id!==first.artist.id||!releaseMonth(t))continue;
    if(tracks.some(a=>sameSong(a,t)||releaseMonth(a)===releaseMonth(t)))continue;
    tracks.push(t);
    if(tracks.length===3)break;
  }
  return tracks.length>1?tracks.sort((a,b)=>releaseMonth(a).localeCompare(releaseMonth(b))):[];
}
async function detailsFor(list,first,token){
  const items=shuffled(list.filter(t=>t.id!==first.id&&!used(t)&&!seen.has("id:"+t.id)));
  const result=[];
  const size=target==="timeline"?4:1;
  for(let i=0;i<Math.min(items.length,8);i+=size){
    const batch=await Promise.allSettled(items.slice(i,i+size).map(t=>t.provider?t:dz("/track/"+t.id)));
    if(token!==generation)return [];
    for(const {value:t} of batch){
      if(t?.preview&&t.readable!==false&&fitsEra(t,era)&&!used(t)&&!sameSong(first,t))result.push(t);
    }
    if(target==="timeline"?timelineTracks(first,result).length===3:result.length)break;
  }
  return result;
}
async function companion(first,source,list,token){
  // Prefer another selected artist, then fall back to the original pool.
  const alternatives=shuffled(SRC.filter(s=>s.t==="artist"&&s.v!==source.v&&!s.exhausted)).slice(0,2);
  for(const s of [...alternatives,source]){
    if(token!==generation)break;
    try{
      const candidates=s===source?list:await loadSource(s);
      const [second]=await detailsFor(candidates,first,token);
      if(second)return second;
    }catch{}
  }
}
function fourChoices(track,candidates){
  const titles=new Map();
  for(const t of [track,...candidates]){
    const title=titleOf(t),key=norm(title).replace(/\s/g,"");
    if(key&&!titles.has(key))titles.set(key,title);
    if(titles.size===4)break;
  }
  if(titles.size!==4||!Array.from(titles.values()).includes(titleOf(track)))return [];
  return shuffled([...titles.values()]);
}
async function choiceTitles(t,list){
  let pool=list.filter(a=>a.title);
  if(!t.provider&&pool.length<5){
    const key="options:"+t.artist.id;
    try{
      cache[key]??=(await dz("/artist/"+t.artist.id+"/top?limit=50")).data;
      pool=pool.concat(cache[key]);
    }catch{}
  }
  const answers=fourChoices(t,shuffled(pool));
  if(answers.length)return answers;
  cache.optionsChart??=(await dz("/chart/0/tracks?limit=100")).data;
  return fourChoices(t,[...shuffled(pool),...shuffled(cache.optionsChart)]);
}
function coverKey(t){
  return "album:"+norm(t.artist.name)+":"+norm(t.album?.title);
}
async function extraRound(t,source,list,token){
  if(target==="false"){
    const riddle=authored(t)||await puzzleFor(t,true);
    return riddle?{riddle}:null;
  }
  if(target==="timeline"){
    if(!releaseMonth(t)||t.artist.id!==artInfo[source.v]?.id)return null;
    const tracks=timelineTracks(t,await detailsFor(list,t,token));
    if(!tracks.length)return null;
    return {tracks,order:[],tiles:shuffled(tracks)};
  }
  if(target==="double"){
    const other=await companion(t,source,list,token);
    if(!other)return null;
    return {tracks:[t,other],solved:new Set()};
  }
  if(target==="choice"){
    const options=await choiceTitles(t,list);
    return options.length?{options}:null;
  }
  if(target==="cover"){
    if(!norm(t.album?.title)||!cover(t)||seen.has(coverKey(t))||cover(t).includes("/cover//"))return null;
    const img=new Image();
    img.src=t.album.cover_big||cover(t);
    try{await img.decode();}catch{return null;}
    return {img,tiles:shuffled(Array.from({length:25},(_,i)=>i))};
  }
  return {};
}

// Decode only for the audio puzzles. A single mixed WAV keeps both clips
// sample-aligned and uses the existing play, pause, volume and timer controls.
function mixSamples(buffers,backwards){
  const count=Math.min(44100*30,...buffers.map(b=>b.length));
  const mix=new Float32Array(count);
  for(const b of buffers){
    const left=b.getChannelData(0),right=b.getChannelData(b.numberOfChannels-1);
    let energy=0;
    for(let i=0;i<count;i+=12)energy+=(left[i]+right[i])**2;
    const gain=Math.min(6,.15/Math.sqrt(energy*12/count+1e-10))/buffers.length;
    for(let i=0;i<count;i++)mix[backwards?count-1-i:i]+=(left[i]+right[i])*gain;
  }
  return mix;
}
function wavFile(samples){
  const bytes=new ArrayBuffer(44+2*samples.length),view=new DataView(bytes);
  const label=(i,s)=>[...s].forEach((c,j)=>view.setUint8(i+j,c.charCodeAt(0)));
  label(0,"RIFF");view.setUint32(4,bytes.byteLength-8,true);label(8,"WAVEfmt ");
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,44100,true);view.setUint32(28,88200,true);
  view.setUint16(32,2,true);view.setUint16(34,16,true);label(36,"data");
  view.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++)view.setInt16(44+2*i,32767*Math.max(-1,Math.min(1,samples[i])),true);
  return new Blob([bytes],{type:"audio/wav"});
}
async function audioPuzzle(tracks,signal){
  const context=new OfflineAudioContext(2,1,44100);
  const buffers=await Promise.all(tracks.map(async t=>{
    const res=await fetch(t.preview,{signal:AbortSignal.any([signal,AbortSignal.timeout(16000)])});
    if(!res.ok)throw Error("Clip unavailable");
    return context.decodeAudioData(await res.arrayBuffer());
  }));
  signal.throwIfAborted();
  return URL.createObjectURL(wavFile(mixSamples(buffers,tracks.length===1)));
}

function resetPuzzle(){
  document.body.removeAttribute("data-puzzle");
  for(const id of ["coverBoard","dateBoard","choices","bonusAnswer","wordHints"]){
    $(id).replaceChildren();$(id).hidden=true;
  }
  $("hint").hidden=$("skip").hidden=false;
  $("clue").querySelector("small").textContent="LYRICS FROM LRCLIB";
}
function tileReveal(){
  const visible=[4,8,13,18,23][stage];
  for(const [i,tile] of Array.from($("coverBoard").querySelectorAll("i")).entries()){
    tile.style.opacity=round.tiles[i]<visible?"0":"1";
  }
}
function drawOrder(){
  const board=$("dateBoard");
  board.replaceChildren();
  const label=document.createElement("strong");
  label.textContent=round.track.artist.name;
  board.append(label);
  for(const song of round.tiles){
    const row=document.createElement("button");
    const rank=round.order.indexOf(song);
    const badge=document.createElement("b");
    badge.textContent=rank<0?"·":rank+1;
    row.setAttribute("aria-pressed",rank>=0);
    row.append(badge,titleOf(song));
    row.onclick=()=>{
      if(done)return;
      if(rank<0)round.order.push(song);else round.order.splice(rank,1);
      drawOrder();
    };
    board.append(row);
  }
  const check=document.createElement("button");
  check.className="primary";
  check.textContent="Check order";
  check.disabled=round.order.length!==round.tracks.length;
  check.onclick=()=>finish(round.order.every((t,i)=>t===round.tracks[i]));
  board.append(check);
}
function drawChoices(){
  $("choices").hidden=false;
  for(const title of round.options){
    const b=document.createElement("button");
    b.textContent=title;b.dir="auto";
    b.onclick=()=>{
      if(done||b.disabled)return;
      if(title===titleOf(round.track)){hist("ok",title);finish(true);return;}
      b.disabled=true;b.className="wrong";hist("bad",title);sfx("bad");
      const remaining=$("choices").querySelectorAll("button:enabled").length;
      if(remaining<=2)$("hint").disabled=true;
      if(remaining===1){finish(false);return;}
      advance();setMsg("Try the longer clip and choose again.","bad");
    };
    $("choices").append(b);
  }
}
function halfHint(){
  const wrong=Array.from($("choices").querySelectorAll("button:enabled")).filter(b=>b.textContent!==titleOf(round.track));
  for(const btn of shuffled(wrong).slice(1))btn.disabled=true;
  $("hint").disabled=true;
  hist("skip","50/50");advance();setMsg("Two options left. Listen again.");
}
function displayPuzzle(){
  document.body.dataset.puzzle=target;
  if(visual())document.body.classList.add("lyricRound");
  const t=round.track;
  if(target==="cover"){
    $("coverBoard").hidden=false;
    round.img.alt="Mystery album";
    $("coverBoard").append(round.img);
    for(let i=0;i<25;i++)$("coverBoard").append(document.createElement("i"));
    tileReveal();
    $("skip").textContent="More tiles";
    $("guess").placeholder="Enter the album title…";
    $("mystery").textContent="NAME THE ALBUM";
    setMsg("Reveal more tiles with each miss.");
  }else if(target==="timeline"){
    $("dateBoard").hidden=false;
    $("mystery").textContent="OLDEST → NEWEST";
    $("hint").hidden=true;$("skip").textContent="Give up";
    drawOrder();
    setMsg("Tap the songs from oldest to newest. Tap again to undo.");
  }else if(target==="choice"){
    $("hint").textContent="50/50 · 1 try";
    drawChoices();setMsg("Press play, then pick the song title.");
  }else if(target==="double"){
    $("mystery").textContent="DOUBLE TROUBLE · 0 / 2";
    $("guess").placeholder="Enter either song title…";
    $("hint").textContent="Artists · 1 try";
    setMsg("Two songs at once. Submit one title at a time.");
  }else if(target==="false"){
    $("clue").hidden=false;
    $("clue").querySelector("small").textContent="FALSE LYRICS";
    $("wordHints").hidden=false;
    $("mystery").textContent="RESTORE THE ORIGINAL WORDS";
    $("guess").placeholder="Type the real lyric…";
    $("skip").textContent="More letters";
    showRiddle();
    setMsg("Rewrite this clue as the original lyric. Each blank is one word.");
  }
  if(target==="cover"||target==="false"||target==="double")$("guess").setAttribute("aria-label",$("guess").placeholder);
}
function matchPair(guess){
  const tracks=round.tracks;
  const exact=tracks.find(t=>norm(titleOf(t))===norm(guess));
  const hit=exact||tracks.find(t=>isMatch(guess,[t.title,t.title_short],round.arabic));
  if(!hit)return false;
  $("guess").value="";
  if(round.solved.has(hit)){setMsg("Already found. Name the other song.");return true;}
  round.solved.add(hit);hist("ok",titleOf(hit));
  if(round.solved.size===2){finish(true);return true;}
  songKeys(hit).forEach(k=>seen.add(k));saveRun();
  $("mystery").textContent="DOUBLE TROUBLE · 1 / 2";
  $("guess").placeholder="Name the second song…";
  setMsg("One down! Find the other song.","ok");
  return true;
}
function extraReveal(){
  document.body.removeAttribute("data-puzzle");
  for(const id of ["coverBoard","dateBoard","choices"])$(id).hidden=true;
  const area=$("bonusAnswer");
  if(target==="cover"){
    $("rt").textContent=round.track.album.title;
    $("ral").textContent="Preview · "+titleOf(round.track);
  }
  if(round.riddle){
    area.hidden=false;
    area.textContent="“"+round.riddle.answers[0]+"”";
  }
  if(round.tracks){
    area.hidden=false;
    for(const t of round.tracks){
      const button=document.createElement("button");
      button.textContent="▶ "+(target==="timeline"?monthLabel(t):t.artist.name)+" · "+titleOf(t);
      button.onclick=()=>{
        stopClip();audio.src=t.preview;
        $("art").src=cover(t);$("rt").textContent=titleOf(t);$("ra").textContent=t.artist.name;
        $("ral").textContent=t.album?.title||"";
        $("dzlink").href=t.link;$("dzlink").textContent="Listen on "+(t.provider||"Deezer")+" ↗";
        playClip(30);
      };
      area.append(button);
    }
  }
  if(mode==="reverse"||target==="double")audio.src=round.track.preview;
}

// Each completed round belongs to one team, even when it scored zero.
function teamStandings(log,finished){
  const scores=[0,0];
  log.forEach((r,i)=>scores[i%2]+=r.points);
  const result=scores[0]===scores[1]?"Tie game":"Team "+(scores[0]>scores[1]?1:2)+(finished?" wins!":" leads");
  return {scores,result,current:log.length%2};
}
