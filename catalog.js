// ---------- text matching ----------
function norm(s){
  return (s||"").toLowerCase()
   .replace(/\(.*?\)|\[.*?\]/g," ")
   .replace(/\s-\s.*$/," ")
   .replace(/\b(?:feat|ft)\.?\s+.*$/," ")
   .normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0640\u0300-\u036f]/g,"")
   .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه")
   .replace(/[^\p{L}\p{N}\s]/gu,"").replace(/\s+/g," ").trim();
}
// Optimal string alignment distance counts a swapped pair as one typo.
function lev(a,b){
  let older,prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const row=[i];
    for(let j=1;j<=b.length;j++){
      row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1]));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])
        row[j]=Math.min(row[j],older[j-2]+1);
    }
    older=prev;prev=row;
  }
  return prev[b.length];
}
function isMatch(guess,answers){
  const compact=x=>norm(x).replace(/\s/g,"");
  const g=compact(guess);
  return !!g&&answers.some(x=>{
    const n=compact(x);
    if(!n)return false;
    if(g===n)return true;
    if(/^\d+$/.test(n)||g.length<3)return false;
    const tolerance=n.length<4?0:n.length<9?1:n.length<15?2:3;
    return Math.abs(g.length-n.length)<=tolerance&&lev(g,n)<=tolerance;
  });
}

// Load more of a discography each time the artist is drawn.
function shuffled(items){
  const a=[...items];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function songKeys(t){
  const keys=["id:"+t.id];
  if(t.isrc)keys.push("isrc:"+t.isrc);
  const title=norm(t.title_short||t.title).replace(/\s/g,"");
  if(title)keys.push("song:"+(t.artist.id||norm(t.artist.name))+":"+title);
  return keys;
}

function discography(art,request){
  const tracks=new Map(), albums=new Set();
  const base="/artist/"+art.id;
  const pages=[base+"/top?limit=100",base+"/albums?limit=100",
    "/search?q="+encodeURIComponent('artist:"'+art.name+'"')+"&limit=100"];
  const releases=[];
  const complete=new Set();
  async function read(path){
    const page=await request(path);
    if(!Array.isArray(page.data))throw Error("Invalid page");
    complete.add(path);
    const queue=path.startsWith("/album/")?releases:pages;
    if(page.next && page.data.length){
      const next=new URL(page.next,"https://api.deezer.com");
      const index=Number(next.searchParams.get("index"));
      const more=path.split("&index=")[0]+"&index="+index;
      if(index>0&&!complete.has(more))queue.push(more);
    }
    if(path.startsWith(base+"/albums")){
      for(const album of shuffled(page.data)){
        if(albums.has(album.id))continue;
        albums.add(album.id);
        releases.push("/album/"+album.id+"/tracks?limit=100");
      }
    }else{
      for(const t of page.data){
        if(!t.id||!t.artist||t.readable===false)continue;
        if(![t.artist,...(t.contributors||[])].some(a=>a.id===art.id||a.name===art.name))continue;
        tracks.set(t.id,t);
      }
    }
  }
  async function batch(queue,count){
    const paths=queue.splice(0,count);
    const results=await Promise.allSettled(paths.map(read));
    results.forEach((result,i)=>{if(result.status==="rejected")queue.push(paths[i]);});
    return results.some(r=>r.status==="fulfilled");
  }
  return {
    get pending(){return !!(pages.length||releases.length);},
    async expand(){
      const ok=await batch(pages,3);
      const loaded=await batch(releases,3);
      if(!ok&&!loaded&&!tracks.size)throw Error("No catalog");
      return [...tracks.values()];
    }
  };
}

if(typeof module!=="undefined")module.exports={isMatch,songKeys,discography};
