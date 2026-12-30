// Language and genre views contain no images. Only visible artist tiles request a thumbnail.
let draft,language="",genre="",selectedOnly=false,remoteResults=[],searchVersion=0;
const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const picIO=new IntersectionObserver(entries=>{
  for(const e of entries){
    if(!e.isIntersecting||!$("picker").open||!e.target.isConnected)continue;
    picIO.unobserve(e.target);
    const url=artInfo[e.target.dataset.n]?.pic;
    if(!url)continue;
    const img=new Image();img.alt="";img.decoding="async";
    img.onload=()=>e.target.replaceChildren(img);
    img.src=url;
  }
},{root:$("pkGrid")});
const searchKey=s=>norm(s).replace(/\s/g,"");
const searchNames=new Map();
function queryMatches(a,q){
  if(!searchNames.has(a))searchNames.set(a,[a,artInfo[a]?.name,...(ALIASES[a]||[])].filter(Boolean).map(searchKey));
  return searchNames.get(a).some(s=>s.includes(q));
}
function folderMembers(lang,sub){
  if(lang==="Added")return custom;
  if(!lang)return ALL_ARTISTS;
  return (sub?FOLDERS[lang][sub]:Object.values(FOLDERS[lang]).flat()).filter(n=>artInfo[n]?.ids?.length);
}
function visible(){
  const q=searchKey($("pkSearch").value);
  const names=q?[...new Set([...ALL_ARTISTS.filter(a=>queryMatches(a,q)),...remoteResults])]:selectedOnly?[...draft.artists]:folderMembers(language,genre);
  return names.filter(a=>artInfo[a]?.ids?.length&&(!selectedOnly||draft.artists.has(a)));
}
function card(a){
  const on=draft.artists.has(a),count=artInfo[a].ids.length;
  return `<button class="ac${on?" on":""}" data-a="${esc(a)}" role="checkbox" aria-checked="${on}">
    <span class="ck">✓</span><span class="pic" data-n="${esc(a)}">${esc(a[0])}</span>
    <span class="nm" dir="auto">${esc(a)}</span><small>${count} song${count===1?"":"s"}</small></button>`;
}
function folder(name){
  const safe=esc(name);
  return `<div class="folder">
    <label class="folderCheck"><input type="checkbox" data-check="${safe}" aria-label="All artists in ${safe}"></label>
    <button data-folder="${safe}">${icon("folder")}<span>${safe}<small></small></span>›</button>
  </div>`;
}
function membersForBox(box){
  const name=box.dataset.check;
  return language?folderMembers(language,name):folderMembers(name);
}
function syncBox(box){
  const list=membersForBox(box);
  const count=list.filter(a=>draft.artists.has(a)).length;
  box.disabled=!list.length;
  box.checked=count>0&&count===list.length;
  box.indeterminate=count>0&&count<list.length;
  box.closest(".folder").querySelector("small").textContent=
    list.length+(list.length===1?" artist":" artists")+" · "+count+" selected";
}
$("pkGrid").onchange=e=>{
  const box=e.target.closest("[data-check]");
  if(!box)return;
  for(const a of membersForBox(box)){
    if(box.checked)draft.artists.add(a);
    else draft.artists.delete(a);
  }
  syncBox(box);
  updateCount();
};
function updateCount(){
  $("pkCount").textContent=draft.artists.size+" selected";
  const ok=draft.audius||draft.artists.size||draft.songs||draft.chart;
  $("pkHint").textContent=ok?"Selections saved on this device.":"Pick an artist or music source.";
  $("pkSave").disabled=!ok;
}
function renderGrid(){
  picIO.disconnect();
  const grid=$("pkGrid"),q=searchKey($("pkSearch").value);
  const folders=!q&&!selectedOnly&&!genre&&language!=="Added";
  $("tabs").innerHTML='<button data-home>Browse</button>'+
    (!q&&language?' <span>›</span><button data-up>'+esc(language)+'</button>':"")+
    (q?'<span>› Search results</span>':genre?'<span>› '+esc(genre)+'</span>':"")+
    '<button data-selected class="'+(selectedOnly?"active":"")+'">Selected</button>';
  $("remote").hidden=!q;
  grid.classList.toggle("folders",folders);
  if(folders){
    const keys=language?Object.keys(FOLDERS[language]):[...Object.keys(FOLDERS),...(custom.length?["Added"]:[])];
    grid.innerHTML=keys.map(folder).join("");
    grid.querySelectorAll("[data-check]").forEach(syncBox);
  }else{
    const list=visible().sort((a,b)=>a.localeCompare(b));
    grid.innerHTML=list.map(card).join("")||'<div class="empty">No artists found.</div>';
    grid.querySelectorAll(".pic").forEach(el=>picIO.observe(el));
  }
  grid.scrollTop=0;updateCount();
}
function openPicker(){
  stopClip();
  draft={audius:sel.audius,artists:new Set(sel.artists),songs:sel.songs,chart:sel.chart};
  for(const [id,key] of [["optAudius","audius"],["optSongs","songs"],["optChart","chart"]]){
    $(id).checked=draft[key];$(id).onchange=e=>{draft[key]=e.target.checked;updateCount();};
  }
  language=genre=$("pkSearch").value="";selectedOnly=false;remoteResults=[];searchVersion++;
  $("picker").showModal();renderGrid();
}
$("pkGrid").onclick=e=>{
  const f=e.target.closest("[data-folder]");
  if(f){if(language)genre=f.dataset.folder;else language=f.dataset.folder;renderGrid();return;}
  const tile=e.target.closest("[data-a]");if(!tile)return;
  const a=tile.dataset.a,on=!draft.artists.has(a);
  if(on)draft.artists.add(a);else draft.artists.delete(a);
  tile.classList.toggle("on",on);tile.setAttribute("aria-checked",on);updateCount();
};
$("tabs").onclick=e=>{
  const b=e.target.closest("button");if(!b)return;
  selectedOnly=b.hasAttribute("data-selected")&&!selectedOnly;
  if(!b.hasAttribute("data-up"))language="";
  $("pkSearch").value=genre="";remoteResults=[];searchVersion++;renderGrid();
};
$("pkSearch").oninput=()=>{selectedOnly=false;remoteResults=[];searchVersion++;renderGrid();};
$("pkAll").onclick=()=>{visible().forEach(a=>draft.artists.add(a));renderGrid();};
$("pkNone").onclick=()=>{visible().forEach(a=>draft.artists.delete(a));renderGrid();};
$("pkCancel").onclick=()=>$("picker").close();
$("picker").onclose=()=>{picIO.disconnect();searchVersion++;};
$("pkSave").onclick=()=>{
  for(const a of draft.artists){
    if(!ALL_ARTISTS.includes(a)&&artInfo[a]?.ids?.length){custom.push(a);ALL_ARTISTS.push(a);}
  }
  sel={artists:[...draft.artists],audius:draft.audius,songs:draft.songs,chart:draft.chart};
  store.set("custom",custom);store.set("artInfo",Object.fromEntries(custom.map(n=>[n,artInfo[n]])));
  store.set("artists",sel.artists);store.set("optAudius",sel.audius);
  store.set("optSongs",sel.songs);store.set("optChart",sel.chart);
  $("picker").close();rebuild();if(!window.scoring)newRound();
};
$("artistsBtn").onclick=openPicker;
$("remote").onclick=async()=>{
  const q=$("pkSearch").value.trim(),version=++searchVersion;
  if(!q)return;
  $("remote").disabled=true;$("pkHint").textContent="Checking for playable songs…";
  try{
    const r=await dz("/search/artist?q="+encodeURIComponent(q)+"&limit=9");
    const names=[];
    for(let i=0;i<r.data.length;i+=3){
      if(version!==searchVersion)return;
      await Promise.allSettled(r.data.slice(i,i+3).map(async a=>{
        const known=ALL_ARTISTS.find(n=>artInfo[n].id===a.id);
        if(known){names.push(known);return;}
        if(artInfo[a.name]?.id===a.id){names.push(a.name);return;}
        if(!a.name||Object.hasOwn(Object.prototype,a.name)||artInfo[a.name])return;
        const info=await checkArtist(a);
        if(!info||version!==searchVersion)return;
        artInfo[a.name]=info;names.push(a.name);
      }));
    }
    if(version!==searchVersion)return;
    remoteResults=names;renderGrid();
    if(!names.length)$("pkHint").textContent="No more artists with playable songs found.";
  }catch{if(version===searchVersion)$("pkHint").textContent="Search unavailable. Please retry.";}
  finally{$("remote").disabled=false;}
};
