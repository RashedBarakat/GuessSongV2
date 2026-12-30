// Run with node --test catalog.test.cjs
const test=require("node:test");
const assert=require("node:assert/strict");
const {isMatch,songKeys,discography}=require("./catalog.js");

test("tolerate common typos without accepting arbitrary short guesses",()=>{
  for(const [guess,title] of [["helo","Hello"],["Hlelo","Hello"],["cafe","Café"],["ضليت","ضليتي"],["تشوفني","تشوفنى"],["swift","Swift"],["blnding ligths","Blinding Lights"]])
    assert.ok(isMatch(guess,[title]),title);
  for(const [guess,title] of [["in","It"],["1234","1235"],["bye","hello"],["","Hello"],["hey","her"]])
    assert.ok(!isMatch(guess,[title]),title);
});

const artist={id:3,name:"Example"};
const track=id=>({artist,id,title:"Song "+id});
test("different releases share a key while unrelated artists remain distinct",()=>{
  const keys=new Set(songKeys(track(1)));
  assert.ok(songKeys({...track(2),title:"Song 1 (Live)"}).some(k=>keys.has(k)));
  assert.ok(!songKeys({...track(2),title:"Song 1",artist:{id:8}}).some(k=>keys.has(k)));
});

test("follow release and track pagination, filter unrelated artists and retry errors",async()=>{
  let attempts=0;
  const catalog=discography(artist,async path=>{
    if(path.includes("/top"))return {data:[track(1)]};
    if(path.includes("/albums"))return path.includes("index=")?{data:[{id:9}]}:{data:[{id:8}],next:"?index=1"};
    if(path.includes("/album/8/"))return path.includes("index=")?{data:[track(4)]}:{data:[track(2)],next:"?index=1"};
    if(path.includes("/album/9/"))return {data:[track(5)]};
    if(!attempts++)throw Error("retry");
    return {data:[track(3),{...track(6),artist:{id:7}},{...track(7),readable:false}]};
  });
  await catalog.expand();
  assert.equal(catalog.pending,true);
  assert.deepEqual((await catalog.expand()).map(t=>t.id).sort(),[1,2,3,4,5]);
  assert.equal(catalog.pending,false);
});

test("Arabic, English spellings, and Arabizi agree across regional variants",()=>{
  for(const [title,...guesses] of [
    ["حبيبي","7abibi","habiby","habeebi"],
    ["قلبي","2alby","qalbi","galbi","albi","kalby"],
    ["تملي معاك","tamally maak","tamali ma3ak"],
    ["نور العين","noor el 3ein","nour el ain"],
    ["خلاص","5alas","khalas"],
    ["وحشتيني","wa7ashtiny","wahashteni"],
    ["أنا بحبك","ana ba7ebak","ana bahebak"],
    ["Tamally Maak","tamally ma3ak","تملي معاك"]
  ])for(const guess of guesses)assert.ok(isMatch(guess,[title],true),guess);
  for(const guess of ["hello","hob","7","3","ana bahebak","habibti"])
    assert.ok(!isMatch(guess,["حبيبي"],true),guess);
  assert.ok(!isMatch("bake",["book"]));
});

const vm=require("node:vm");
const fs=require("node:fs");
const context=vm.createContext({});
for(const file of ["catalog.js","providers.js"])
  vm.runInContext(fs.readFileSync(__dirname+"/"+file,"utf8"),context);

test("the same recording has a shared key across providers",()=>{
  const a=songKeys({id:1,artist:{id:101,name:"Beyoncé"},title:"Example"});
  const b=songKeys({id:"au-x",artist:{id:"au-y",name:"Beyonce"},title:"Example (Remastered)"});
  assert.ok(a.some(key=>b.includes(key)));
});
test("era filtering includes boundaries and ignores unknown dates",async()=>{
  const {fitsEra}=context;
  for(const [year,era,expected] of [[1989,1,true],[1990,1,false],[1990,1990,true],[1999,1990,true],
    [2000,1990,false],[2021,2020,true],["",2000,false],["",0,true]])
    assert.equal(fitsEra({release_date:String(year)},era),expected);
  const catalog=discography(artist,async path=>{
    if(path.includes("/albums"))return {data:[{id:1,release_date:"1999"},{id:2,release_date:"2000"}]};
    assert.ok(path.startsWith("/album/1/"));
    return {data:[track(4)]};
  },t=>fitsEra(t,1990));
  assert.equal((await catalog.expand())[0].release_date,"1999");
});
test("lyrics unlock a new word on every attempt and keep title words hidden",()=>{
  for(const line of ["one two three four five secret","one two three four five six seven eight nine secret"]){
    const puzzle=context.lyricPuzzle(line,"Secret");
    let shown=0;
    for(let stage=0;stage<5;stage++){
      const clue=context.lyricLine(puzzle,stage);
      assert.ok(!clue.includes("secret"));
      const count=clue.split(" ").filter(w=>w!=="____").length;
      assert.ok(count>shown);shown=count;
    }
  }
  assert.equal(context.lyricPuzzle("no good","Secret"),undefined);
});
test("performer aliases and featured artists are valid, producers are excluded",()=>{
  const names=context.artistAnswers({artist:{name:"The Example"},contributors:[
    {role:"Featured",name:"Guest"},{role:"Producer",name:"Staff"}]}, {"The Example":["Alias"]});
  for(const name of ["The Example","Example","Guest","Alias"])assert.ok(names.includes(name));
  assert.ok(!names.includes("Staff"));
});

test("each artist has a nonempty unique ID list and appears in exactly one genre folder",()=>{
  const sandbox=vm.createContext({window:{}});
  for(const file of ["songs.js","folders.js","library.js"])
    vm.runInContext(fs.readFileSync(__dirname+"/"+file,"utf8"),sandbox);
  const {ARTIST_GROUPS,FOLDERS,MUSIC_INDEX}=sandbox.window;
  const roster=Object.values(ARTIST_GROUPS).flat().sort();
  const folders=Object.values(FOLDERS).flatMap(l=>Object.values(l).flat()).sort();
  assert.deepEqual(folders,roster);
  assert.deepEqual(Object.keys(MUSIC_INDEX).sort(),roster);
  const tracks=new Set(),artists=new Set();
  for(const [name,[id,,,ids]] of Object.entries(MUSIC_INDEX)){
    assert.ok(Number.isSafeInteger(id)&&!artists.has(id),name);
    artists.add(id);
    assert.ok(ids.length>0,name);
    for(const track of ids){
      assert.ok(Number.isSafeInteger(track)&&track>0&&!tracks.has(track),name);
      tracks.add(track);
    }
  }
  assert.ok(tracks.size>50000);
});

const modes=vm.createContext({window:{},URLSearchParams,AbortSignal});
for(const file of ["library","folders","catalog","providers","modes","false-lyrics"]){
  vm.runInContext(fs.readFileSync(__dirname+"/"+file+".js","utf8"),modes);
  Object.assign(modes,modes.window);
}
test("timeline orders a single artist by year and month, without ties",()=>{
  const song=(id,date,aid=3)=>({...track(id),artist:{id:aid},release_date:date});
  const a=song(1,"2021-11-01"),b=song(2,"2021-02-12"),c=song(3,"2019-12-01");
  const list=modes.timelineTracks(a,[song(4,"2021-11-22"),song(5,"2021-01-01",9),b,c]);
  assert.deepEqual(Array.from(list,t=>t.id),[3,2,1]);
  assert.equal(modes.timelineTracks(a,[song(2,"2021-11-11")]).length,0);
});
test("four distinct choices include the right answer",()=>{
  const options=modes.fourChoices(track(1),[track(1),track(2),track(3),track(4)]);
  assert.equal(new Set(options).size,4);assert.ok(options.includes("Song 1"));
});
test("reverse and simultaneous mixing operate on audio samples",()=>{
  const buf=data=>({numberOfChannels:1,length:data.length,getChannelData:()=>data});
  const a=buf([1,0,0,0]),b=buf([0,1,0,0]);
  const reverse=modes.mixSamples([a],true),both=modes.mixSamples([a,b],false);
  assert.ok(reverse[3]>0&&reverse[0]===0);
  assert.ok(both[0]>0&&both[1]>0&&both[2]===0);
});
test("English and Arabic clue bank contains real catalog IDs and rejects its own paraphrases",()=>{
  const [book,ids,allowed]=vm.runInContext("[clueBook,authoredTracks,riddleArtists]",modes);
  assert.ok(book.length>=120);
  assert.equal(new Set(Object.values(ids).flat()).size,book.length);
  for(const [artist,title,clue,...answers] of book){
    assert.ok(allowed.has(artist),artist);
    assert.ok(ids[artist].every(id=>modes.MUSIC_INDEX[artist][3].includes(id)));
    assert.ok(modes.authored({artist:{name:artist},title}),title);
    assert.ok(!isMatch(clue,answers,true),title);
    assert.ok(isMatch(answers[0],answers),title);
  }
  assert.ok(!allowed.has("Stromae")&&!allowed.has("Luis Fonsi"));
  assert.ok(modes.rewriteLine("Every night I miss you"));
  assert.ok(modes.rewriteLine("كل يوم قلبي معاك يا حبيبي"));
  assert.equal(modes.rewriteLine("Tu es toujours dans mon coeur"),undefined);
  assert.equal(modes.rewriteLine("Quiero bailar toda la noche"),undefined);
});
test("backup supplies lyric clues and respects the primary provider cooldown",async()=>{
  let calls=0;
  modes.fetch=async url=>{
    if(url.includes("lrclib")){calls++;return {status:429,headers:{get:()=>"120"}};}
    return {ok:true,status:200,json:async()=>({lyrics:"Every night I miss you"})};
  };
  for(const id of [1,2])assert.equal((await modes.puzzleFor(track(id),true)).provider,"Lyrics.ovh");
  assert.equal(calls,1);
});

test("vocal presets select the correct answer type and restore the matching label",()=>{
  for(const [id,answer] of [["vocals","title"],["vocals-artist","artist"]]){
    const settings=modes.presetSettings(id);
    assert.equal(settings.mode,"vocals");
    assert.equal(settings.target,answer);
    assert.equal(modes.presetId(answer,"vocals"),id);
  }
  assert.equal(modes.presetId("artist","classic"),"artist");
  assert.equal(modes.presetSettings("artist").mode,"classic");
  assert.equal(modes.presetId("choice","vocals"),"choice");
});

test("teams alternate even after misses and report leads, wins and ties",()=>{
  const rounds=[5,0,2,4].map(points=>({points}));
  assert.equal(modes.teamStandings([],false).current,0);
  assert.equal(modes.teamStandings(rounds.slice(0,3),false).current,1);
  assert.equal(modes.teamStandings(rounds,false).result,"Team 1 leads");
  const final=modes.teamStandings(rounds,true);
  assert.equal(final.result,"Team 1 wins!");
  assert.deepEqual([...final.scores],[7,4]);
  assert.equal(modes.teamStandings(rounds.reverse(),true).result,"Team 2 wins!");
  assert.equal(modes.teamStandings([{points:3},{points:3}],true).result,"Tie game");
});
