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
