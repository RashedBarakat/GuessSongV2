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
