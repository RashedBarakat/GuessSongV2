// Each clue asks for a short original phrase. Other songs can use phrases
// matched directly against their lyric sheet, without showing the rest.
const clueBook=[
  ["Coldplay","A Sky Full of Stars","In a night sky crowded with distant suns","In a sky full of stars","A sky full of stars"],
  ["Coldplay","Yellow","Lift your gaze to the lights in the night sky","Look at the stars"],
  ["Coldplay","Fix You","A trail of lights will lead you back to your doorstep","Lights will guide you home"],
  ["Coldplay","The Scientist","Not a single person promised this would be simple","Nobody said it was easy"],
  ["Coldplay","Viva La Vida","There was a time when the whole planet answered to me","I used to rule the world"],
  ["Adele","Hello","Greetings from the far side of the divide","Hello from the other side"],
  ["Adele","Someone Like You","I’ll meet another person who reminds me of you","I'll find someone like you"],
  ["Adele","Rolling in the Deep","A blaze has just begun inside my chest","There's a fire starting in my heart"],
  ["Taylor Swift","Love Story","We were both kids the first time you caught my eye","We were both young when I first saw you"],
  ["Taylor Swift","Blank Space","I’ve left an empty spot waiting for a name","I've got a blank space","Got a blank space"],
  ["Taylor Swift","You Belong With Me","Your place is right here beside me","You belong with me"],
  ["Ed Sheeran","Shape of You","I’ve fallen for the outline of your silhouette","I'm in love with the shape of you"],
  ["Ed Sheeran","Perfect","I discovered a romance of my own","I found a love for me"],
  ["Bruno Mars","Just the Way You Are","There isn’t a single thing I’d alter","There's not a thing that I would change"],
  ["Bruno Mars","The Lazy Song","My plans for today involve absolutely zero effort","Today I don't feel like doing anything"],
  ["Rihanna","Diamonds","Glitter with the brilliance of a precious stone","Shine bright like a diamond"],
  ["Rihanna","Umbrella","There’s room beneath my rain shelter for you","You can stand under my umbrella"],
  ["The Weeknd","Blinding Lights","The glare has taken away my sight","I'm blinded by the lights"],
  ["The Weeknd","Save Your Tears","Put those drops of sadness aside until tomorrow","Save your tears for another day"],
  ["Imagine Dragons","Radioactive","I open my eyes surrounded by cinders and dirt","I'm waking up to ash and dust"],
  ["Lady Gaga","Bad Romance","Give me your affection along with all your payback","I want your love and I want your revenge"],
  ["Billie Eilish","Ocean Eyes","A pair of eyes as deep and blue as the sea","Those ocean eyes","Your ocean eyes"],
  ["Queen","Bohemian Rhapsody","Am I actually living this, or imagining it?","Is this the real life is this just fantasy"],
  ["Queen","We Will Rock You","Together we’ll make the ground shake beneath you","We will we will rock you"],
  ["The Beatles","Yesterday","Every trouble of mine once felt miles away","All my troubles seemed so far away"],
  ["Michael Jackson","Billie Jean","She claims the child is mine, but I deny it","The kid is not my son"],
  ["Linkin Park","In the End","After all that effort, it makes no difference","It doesn't even matter"],
  ["Ariana Grande","Thank U, Next","I appreciate the memories. Who’s up now?","Thank u next","Thank you next"],
  ["Amr Diab","Tamally Maak","في كل لحظة أنا بجانبك","تملي معاك","Tamally Maak"],
  ["Amr Diab","Nour El Ein","يا حبيبي يا ضيّ عيوني","حبيبي يا نور العين","Habibi ya nour el ein"],
  ["Amr Diab","Amarain","بشوف بدرين بعينيّ","قمرين دول ولا عينيك","Amarein dol wala eineik"],
  ["Sherine","Sabry Aalil","ما عنديش كتير من طولة البال","صبري قليل","Sabry aleel"],
  ["Sherine","3la Bali","حاضر في تفكيري طول الوقت","على بالي","Ala bali"],
  ["Fairuz","Habbaitak Be El Saif","عشقتك بموسم الحر","حبيتك بالصيف","Habbaitak bel saif"],
  ["Fairuz","Saalouny El Nas","الكل استفسر مني عنك","سألوني الناس عنك","Saalouni el nas annak"],
  ["Elissa","Ajmal Ihssas","أحلى شعور ممكن تحس بيه","أجمل إحساس","Ajmal ihsas"],
  ["Amr Diab","Osad einy","واقف قدام نظري","قصاد عيني"],
  ["Amr Diab","El Alem Allah","ربنا بس هو اللي عارف","العالم الله"],
  ["Sherine","Kalam Eneih","الحكاية اللي بتحكيها نظراته","كلام عينيه"],
  ["Sherine","El Watar El Hassas","الخيط اللي بيرن بأقل لمسة","الوتر الحساس"],
  ["Tamer Hosny","Leena Maaad","إحنا الاتنين متفقين نتقابل","لينا معاد"],
  ["Tamer Hosny","Ya Bent El Eh","يا صبية إنتِ بنت مين بقى","يا بنت الإيه"],
  ["Nancy Ajram","Ya Tabtab Wa Dallaa","يا أواسيك وأغرقك دلال","يا طبطب ودلع"],
  ["Nancy Ajram","Ah W Noss","أيوة وكمان خمسين في المية","آه ونص"],
  ["Nancy Ajram","Inta Eyh","هو إنت مخلوق من إيه","إنت إيه"],
  ["Elissa","Min Awel Dekika","من لحظة ما عدّت أول ستين ثانية","من أول دقيقة"],
  ["Elissa","Baddi Doub","نفسي أسيح من الإحساس","بدي دوب"],
  ["Fairuz","Nassam Alayna El Hawa","هبّ علينا النسيم العليل","نسم علينا الهوا"],
  ["Fairuz","Kifak Inta","خبرني عن أحوالك إنت بالذات","كيفك إنت"],
  ["Fairuz","Kan Endena Tahoun Sahar El Laialy","زمان كان عنا مكان نطحن فيه القمح","كان عنا طاحون"],
  ["Ramy Sabry","Ana Baatereflek","أنا بقولك الحقيقة اللي كنت مخبيها","أنا بعترفلك"],
  ["Ramy Sabry","Mabrouk Alina","التهنئة لينا إحنا الاتنين","مبروك علينا"],
  ["Mohamed Hamaki","Rasmek Fe Khayali","صورتك مرسومة جوا أفكاري","رسمك في خيالي"],
  ["Mohamed Hamaki","Mel Bedaya","من أول نقطة في الحكاية","من البداية"],
  ["Mohamed Hamaki","احلى حاجة فيكى","أجمل صفة في شخصيتك","أحلى حاجة فيكي"],
  ["Angham","هو انت مين","ممكن أعرف هويتك بالضبط","هو إنت مين"],
  ["Angham","Mesh Habibi Bas","إنت أكتر من مجرد حبيبي","مش حبيبي بس"],
  ["Tul8te","ماتيجي اعدي عليكي","إيه رأيك أجيلك وآخدك من عندك","ما تيجي أعدي عليكي"],
  ["Tul8te","El Hob Gany","الغرام وصل لحد عندي","الحب جاني"],
  ["Cairokee","Ana Negm","أنا واحد من أضواء السما","أنا نجم"],
  ["Cairokee","Basrah w Atooh","بسيب خيالي يسرح وبضيع الطريق","بسرح وأتوه"],
  ["Hamza Namira","Fady Shewaya","عندك كام دقيقة من غير مشاغل","فاضي شوية"],
  ["Hamza Namira","Mafeesh Shabahak","محدش في الدنيا زيك","مفيش شبهك"],
  ["Ragheb Alama","Nasini El Donya","خلّيني أنسى العالم كله","نسيني الدنيا"],
  ["Kadim Al Sahir","زيديني عشقا Zidini 'ishqan","اجعلي غرامي بك أكبر","زيديني عشقا"],
  ["Tamer Ashour","Khaleny Fe Hodnak","سيبني بين دراعاتك","خليني في حضنك"],
  ["Tamer Ashour","هيجيلي موجوع","هيرجعلي وهو بيتألم","هيجيلي موجوع"],
  ["Al Shami","Eja El Leil","وصل وقت العتمة","إجا الليل"],
  ["Fadel Chaker","Ya Ghayeb","يا اللي مش موجود بيننا","يا غايب"],
  ["Umm Kulthum","Alf leila wa leila","ألف مساء وبعدها مساء كمان","ألف ليلة وليلة"],
  ["Umm Kulthum","بعيد عنك","بيني وبينك مسافات","بعيد عنك"],
  ["Abdel Halim Hafez","Ana Lak Ala Toul","أنا ملكك للأبد","أنا لك على طول"],
  ["Amal Maher","Rayeh Beya Fein","هتاخدني على أنهي مكان","رايح بيا فين"],
  ["Abeer Nehme","Bala Ma Nhess","من دون ما نشعر","بلا ما نحس"],
  ["Wael Kfoury","Law Hobna Ghalta","إذا كان غرامنا خطأ","لو حبنا غلطة"],
  ["Wael Jassar","Ghareibah El Nas","عجيبين هالبشر","غريبة الناس"],
  ["Mohamed Mounir","Ya Teir Ya Tayer","يا صاحب الجناحات اللي بتحلق فوق","يا طير يا طاير"],
  ["Bahaa Sultan","Ana Mn Gherak","أنا في غيابك","أنا من غيرك"],
  ["Ruby","Hetta Tanya","مكان مختلف خالص","حتة تانية"],
  ["Hussain Al Jassmi","Boushret Kheir","خبر حلو بيبشّر بالفرحة","بشرة خير"],
  ["Assala Nasri","Samehtak Kiteer","عدّيتلك أخطاءك مرات كتيرة","سامحتك كتير"],
  ["Siilawy","قدام الكل","على مرأى من جميع الناس","قدام الكل"],
  ["Adele","Easy On Me","Please handle me a little more gently","Go easy on me"],
  ["Adele","Set Fire to the Rain","I made the falling water burn","I set fire to the rain"],
  ["Taylor Swift","Shake It Off","I’m going to dance those worries away","I'm gonna shake it off"],
  ["Taylor Swift","Anti-Hero","Hello, the trouble here is actually me","It's me hi I'm the problem it's me"],
  ["Taylor Swift","We Are Never Ever Getting Back Together","Reuniting is absolutely off the table for us","We are never ever getting back together"],
  ["Bruno Mars","When I Was Your Man","Back when I was the one you called yours","When I was your man"],
  ["Bruno Mars","Talking to the Moon","Having a conversation with Earth’s natural satellite","Talking to the moon"],
  ["Ed Sheeran","Thinking Out Loud","Letting my thoughts escape through my lips","Thinking out loud"],
  ["Rihanna","We Found Love","We discovered romance where hope had run out","We found love in a hopeless place"],
  ["The Weeknd","Can't Feel My Face","My entire face goes numb","I can't feel my face"],
  ["Queen","We Are The Champions","My friends, we’re the ones who won","We are the champions my friends"],
  ["Queen","Don't Stop Me Now","Don’t put the brakes on me at this moment","Don't stop me now"],
  ["The Beatles","Here Comes The Sun","Our nearest star is finally making an appearance","Here comes the sun"],
  ["The Beatles","Let It Be","Leave things exactly as they are","Let it be"],
  ["Michael Jackson","Beat It","Just get out of here, then do it again","Just beat it beat it"],
  ["Linkin Park","Numb","I’ve reached the point where I barely feel anything","I've become so numb"],
  ["Coldplay","Paradise","She imagined a perfect world in her sleep","She dreamed of paradise"],
  ["Britney Spears","...Baby One More Time","Darling, give me another hit just once","Hit me baby one more time"],
  ["Backstreet Boys","I Want It That Way","That’s exactly how I’d like things to be","I want it that way"],
  ["ABBA","Dancing Queen","You reign supreme on the dance floor","You are the dancing queen"],
  ["ABBA","Mamma Mia","Here I am doing the very same thing again","Here I go again"],
  ["Bon Jovi","Livin' On A Prayer","Getting by on faith and a whispered wish","Livin' on a prayer"],
  ["Oasis","Wonderwall","Perhaps you’ll be the person who rescues me","Maybe you're gonna be the one that saves me"],
  ["Whitney Houston","I Will Always Love You","My love for you has no expiration date","I will always love you"],
  ["Céline Dion","My Heart Will Go On","The feeling in my chest will keep going","My heart will go on"],
  ["Billie Eilish","bad guy","I’m the villain in this story","I'm the bad guy"],
  ["Katy Perry","Firework","Darling, you’re an explosion of light in the sky","Baby you're a firework"],
  ["Dua Lipa","Don't Start Now","Please don’t begin at this point","Don't start now"],
  ["Sia","Chandelier","I’m about to swing from the ceiling light","I'm gonna swing from the chandelier"],
  ["Justin Bieber","Love Yourself","Go ahead and direct that affection toward yourself","You should go and love yourself"],
  ["Harry Styles","As It Was","Things aren’t how they used to be","It's not the same as it was"],
  ["Alicia Keys","Girl on Fire","This young woman is ablaze","This girl is on fire"],
  ["Eminem","Lose Yourself","You’d better disappear into the sound","You better lose yourself in the music"],
  ["One Direction","What Makes You Beautiful","That’s the very thing that gives you your beauty","That's what makes you beautiful"],
  ["Maroon 5","She Will Be Loved","Somebody is going to give her their heart","She will be loved"],
  ["Sam Smith","Stay With Me","Would you please remain by my side","Won't you stay with me"],
  ["John Legend","All of Me","Every part of me adores every part of you","All of me loves all of you"],
  ["Elton John","I'm Still Standing","After everything, I’m still on my feet","I'm still standing"],
  ["Britney Spears","Oops!...I Did It Again","Whoops, I’ve repeated my mistake","Oops I did it again"],
  ["Nirvana","Smells Like Teen Spirit","Here we are, so give us a show","Here we are now entertain us"],
  ["Imagine Dragons","Believer","You turned me into someone with faith","You made me a believer"],
  ["Ariana Grande","7 rings","If I desire it, I acquire it","I want it I got it"],
  ["Avicii","Wake Me Up","Bring me out of sleep once it’s finished","Wake me up when it's all over"],
  ["The Police","Every Breath You Take","Each time you draw air into your lungs","Every breath you take"]
];
const clueMap=new Map(clueBook.map(([artist,title,clue,...answers])=>[norm(artist)+"|"+norm(title),{clue,answers}]));
const noRiddle=new Set();
function authored(t){
  return clueMap.get(norm(t.artist.name)+"|"+norm(titleOf(t)));
}
const swaps=[
 ["in the middle of the night","while the rest of the world is asleep"],
 ["at the end of the day","when the last daylight fades"],
 ["the rest of my life","all the years I have left"],
 ["the love of my life","the person I adore above all others"],
 ["out of my head","out of my thoughts"],["on my mind","occupying my thoughts"],
 ["all night long","from dusk until dawn"],["all over the world","in every corner of the globe"],
 ["close my eyes","shut out the light"],["hold me tight","wrap your arms around me"],
 ["in your arms","inside your embrace"],["in my arms","inside my embrace"],
 ["break my heart","tear my heart to pieces"],["by my side","right beside me"],
 ["fall in love","lose my heart"],["let me go","set me free"],
 ["come back","return"],["go away","leave"],["don't know","have no idea"],
 ["i can't","I cannot"],["i need you","I can't do without you"],["i miss you","I wish you were here"],
 ["i love you","I adore you"],["i want you","I long for you"],["i remember","I can still recall"],
 ["every time","whenever"],["every night","each night"],["one more time","once again"],
 ["never","not ever"],["forever","for all time"],["tonight","this evening"],
 ["yesterday","the day before today"],["tomorrow","the next day"],["always","constantly"],
 ["alone","on my own"],["tears","drops of sorrow"],["dreams","visions in my sleep"],
 ["sky","heavens"],["stars","distant suns"],["ocean","open sea"],["eyes","eyes"],
 ["beautiful","gorgeous"],["nobody","no one"],["everybody","everyone"],
 ["كل يوم","يوم ورا يوم"],["كل ليلة","كل ما ييجي الليل"],["بحبك","بعشقك"],
 ["وحشتني","اشتقت لك"],["يا حبيبي","يا أغلى الناس"],["عيني","عيوني"],["قلبي","فؤادي"],
 ["الدنيا","الحياة"],["معاك","جنبك"],["من غيرك","بدونك"],["دايما","على طول"],
["the way you look at me","how your eyes meet mine"],["i don't want to","I have no desire to"],
 ["i don't wanna","I have no desire to"],["i don't need","I can do without"],
 ["i don't care","it doesn't matter to me"],["i can't stop","I'm unable to stop"],
 ["can't get enough","can never get my fill"],["i can't believe","I find it hard to believe"],
 ["i can feel","I can sense"],["i can see","I can make out"],["i can hear","I can pick up the sound of"],
 ["i'm gonna","I intend to"],["i gotta","I have to"],["you gotta","you have to"],
 ["you and i","the two of us"],["you and me","the two of us"],["me and you","the two of us"],
 ["out of my mind","losing my grip"],["the only one","the sole one"],["all i want","everything I wish for"],
 ["the first time","the very first occasion"],["once upon a time","a long time ago"],
 ["i just wanna","I only want to"],["you're the one","you're the person"],
 ["if you want","if you wish"],["all my life","for as long as I can remember"],
 ["when i see","whenever I catch sight of"],["when i look","whenever I gaze"],
 ["i used to","I once used to"],["i think","I believe"],
 ["i guess","I suppose"],["it feels like","it seems as though"],["i wonder","I ask myself"],
 ["you know","you're aware"],["i know","I'm aware"],["i feel","I sense"],
 ["i wanna","I would like to"],["i'm sorry","I apologize"],
 ["hold on","hang on"],["run away","escape"],["walk away","leave"],["let you go","set you free"],
 ["tell me","let me know"],["look at","take a look at"],
 ["take me","bring me"],["give me","hand me"],["kiss me","press your lips to mine"],
 ["hold me","embrace me"],["stay with me","remain by my side"],["without you","in your absence"],
 ["without me","in my absence"],["far away","miles away"],["right now","this very moment"],
 ["so much","a great deal"],["once again","one more time"],["my heart","my beating heart"],
 ["your heart","your beating heart"],["my love","my darling"],["my baby","my sweetheart"],
 ["the world","the entire planet"],["the sun","the star above us"],["the moon","the light in the night sky"],
 ["the rain","the falling rain"],["the lights","the glowing lights"],["the dark","the darkness"],
 ["every day","day after day"],["every single","each and every"],["no one","not a soul"],
 ["somebody","someone"],["someone","somebody"],["everywhere","in every direction"],
 ["sometimes","at times"],["maybe","perhaps"],["still","still"],["because","since"],
 ["wanna","want to"],["gonna","going to"],["gotta","have to"],
 ["won't","will not"],["can't","cannot"],["don't","do not"],["didn't","did not"],["wouldn't","would not"],
 ["couldn't","could not"],["should've","should have"],["i'll","I will"],["we'll","we will"],
 ["i've","I have"],["you're","you are"],["we're","we are"],["i'm","I am"],
 ["crazy","out of control"],["broken","shattered"],["happy","overjoyed"],["sad","unhappy"],
 ["little","tiny"],["pretty","lovely"],["lonely","lonesome"],["afraid","scared"],["lost","lost"],
 ["whisper","speak softly"],["crying","shedding tears"],["dancing","moving to the beat"],
 ["waiting","holding out"],["running","racing"],["falling","tumbling"],["sleeping","asleep"],
 ["gone","no longer here"],["nothing","not a thing"],["everything","every single thing"],
 ["baby","darling"],["girl","lady"],["friends","companions"],["boy","guy"],["money","cash"],
 ["city","town"],["streets","roads"],["door","doorway"],["room","chamber"],["voice","sound"],
 ["memories","recollections"],["heaven","paradise"],["pain","ache"],["secrets","hidden truths"],
 ["مش قادر","ما عنديش القدرة"],["مش عايز","ما بديش"],["مش عارفة","مش فاهمة"],["مش عارف","مش فاهم"],
 ["أنا وانت","إحنا الاتنين"],["أنا وإنت","إحنا الاتنين"],["من زمان","من وقت طويل"],["من يوم","من وقت"],
 ["طول عمري","من أول حياتي"],["طول الليل","من المغرب للصبح"],["كل ما","في كل مرة"],
 ["كل حاجة","كل شيء"],["ولا مرة","ولا في يوم"],["في قلبي","جوا فؤادي"],["على بالي","في تفكيري"],
 ["في عينيك","جوا عيونك"],["يا قلبي","يا فؤادي"],["يا روحي","يا حتة مني"],["يا عمري","يا حياتي"],
 ["من غير","من دون"],["من بعدك","من يوم غيابك"],["قد إيه","لأي درجة"],["في الدنيا","في الحياة"],
 ["معايا","بجانبي"],["وياك","بصحبتك"],["ويايا","جنبي"],["بعيد","على مسافة"],["وحشني","اشتقت إلى"],
 ["وحشتيني","اشتقت لك"],["بدي","عايز"],["عاوز","عايز"],["نفسي","روحي"],
 ["أحبك","أعشقك"],["بحب","بعشق"],["حبيبتي","محبوبتي"],["حبيبي","محبوبي"],["حبي","عشقي"],
 ["حبك","غرامك"],["الحب","الغرام"],["بحبها","بعشقها"],["هواك","عشقك"],["هوايا","غرامي"],
 ["عينيك","عيونك"],["عيونك","عينيك"],["عيوني","عينيا"],["عينيا","عيوني"],["قلبك","فؤادك"],
 ["وقلبي","وفؤادي"],["القلب","الفؤاد"],["عمري","حياتي"],["حياتي","عمري"],["العمر","الحياة"],
 ["روحي","نفسي"],["الناس","البشر"],["الليل","المسا"],["النهار","الصبح"],["ليالي","ليال"],
 ["الليالي","ليالي العمر"],["دموعي","دموع عيني"],["الشوق","الحنين"],["زمان","أيام زمان"],
 ["تاني","مرة كمان"],["كتير","بشكل كبير"],["دلوقتي","في الوقت ده"],["بكرة","غدا"],["امبارح","أمس"],
 ["ليه","لأي سبب"],["ازاي","بأي طريقة"],["فين","في أي مكان"],["وين","فين"],["إيه","شو"],
 ["لسه","لحد دلوقتي"],["خلاص","انتهى الأمر"],["كده","بالشكل ده"],["هنا","في المكان ده"],
 ["حلوة","جميلة"],["جميل","حلو"],["أحلى","أجمل"],["أول","أول"],["سنة","عام"],["سنين","أعوام"],
 ["وقت","زمن"],["فراقك","غيابك"],["بعدك","غيابك"],["كلام","حكي"],["كلامك","حديثك"],
 ["بقول","بحكي"],["قولي","احكيلي"],["قول","احكي"],["فاكر","متذكر"],["نسيت","ما عدتش فاكر"],
 ["كنت بحلم","كان عندي حلم"],["حلم","منام"],["عايش","بعيش"],["بشوفك","بلمحك"],["شفتك","لمحتك"],
 ["تعالى","اقرب"],["معك","بجانبك"],["معي","بجانبي"],["لوحدي","من غير حد"],["حد","شخص"]
].filter(([a,b])=>a!==b).map(([a,b])=>[a.split(" "),b]).sort(([a],[b])=>b.length-a.length);
const byWord=new Map();
for(const entry of swaps){
  const key=entry[0][0];
  if(!byWord.has(key))byWord.set(key,[]);
  byWord.get(key).push(entry);
}
const englishMarkers=new Set("i we you he she they me my your his her our their us the a an and or but to with of from for in on it if so this that as are is was am have had can do did don't can't i'm you're I'll wanna gonna now know love baby like what when where why how all not no got be never who go at want been out up down will take".toLowerCase().split(" "));
function supportedLine(keys){
  if(keys.every(w=>/^[\u0621-\u064a]+$/.test(w)))return true;
  return keys.every(w=>/^[a-z']+$/.test(w))&&keys.filter(w=>englishMarkers.has(w)).length>=2;
}
function rewriteLine(line){
  const words=line.trim().split(/\s+/);
  if(words.length<4||words.length>10||/[\[\]<>:]/.test(line))return;
  const keys=words.map(w=>w.toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/’/g,"'").replace(/^[^\p{L}]+|[^\p{L}]+$/gu,""));
  if(!supportedLine(keys)||new Set(keys).size<3)return;
  let changes=0,replaced=0;
  const out=[];
  for(let i=0;i<keys.length;){
    const pair=byWord.get(keys[i])?.find(([from])=>from.every((w,j)=>keys[i+j]===w));
    if(!pair){out.push(words[i++]);continue;}
    const [from,to]=pair;
    out.push(to);changes++;replaced+=from.length;i+=from.length;
  }
  if(replaced<Math.max(2,Math.ceil(words.length*.3))||(changes<2&&replaced<3))return;
  const clue=out.join(" ");
  if(isMatch(clue,[line],true))return;
  return {clue:clue[0].toUpperCase()+clue.slice(1),answers:[line.trim()],weight:replaced/words.length};
}
function lyricRiddle(text){
  return shuffled(text.split(/\r?\n/).map(rewriteLine).filter(Boolean)).sort((a,b)=>b.weight-a.weight)[0];
}
function showRiddle(){
  const {answers,clue}=round.riddle,words=answers[0].split(/\s+/);
  $("line").textContent=clue;
  const count=Math.min(words.length-1,Math.ceil((stage-1)*words.length/4));
  $("wordHints").textContent=words.map((w,i)=>i<count?w:stage>0?w.slice(0,stage===4?2:1)+"…":"___").join(" ");
}

const authoredTracks={"Coldplay":[80134624,3128096,3106505,3098840,3157972,14299589],"Adele":[138545995,8086136,8086126,1522223672,8086130],"Taylor Swift":[2917264,89077547,1332677012,89077555,1976903157,529117841],"Ed Sheeran":[141827557,142986206,79875064],"Bruno Mars":[8011850,8011853,62724019,8011855],"Rihanna":[60978718,925106,14525574],"The Weeknd":[908604612,908604632,106506516],"Imagine Dragons":[63510358,528330441],"Lady Gaga":[4601933],"Billie Eilish":[136337268,655095912],"Queen":[4091937401,4092312801,4092339021,4092329741],"The Beatles":[116348612,116348464,116348656],"Michael Jackson":[4603408,4763165],"Linkin Park":[676183,677232],"Ariana Grande":[629899852,629899842],"Amr Diab":[81102882,80714152,81102804,477635012,81102880],"Sherine":[1228327812,1223176942,573699462,573699552],"Fairuz":[535868882,535662112,537048752,97733306,564173512],"Elissa":[1059521102,1740069577,1059527792],"Tamer Hosny":[3459277831,1221027802],"Nancy Ajram":[468069262,3171731,3171734],"Ramy Sabry":[721420192,617620232],"Mohamed Hamaki":[621560742,621560692,2139916097],"Angham":[2906666391,3851800171],"Tul8te":[2911085401,3553704741],"Cairokee":[1917028047,1917028037],"Hamza Namira":[1192947702,4462450552],"Ragheb Alama":[81103716],"Kadim Al Sahir":[83371896],"Tamer Ashour":[4407322061,3894822181],"Al Shami":[4474045112],"Fadel Chaker":[1055280122],"Umm Kulthum":[3330264411,3623246922],"Abdel Halim Hafez":[84204231],"Amal Maher":[80322112],"Abeer Nehme":[1657513372],"Wael Kfoury":[1041094302],"Wael Jassar":[726451032],"Mohamed Mounir":[1228293752],"Bahaa Sultan":[3058420171],"Ruby":[3874702411],"Hussain Al Jassmi":[481444762],"Assala Nasri":[2056808907],"Siilawy":[2710524052],"Britney Spears":[540175,13142617],"Backstreet Boys":[13141170],"ABBA":[884025,884030],"Bon Jovi":[538660022],"Oasis":[84572613],"Whitney Houston":[7675403],"Céline Dion":[14552280],"Katy Perry":[17135111],"Dua Lipa":[1124841652],"Sia":[79587580],"Justin Bieber":[1005363892],"Harry Styles":[1703487577],"Alicia Keys":[61542462],"Eminem":[1579904],"One Direction":[16667911],"Maroon 5":[1165303],"Sam Smith":[111780376],"John Legend":[70079770],"Elton John":[1171163],"Nirvana":[529900471],"Avicii":[70266756],"The Police":[2525864]};
const testedClues={"Abdel Halim Hafez":[84204231,1541703892,84204219],"Ahmed Sheba":[135648440],"Angham":[81103266],"Ahmed Mekky":[2605423132],"Amr Diab":[81102882],"Douzi":[3996705081],"Donia Samir Ghanem":[1844552977],"Lege-Cy":[3392648101],"Hamo Bika":[736145712],"Marwan Pablo":[4349999352],"Hassan Shakosh":[1112457192,1382911252],"Tul8te":[4030957121],"Ruby":[3894804121],"AC/DC":[92720102],"21 Savage":[2614584352],"Alan Walker":[496428212],"Blur":[38441801],"Central Cee":[2816017052,2670566862],"Ayra Starr":[4209009742],"Fall Out Boy":[1138246,1138247],"Drake":[533609202],"Daft Punk":[3135553],"Davido":[2182407327,368671201],"Imagine Dragons":[63510361,579893072],"J. Cole":[1591188152],"Disclosure":[75526535],"Joeboy":[1475329352],"James Arthur":[131742260,62874022],"Lil Baby":[563085372],"Kygo":[96818170],"Lojay":[1744005537],"Macklemore":[61424044,397729462],"Martin Garrix":[140856305,4287667172],"Oxlade":[1780496117],"Olivia Rodrigo":[2440763135],"Rihanna":[13529563,118190296],"Shania Twain":[537991732,731732292],"Sia":[118986142],"The xx":[59054001],"T-Pain":[87675737],"Zach Bryan":[2417266335,3761742092],"Carrie Underwood":[90944585],"Muse":[3590186],"Umm Kulthum":[3330264411],"Arctic Monkeys":[70322142],"Amaarae":[1557178292],"Backstreet Boys":[15397480],"Brent Faiyaz":[807246472],"Calvin Harris":[60977514],"Glass Animals":[130851540],"Kacey Musgraves":[3991431771],"Luke Combs":[3726350952],"Little Mix":[1057395202],"Phoebe Bridgers":[4214712622],"The Lumineers":[2863939542],"The Cure":[1143625],"Sean Paul":[16091090],"Tyla":[3606166592]};

const riddleArtists=new Set([FOLDERS.English,FOLDERS.Arabic].flatMap(lang=>Object.values(lang).flat()));
const riddleIds=new Set([...riddleArtists].map(name=>MUSIC_INDEX[name][0]));
