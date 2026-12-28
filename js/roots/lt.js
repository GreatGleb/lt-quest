// LT Quest — word families of the course «lt» for «Однокоренные» in the dictionary (js/family.js).
// One line = one family: words of ONE root in their DICTIONARY form (nom. sg. / infinitive), the base word first.
// - Only certain relatives: look-alikes (arba / arbata, saldus / šaldytuvas, vaikas / vaikščioti, laukas / laukti) are never put together.
// - A compound may stand in two lines (savaitgalis = savaitė + galas); its relatives are then both families.
// - Words of new lessons get here by hand («пополни корни»): node tools/roots-missing.js lists the words that are not here yet.
// LANGS.lt.lemmas: form → dictionary form for the forms whose lesson gloss doesn't name it («vaikus» = «дети»).
// LANGS.<code>.famRules — how to look a dictionary form up (js/family.js): strip = cuts what a gloss adds to it; neg = the prefix «not»;
// homo = look-alike forms told apart by their gloss; skip = words that get no blocks (look-alikes, particles); verb = the ending of an infinitive, prefix = the verb prefixes that may be cut off, reflexive = [ending, → plain ending].
window.LANGS.lt.famRules = {
  neg: "ne",
  verb: /tis?$/, reflexive: [/tis$/, "ti"],
  prefix: /^(nebe|ne|be|pa|par|per|pra|pri|nu|su|iš|at|ati|ap|api|į|už)(si)?(?=.{5})/,
  homo: {                                           // a form that looks like a word of another family: its gloss → the real dictionary form
    ...Object.fromEntries("kelias kelis kelių kelios keliems kelioms keliais keliose".split(" ").map(w => [w, [/нескольк|several|a few/i, "keli"]])),
    kartus: [/(^|[^а-яё])раз(а|ы)?([^а-яё]|$)|times/i, "kartas"],
    kasa: [/копа|роет|digs/i, "kasti"],
    palaukė: [/жда|wait/i, "palaukti"],
    siūlė: [/предл|offer/i, "siūlyti"],
    vertė: [/перев|translat/i, "versti"],
    keisti: [/странн|strange|odd|weird/i, "keistas"],
    kalti: [/винов|guilty/i, "kaltas"],
    verti: [/стоящ|сто[ия]т|достойн|worth/i, "vertas"],
    prasti: [/плохи|bad|poor/i, "prastas"],
    lenkė: [/гну|bent|bow/i, "lenkti"],
  },
};
window.LANGS.lt.families = `
kava kavinė kavinukas kavutė
arbata arbatinukas arbatinė arbatėlė arbatpinigiai
vanduo vandenynas vandeninis vandentiekis povandeninis vandenlentė vandenėlis vandeningas vandenilis
žmogus žmonės žmogiškas žmonija žmogelis žmoniškas žmona žmogžudystė žmogeliukas
eiti ateiti išeiti įeiti nueiti pareiti praeiti užeiti pereiti prieiti apeiti sueiti eitis eisena eismas eiga ateitis ateivis praeitis praeitas išeitis įėjimas išėjimas perėja praeivis priėjimas įeiga perėjimas atėjimas ėjimas prieiga apeiga
miestas miestelis miestietis senamiestis priemiestis užmiestis miesčionis naujamiestis uostamiestis miestukas miestelėnas
pirkti nupirkti nusipirkti pirkinys pirkėjas pirkimas apsipirkti apsipirkimas išpirkti pirklys prekė prekyba prekyvietė prekystalis prekiauti prekybininkas išpirka prekinis supirkimas
duoti atiduoti parduoti perduoti išduoti užduoti įduoti priduoti atsiduoti pasiduoti duotis duomenys užduotis išdavikas išdavystė davėjas padavėjas padavėja pardavėjas pardavėja pardavimas parduotuvė parduotuvėlė išpardavimas perdavimas davinys darbdavys duomuo uždavinys padavimas uždavinynas daviklis duoklė
dovana dovanoti padovanoti dovanėlė dovanojimas dovanotis apdovanoti apdovanojimas
valgyti pavalgyti suvalgyti valgis valgykla valgiaraštis valgomasis privalgyti prisivalgyti nevalgyti užvalgyti
gerti išgerti atsigerti atsigėrimas gėrimas gėrimėlis pagerti girtas prigerti girtuoklis
geras gerai geriau geriausias geriausiai gerumas gėris gerėti pagerėti gerinti pagerinti pagerinimas geroji gerovė gėrybė negeras negerai gerutis
blogas blogai blogis blogiau blogėti pablogėti blogybė bloginti
rytas rytoj rytinis rytai rytojus rytietis rytietiškas rytdiena pusryčiai
vakaras vakar vakarienė vakarieniauti pavakarieniauti vakarinis vakarai vakarietis vakarietiškas vakarėlis vakarykštis pavakarys išvakarės pavakarė pietvakariai
diena dieną šiandien kasdien kasdienis kasdienybė dieninis dienoraštis dienotvarkė vidurdienis gimtadienis pirmadienis antradienis trečiadienis ketvirtadienis penktadienis šeštadienis sekmadienis savaitadienis darbadienis šiandieninis rytdiena vardadienis dienraštis kasdieninis dienelė šiandiena
naktis naktinis vidurnaktis nakvoti pernakvoti nakvynė naktinėti šiąnakt
skaityti perskaityti paskaityti skaitytojas skaitymas skaitykla skaitinys paskaita skaitytoja skaitalas apskaita ataskaita įskaita atsiskaityti atsiskaitymas dviskaita
skaičius skaičiuoti sąskaita suskaičiuoti skaičiavimas skaičiuotuvas skaitmuo skaitmeninis apskaičiuoti
knyga knygynas knygelė knyginis knygnešys knygininkas
rašyti parašyti užrašyti užsirašyti įrašyti surašyti aprašyti nurašyti pasirašyti perrašyti prirašyti susirašinėti rašytojas rašytoja rašymas rašinys raštas raštinė raštingas užrašas įrašas aprašymas sąrašas parašas raštelis tvarkaraštis laikraštis valgiaraštis dienoraštis rankraštis rašiklis rašalas rašyba antraštė eilėraštis aplinkraštis metraštis savaitraštis dienraštis rašytinis raštingumas aprašas rašysena išrašas žiniaraštis
žaisti pažaisti žaidimas žaislas žaidėjas žaislinis žaidynės sužaisti žaismas žaismingas žaidimėlis žaidėja
namas namai namelis naminis namo namiškis namie namukas vasarnamis šiltnamis naminė benamis
turėti neturėti turinys turtas turtingas turtuolis turtinti praturtėti išturėti turėtojas turtinis vienturtis
būti nebūti pabūti pabuvoti būtis būtybė būtas buvimas būsimas būsena
būtinas būtinai būtinybė
butas butukas viešbutis bendrabutis
dirbti padirbti uždirbti apdirbti išdirbti pasidirbti darbas darbuotojas darbuotoja darbininkas darbininkė darbinis darbštus darbštumas darbingas bendradarbis bendradarbė bendradarbiauti bendradarbiavimas dirbtinis uždarbis darbdavys dirbtuvė dirbtuvės darbadienis darbelis nedarbas bedarbis darbovietė žemdirbys žemdirbystė darbotvarkė dirbinys dirbimas darbingumas įdarbinti įsidarbinti
daryti padaryti darytis pasidaryti darinys nedaryti darymas daryba atidaryti uždaryti vyndarys aludaris juokdarys piktadarys rinkodara uždaras sudaryti sudarymas padarinys padaras labdara sandara
atidaryti atsidaryti uždaryti užsidaryti atidarymas uždarymas uždaras atidarytuvas pridaryti
draugas draugė draugauti draugystė draugiškas draugiškai draugija draugijėlė susidraugauti draugužis draugovė drauge draugiškumas draugelis
kalba kalbėti kalbėtis pakalbėti pasikalbėti pakalbinti kalbinti pokalbis kalbėtojas kalbininkas kalbinis kalbus prakalbti sukalbėti susikalbėti prakalba apkalbos bendrakalbis kalbėjimas dvikalbis atkalbėti įkalbėti greitakalbė garsiakalbis kalbotyra iškalbingas pasikalbėjimas
mokyti mokytis išmokyti išmokti pamokyti pasimokyti pramokti mokykla mokyklinis mokytojas mokytoja mokinys mokinė mokslas mokslininkas mokslininkė mokslinis moksleivis moksleivė pamoka mokymas mokymasis mokomasis pamokymas mokslingas bendramokslis pamokslas pradžiamokslis ikimokyklinis mokytas mokytojauti išmokimas
mokėti sumokėti apmokėti užmokėti atsimokėti išmokėti primokėti permokėti mokestis mokesčiai apmokėjimas mokėjimas įmoka užmokestis nemokamas nemokamai mokamas mokėtojas priemoka
mokėti mokėjimas mokėtojas
žinoti sužinoti žinia žinios žinoma žinomas žinutė žinovas pažinoti nežinoti nežinomas nežinia žinojimas žinynas žinyba sąžinė sąžiningas sąžiningai nesąžiningas žiniasklaida žiniatinklis žiniaraštis nežinojimas žinybinis
pažinti atpažinti susipažinti pripažinti pažintis pažįstamas pažįstama pažinimas pripažinimas pažinoti nepažįstamas nepažįstamasis pažintinis
matyti pamatyti matytis pasimatyti pasimatymas numatyti matomas nematomas nematyti matymas permatomas matymasis numatymas
matuoti pamatuoti pasimatuoti išmatuoti matas matavimas matmuo matuoklis
žiūrėti pažiūrėti pasižiūrėti žiūrovas žiūrovė žiūronai prižiūrėti priežiūra apžiūrėti apžiūra peržiūrėti peržiūra požiūris prižiūrėtojas žiūrėjimas įžiūrėti pažiūra pasaulėžiūra žiūronas
klausti paklausti klausimas klausinėti apklausa apklausti klausiamas klausimėlis klausimynas paklausa klaustukas
klausyti klausytis paklausyti pasiklausyti klausa klausytojas klausymas klusnus paklusti paklusnus nepaklusnus perklausyti išklausyti klausykla
girdėti išgirsti girdėtis nugirsti girdimas girdėjimas neišgirsti pasigirsti
girti pagirti pagyrimas girtis pasigirti pagyrūnas pagyra gyrimas
sakyti pasakyti atsakyti užsakyti užsisakyti įsakyti sakinys atsakymas užsakymas įsakymas pasakoti papasakoti pasakojimas pasaka pasakotojas pasakiškas atsakingas atsakomybė atsisakyti atsisakymas prisakyti posakis sakytinis įsakas nusakyti sakymas neatsakingas užsakovas išsisakyti atpasakoti atsakas atsakovas tautosaka apysaka apsakymas pasakymas pėdsakas
prašyti paprašyti prašymas prašau atsiprašyti atsiprašymas atsiprašau išprašyti prašytojas prašyba užprašyti
suprasti suprantamas supratimas supratingas nesuprasti nesusipratimas susiprasti nesuprantamas prasmė prasmingas beprasmis prasti įprasti priprasti įprastas įprastai protas paprastas paprastai neįprastas įprotis paprotys
protas protingas protingai protinis beprotis beprotiškas beprotybė išprotėti protauti neprotingas
galvoti pagalvoti sugalvoti apgalvoti galva galvosūkis galvojimas pergalvoti galvelė pagalvė išgalvoti išgalvotas begalvis užsigalvoti
manyti nuomonė manymas pramanyti pramanas sumanyti sumanus sumanymas išmanus išmanyti numanyti
išmintis išmintingas mintis minėti paminėti priminti prisiminti atsiminti atminti atmintis atminimas prisiminimas priminimas užsiminti paminklas minimas įsiminti įsimintinas mintinai atmintinė minėtas paminėjimas minėjimas
minti mindžioti išminti mindyti
norėti panorėti noras norimas nenorėti nenoras norintis noriai nenoriai įsinorėti užsinorėti savanoris
mėgti pamėgti mėgstamas mėgstamiausias mėgautis mėgėjas mėgėjiškas nemėgti mėgėja pasimėgauti mėgdžioti
mylėti pamilti įsimylėti meilė meilus meilužis mylimas mylimasis mylimoji įsimylėjėlis mielas mielai meilužė meilikauti nemylėti mylimiausias mielasis įsimylėjęs savimeilė
gyventi pagyventi išgyventi gyvenimas gyventojas gyventoja gyvas gyvybė gyvūnas gyvulys gyvenvietė gyvenamas gyvybingas pragyventi gyvai apgyvendinti atgyti gyvenamasis gyvendinti pragyvenimas gyvulininkystė negyvas gyvūnėlis gyvenimiškas pergyventi pergyvenimas persigyventi gyvastis gyvybinis gyvybingumas įgyvendinti įgyvendinimas gyvulinis gyvūnija gyvavimas gyvuoti
važiuoti atvažiuoti nuvažiuoti išvažiuoti pervažiuoti pravažiuoti įvažiuoti parvažiuoti privažiuoti užvažiuoti važinėti važiavimas įvažiavimas išvažiavimas važinėtis pasivažinėti pavažiuoti pervaža važtaraštis suvažiavimas
vežti atvežti nuvežti išvežti parvežti pervežti vežimas vežimėlis vežėjas vežioti pervežimas pavežti pavėžėti įvežti privežti sunkvežimis
vesti atvesti nuvesti išvesti įvesti parvesti vadovas vadovė vadovauti vadovybė vadovavimas vadovėlis vedėjas vedėja vestuvės vestuvinis vedęs vedybos pravesti pavesti vadas pervesti pervedimas vadyba vadybininkas įvadas išvada vedinys įvedimas vestis
nešti atnešti nunešti išnešti parnešti įnešti pranešti pranešimas nešulys nešioti nešiojamas nešiotis atsinešti nusinešti išsinešti nešikas pernešti prinešti pranešėjas pranešėja panešti įnašas nešėjas knygnešys laiškanešys
imti paimti atimti priimti išimti nuimti pasiimti suimti užimti įsiimti perimti imtis priėmimas užimtas užimtumas užsiėmimas priimtinas nepriimtinas atsiimti apimti apimtis užsiimti perėmimas pasiėmimas imtynės imtynininkas išimtis priėmėjas
rinkti rinktis pasirinkti išrinkti surinkti pasirinkimas rinkimai rinkinys susirinkti susirinkimas rinka rinkėjas rinktinis rinktinė rinkodara parinkti nurinkti atrinkti atranka rinkliava rankioti rinkimas įrankis rinkmena rinkiminis išsirinkti atsirinkti parinkimas surinkimas
ranka rankinis rankinė rankena rankšluostis rankovė rankdarbis rankraštis apyrankė parankus rankytė plikarankis rankogalis rankinukas rankininkas savarankiškumas savarankiškas rankelė rankpinigiai
koja kojinė kojinės kojytė kojūgaliai pakoja keturkojis aštuonkojis vienkojis bekojis
akis akiniai akutė akimirka akivaizdus akivaizdžiai akytė akiplėša paakiai akivaizda akylas akiratis akistata priešakys
ausis ausinės ausytė auskaras
dantis dantistas dantukas dantytas
plaukas plaukai plaukelis plaukuotas
plaukti nuplaukti atplaukti išplaukti perplaukti plaukikas plaukimas plaukioti plaukikė paplaukioti
plauti išplauti nusiplauti nuplauti plautis plovykla plovimas praplauti plovėjas plaunamas plovyklė išsiplauti indaplovė plautuvė
širdis širdingas širdingai nuoširdus nuoširdžiai širdelė beširdis nuoširdumas geraširdis
veidas veidelis veidrodis veidrodėlis
veikti paveikti veikla veiksmas veikėjas veiklus veikimas neveikti poveikis veiksmažodis įveikti nuveikti veiksmingas paveikus veikėja suveikti veiksnys sąveika veikalas
sveikas sveikata sveikinti pasveikinti sveikintis pasisveikinti atsisveikinti sveikti pasveikti sveikinimas sveikuolis sveiki sveikai atsisveikinimas sveikatingumas nesveikas pasveikimas pasveikinimas pasisveikinimas
ligonis liga ligoninė ligotas ligonė ligoniukas
sirgti susirgti apsirgti sergantis sirgalius sergamumas sirguliuoti
gydyti išgydyti gydytojas gydytoja gydymas gydykla pagydyti gydomasis
gyti pagyti sugyti išgyti
vaistas vaistai vaistinė vaistininkas vaistininkė vaistinis vaistažolė
skaudėti skausmas skausmingas skaudus skaudžiai suskaudėti įskaudinti užskaudėti skaudinti įsiskaudinti beskausmis nuoskauda
vaikas vaikystė vaikinas vaikiškas vaikaitis vaikelis vaikiškai vaikučiai vaikaitė provaikaitis vaikutis vaikiūkštis mažvaikis
vaikščioti pasivaikščioti vaikštinėti pasivaikščiojimas vaikščiojimas pavaikščioti pravaikšta išvaikščioti
tėvas tėvai tėvynė tėvelis tėvynainis patėvis tėviškė tėviškas tėvystė
motina motinystė motiniškas pamotė moteris moteriškas motinėlė moteriškė
mama mamytė
brolis brolelis broliškas brolybė pusbrolis broliukas brolija
sesuo sesutė pusseserė sesė seserėnas
sūnus sūnelis sūnėnas posūnis įsūnyti
dukra dukrelė dukterėčia duktė dukrytė podukra įdukrinti
šeima šeimyna šeimininkas šeimininkė šeimyninis šeiminis šeimininkauti šeimyniškas
senas senelis senelė senis senatvė senti pasenti senamiestis senovė senovinis seniai senukas senutė senoviškas seneliukas senolis senyvas senbuvis seniūnas seniūnija senėjimas senumas
naujas naujiena naujovė naujokas naujagimis naujienos atnaujinti naujai naujausias atnaujinimas naujametis naujakurys naujoviškas naujutėlaitis naujadaras atsinaujinti
jaunas jaunimas jaunystė jaunuolis jaunuolė jauniklis jaunikis jaunavedžiai jaunatviškas jaunoji jaunasis jaunėti jaunėlis atjaunėti
didelis didis didysis didinti padidinti didėti padidėti dydis didžiulis didžiausias didžiuotis didmiestis išdidus didybė didvyris nedidelis didžiuoklis padidinimas didingas didinimas didėjimas padidėjimas didumas
mažas mažai mažėti sumažėti mažinti sumažinti mažylis mažiau mažybinis mažuma mažiausiai mažiausias mažutis mažakraujystė mažytis sumažinimas mažesnis nemažas nemažai mažareikšmis
aukštas aukštis aukštyn aukštai aukštuma aukštesnis aukštupys paaukštinti aukštumas pusaukštis daugiaaukštis aukštybė aukštutinis paaukštinimas aukštinti
žemas žemai žemyn žemuma žemė žemėlapis žemynas žemyninis žemiau pažeminti nužeminti žeminti žemdirbys žemdirbystė žemaūgis įžeminti požemis požeminis žemuogė žemelė žemutinis pažeminimas dirvožemis
ilgas ilgai ilgis ilgėti ilgėtis pailgėti pasiilgti ilgesys ilgalaikis ilgiau ilginti pailginti neilgai pailgas ilgainiui
trumpas trumpai trumpėti trumpinti sutrumpinti trumpinys trumpalaikis trumpiau sutrumpinimas patrumpinti trumparegis santrumpa trumpumas trumpinimas
platus plačiai plotis plėsti išplėsti plėtra plėtoti platybė plėstis platinti išplatinti praplėsti plėtimasis
siauras siaurėti siaurinti susiaurinti siaurai siaurėjimas susiaurėjimas
storas storis storėti sustorėti storulis storai storinti
plonas plonėti plonytis plonai plonis
gilus giliai giliau gylis gilinti gilintis gilumas gelmė pagilinti įsigilinti giluma
sunkus sunkiai sunku sunkumas sunkvežimis sunkėti pasunkėti sunkinti apsunkinti sunkenybė sunkmetis
sverti pasverti svoris svarstyklės svarstyti svarstymas svarbus svarbu svarba svarbiausias svarbiai svarstis svarus apsvarstyti svertas nusverti persverti nesvarbu nesvarbus
lengvas lengvai lengviau lengvumas palengvinti lengvinti lengvata palengva palengvėti palengvėjimas lengvabūdis lengvabūdiškas
stiprus stipriai stiprėti sustiprėti stiprinti sustiprinti stiprybė stiprumas stipruolis stiprinimas pastiprinimas
silpnas silpnai silpnėti nusilpti silpnumas silpnybė silpninti nusilpęs apsilpti susilpnėti silpnaregis
greitas greitai greitis greitoji greitkelis greitinti pagreitinti greitėti pagreitis greitakalbė greitesnis greičiau greičiausiai
lėtas lėtai lėtėti sulėtėti sulėtinti lėtinis lėtinti lėtumas
šaltas šaltis šalti šaltai sušalti šaldyti šaldytuvas šaldiklis atšalti užšalti peršalti peršalimas šaldytas atšalimas šaltibarščiai šalna atšaldyti pašalti prišalti šaltumas užšaldyti sušaldyti šaltukas
šiltas šilta šiltai šiluma šilti sušilti šildyti sušildyti pašildyti šildytuvas atšilti šildymas šiltnamis atšilimas šilumininkas šiluminis apšiltinti pašilti pašildytas šildyklė šildytis
karštas karštai karštis karščiuoti karščiavimas karštligė karštakošis karštligiškas įkarštis karštumas karščiuotis
saldus saldumynas saldainis saldinti pasaldinti saldumas saldžiai saldėsis
druska druskinė druskingas
sūrus sūdyti pasūdyti sūdytas persūdyti sūrumas
rūgštus rūgštis rūgti rūgpienis rauginti raugintas surūgti rūgštynė raugas
kartus kartumas kartėlis apkarsti apkartinti
kartas kartais kartoti pakartoti pakartojimas kartojimas kartotinis kartkartėmis vienkartinis daugkartinis pakartotinis pakartotinai kartotis pasikartoti pirmąkart šįkart tąkart šimtąkart kaskart antrąkart
skanus skaniai skanu skanėstas skanumas skanauti paskanauti neskanus
gražus gražiai gražu grožis grožėtis gražuolė gražuolis gražinti pagražinti grožybė gražumas pagražėti grožinis pasigrožėti negražus grožėjimasis
puošti papuošti pasipuošti puošnus papuošalas puošmena puoštis išpuošti papuošimas puošnumas
juodas juoda juodaplaukis juoduoti pajuoduoti juodinti juodraštis juodaodis juodumas juosvas juodmedis
baltas balta baltyti baltinti balti išbalti baltymas baltumas balsvas balinti išbalinti baltaodis baltiniai
raudonas raudona raudonuoti paraudonuoti raudonis raudonėti rausvas raudonplaukis rausti parausti raudonviršis raudonikis raudonkepuraitė
mėlynas mėlyna mėlynė mėlynuoti mėlynakis melsvas mėlis
žalias žalia žalumynas žaliuoti žalumynai žalsvas žaluma žalumas žolė žolelė žolinis žoliapjovė žolynas vaistažolė žolėdis pažaliuoti
geltonas geltona geltonuoti gelsvas gelta pagelsti geltonumas pageltonuoti
rudas ruda rusvas rudaplaukis rudakis
ruduo rudeninis rudenėti rudeniškas
spalva spalvotas spalvingas spalvinti nuspalvinti spalvelė bespalvis vienspalvis spalvingumas įvairiaspalvis margaspalvis spalvinimas atspalvis
šviesa šviesti šviestuvas šviesus šviesiai apšviesti šviesoforas švietimas šviesėti šviesuolis nušvisti prašviesėti apšvietimas švytėti švytėjimas prašvisti pašviesti šviesiaplaukis nušviesti
tamsa tamsus tamsėti sutemti temti tamsiai prietema sutemos tamsuolis patamsis tamsinti tamsiaplaukis užtemimas aptemti temdyti sutamsėti
saulė saulėtas saulėlydis saulėtekis saulutė saulėgrąža saulėgrįža pasaulis pasaulinis pasaulėžiūra saulelė
sniegas snigti sniegena snieguotas snaigė prisnigti pasnigti sniegelis sniegynas snygis sniegulė apsnigti snieginis
lietus lyti lietingas palyti lietutis prilyti liūtis lietpaltis lietsargis sulyti nulyti pralyti lynoti
lieti išlieti palieti liejimas laistyti palaistyti užlieti įlieti laistytuvas perlieti apsilieti laistymas lietinis
vėjas vėjuotas vėjelis vėjarodis vėjaraupiai priešvėjis pavėjui užuovėja
vasara vasarinis vasaroti vasarnamis pavasaris pavasarinis vasarotojas vasarvietė pavasarėti pavasariškas vasariškas vasaris vasarojus
žiema žieminis žiemoti žiemkentis žiemiškas peržiemoti žiemojimas
metai metinis metinės pusmetis dešimtmetis šimtmetis kasmet kasmetinis tūkstantmetis metraštis daugiametis visametis penkmetis ketvirtmetis pilnametystė nepilnametė mažametis dvimetis metukai
laikas laiku laikinas laikinai laikrodis laikraštis laikotarpis laikmatis laisvalaikis savalaikis šiuolaikinis ilgalaikis trumpalaikis vienalaikis laikmetis laikrodininkas belaikis laikinumas
laikyti laikytis palaikyti išlaikyti sulaikyti užlaikyti išsilaikyti laikymas laikysena palaikymas laikiklis išlaikymas sulaikymas atlaikyti susilaikyti prilaikyti laikymasis laikmena
laisvas laisvė laisvai išlaisvinti laisvalaikis laisvinti laisvamanis išsilaisvinti laisvumas laisvadienis nelaisvė laisvanoris
laiškas laiškanešys laiškelis
laukas laukinis laukan laukymė palaukė lauke
laukti palaukti sulaukti laukimas laukiamas susilaukti laukiamasis nelauktas nelauktai
leisti leistis paleisti išleisti nuleisti praleisti atleisti įleisti leidimas leidykla leidėjas leidinys išleistuvės prileisti išlaidos išlaidauti išlaidus atleidimas užleisti neleistinas nusileisti nusileidimas laida leistinas praleidimas laidas laidyti įsileisti pasileisti atlaidus prielaida užuolaida laidumas atlaidumas leidyba paleidimas atlaidai
laidoti palaidoti laidotuvės laidojimas
lėkti atlėkti nulėkti išlėkti lėktuvas lakūnas lakstyti palėkti lakus pralėkti lėkimas lakūnė
skristi atskristi nuskristi išskristi skrydis skraidyti skraidinti perskristi parskristi skridimas praskristi skraidymas paskraidyti
bėgti nubėgti atbėgti išbėgti pabėgti bėgimas bėgikas bėgioti pabėgėlis bėglys prabėgti įbėgti perbėgti bėgis pabėgimas bėgikė parbėgti pribėgti pabėgioti bėgiojimas subėgti
lipti užlipti įlipti išlipti nulipti laiptai laiptas laiptinė laipioti laiptelis lipimas laipiojimas palypėti laipsnis laipsniškas perlipti išlaipinti laipsniškai lipnus prilipti
kopti įkopti kopėčios pakopa kopa kopimas nukopti
lipnus lipdyti lipdukas prilipti lipdinys nulipdyti lipdymas užlipdyti limpamas prilipdyti
stoti sustoti atsistoti pastoti įstoti išstoti stotis stotelė stovėti stovykla stovyklauti stovis pastovus nustoti stovėjimas sustojimas stojamasis pastovėti stovyklautojas stovyklavietė stoviniuoti atstovas atstovauti atstovybė nepastovus stojimas pristoti stovas nuostolis atstovavimas atstovė pastovumas įstojimas nuostolingas
statyti pastatyti pastatas statybos statyba statybininkas statinys nustatyti nustatymas pristatyti pristatymas atstatyti sustatyti statytojas įstatyti užstatas įstatymas užstatyti statybinis pasistatyti perstatyti nuostata nuostatai įstatas statinė statinis
status statmenas stačias stačiai stačiakampis statumas
stabdyti sustabdyti stabdys sustabdymas stabtelėti stabdymas
sėdėti sėsti atsisėsti pasėdėti sėdynė sėdimas posėdis posėdžiauti sėdmenys prisėsti persėsti įsėsti persėdimas sėdintis sodinti pasodinti susėsti sėdėjimas sėslus užsisėdėti nuosėda
sodas sodinti sodininkas sodininkystė sodelis pasodinti sodinukas sodyba sodininkė sodinimas sodietis
gulėti atsigulti gulėjimas gultis pagulėti gultas guldyti paguldyti užgulti išgulėti suguldyti nugulti gulintis priguldyti prigulti
miegoti pamiegoti miegas miegamasis užmigti miegalius mieguistas išsimiegoti miegmaišis pramiegoti užmigdyti nemiga migdyti mieguistumas migdomasis sumigti
migla miglotas
keltis kelti pakelti atsikelti prikelti sukelti išsikelti persikelti keltas keliamas pakilti kilti užkelti iškelti nukelti kėlimas pasikelti perkelti įkelti užkilti kilnoti kilnus pakilimas įsikelti įkilti iškilti iškilmė iškilmės iškilus persikėlimas pakylėti keltuvas kilmė kilnumas kilmingas sukilti sukilimas sukilėlis
kelias keliauti kelionė keliautojas keliautoja greitkelis pakeliui kryžkelė pakelė keliukas geležinkelis keliauninkas kelelis nukeliauti apkeliauti atkeliauti iškeliauti kelioninis keleivis keleivinis keleivė vieškelis kelininkas pakeleivis bendrakeleivis keliavimas aplinkkelis pusiaukelė šalikelė
kalnas kalnelis kalnuotas kalnynas kalniukas kalnakasys nuokalnė įkalnė kalva kalnietis kalvotas pakalnė pakalnutė piliakalnis kalnagūbris ugnikalnis ledkalnis
ieškoti paieškoti paieška ieškotojas ieškojimas ieškinys apieškoti ieškovas išieškoti pasiieškoti
rasti atrasti surasti išrasti radinys atradimas išradimas išradėjas išradingas radimas atradėjas atsirasti atsiradimas nerasti susirasti
rodyti parodyti rodytis pasirodyti atrodyti įrodyti įrodymas nurodyti paroda pasirodymas rodiklis rodyklė nurodymas parodomasis rodymas parodymas laikrodis veidrodis vėjarodis
vaizdas vaizduoti pavaizduoti vaizdinis vaizdinys vaizduotė vaizdingas vaizdelis įvaizdis vaizdžiai vaizdus įsivaizduoti vaizdajuostė atvaizdas atvaizduoti vaizdavimas akivaizdus akivaizda kraštovaizdis gamtovaizdis išvaizda
pagalba pagalbinis pagalbininkas pagalbininkė gelbėti išgelbėti gelbėtojas gelbėjimas pagelbėti išsigelbėjimas gelbėtis išgelbėjimas
dėti įdėti uždėti sudėti išdėti padėtis padėjėjas padėjėja padėti pridėti priedas dėklas dėmuo atidėti atidėlioti sudėtis sudėtingas dėlioti dėlionė įdėklas dėstyti išdėstyti dėtis dėstytojas dėstytoja nudėti nusidėti pasidėti sudėtinis įsidėti dėjimas dėstymas užsidėti sudėtingumas
pradėti prasidėti pradžia pradinis pradinukas pradininkas pradmenys pradžiamokslis pradinė pradedantysis pradas pradininkė pradmuo
baigti pabaigti baigtis pasibaigti pabaiga baigiamasis užbaigti nebaigtas baigimas pabaigtuvės užbaigimas
galėti galimybė galimas galima galia įgalinti galingas negalėti negalimas negalima negalia neįgalus neįgalusis galybė negalavimas negaluoti galiūnas gal galbūt išgalėti pergalė nugalėti nugalėtojas įgalioti įgaliojimas nugalėtoja pergalingas galiojimas galioti įgaliotinis įsigalioti
galas galinis pagaliau begalinis galutinis galiausiai savaitgalis galop begalybė galūnė begalė galutinai galiukas
galva galvelė galvosūkis galvytė galvotas galvijas pagalvė pagalvėlė begalvis galvosena galvoti viršugalvis galvutė galvažudys
jėga jėgainė bejėgis pajėgus pajėgti pajėgos nepajėgti nepajėgus bejėgiškas pajėgumas
gauti negauti atgauti gavėjas gavimas gautas išgauti atsigauti apgauti apgavikas apgaulė apgaulingas apgavystė apsigauti atsigavimas įgauti pagauti sugauti gaudyti
pagauti sugauti gaudyti gaudynės gaudymas pagaudyti
siųsti atsiųsti išsiųsti nusiųsti persiųsti siuntinys siunta siuntėjas siuntimas pasiuntinys pasiuntinybė atsisiųsti siuntinėti parsisiųsti pasiųsti
mesti išmesti numesti pamesti įmesti užmesti atmesti metimas mėtyti mėtytis atmetimas pasimesti apmesti sumesti mestis permesti primesti išmėtyti primėtyti metikas
mirti numirti mirtis miręs mirtinas mirtingas nemirtingas mirtinai mirusysis mirštantis marinti numarinti maras nemirtingumas
gimti gimimas gimtadienis gimtas gimtinė gimtoji gimdyti pagimdyti gimdytojas gimdymas giminė giminaitis giminaitė giminystė giminingas naujagimis prigimtis užgimti gimda gimtasis atgimti atgimimas atgimdyti įgimtas gimdytoja
augti užaugti augalas auginti užauginti augimas auginys auklėti išauklėti auklė auklėtoja auklėtojas suaugęs suaugusysis augintinis ūgis paaugti ūgtelėti augintojas paauglys paauglė augalinis paauglystė išaugti auklėjimas auklėtinis auginimas suaugti aukštaūgis augalija augmenija prieauglis
švarus švariai švara švarinti švarumas švaruolis nešvarus nešvara švarutėlis
valyti išvalyti nuvalyti valymas valytoja valytojas valytis apsivalyti nusivalyti valykla valiklis pravalyti apvalyti valytuvas valytuvai
valdyti valdžia valdovas valdymas valdiklis suvaldyti valdyba savivaldybė valstybė valstybinis valdingas valdytojas susivaldyti savivalda valdinis valdininkas pavaldinys pavaldus užvaldyti valda valstija
tvarka tvarkyti sutvarkyti tvarkytis tvarkingas tvarkingai tvarkaraštis tvarkytojas netvarka netvarkingas tvarkymas susitvarkyti aptvarkyti apsitvarkyti tvarkytoja dienotvarkė sutvarkymas teisėtvarka darbotvarkė pertvarka potvarkis
ruošti paruošti ruoštis pasiruošti pasiruošimas paruošimas paruoštas pasiruošęs apsiruošti ruošimas ruoša ruošimasis
virti išvirti virtas virtuvė virėjas virėja virdulys virimas viralas užvirti virinti virtinis suvirinti užvirinti virtuvinis verdantis
kepti iškepti keptas keptuvė kepykla kepėjas kepsnys kepimas kepalas kepėja apkepti apkepas pakepinti kepinys kepinti keptuvas duonkepis puskepalis
pjauti nupjauti supjaustyti pjaustyti pjūklas pjūvis atpjauti perpjauti pjūtis pjaustymas žoliapjovė skerspjūvis įpjauti įsipjauti išpjauti pjovimas prapjauti papjauti
skambėti skambinti paskambinti skambutis skambus skambesys skambėjimas atskambinti perskambinti skambalas suskambėti nuskambėti prisiskambinti skambiai skambinimas
garsas garsiai garsus garsėti garsiakalbis garsinti pagarsinti garsinis pagarsėti garsumas įgarsinti išgarsėti įgarsinimas garsenybė garsiau
tylėti tyla tylus tyliai nutilti tylėjimas patylėti užtilti nutylėti tildyti aptilti tyluma patylinti pritildyti nutildyti tylenis
juokas juokauti juoktis juokingas juokingai pajuokauti nusijuokti juokdarys pasijuokti prajuokinti juokinti juokelis pajuoka pajuokti apjuokti juokavimas prasijuokti
šypsotis nusišypsoti šypsena šypsnys šyptelėti šypsenėlė šypsojimasis
verkti apsiverkti verksmas pravirkti verksmingas verkimas išsiverkti paverkti verksnys virkdyti pravirkdyti verksmingai
bijoti pabijoti baimė baimingas nebijoti baisus baisiai baisumas bailys bailus baimintis baidyklė bijojimas bebaimis baidyti baisybė pabaisa baisėtis atbaidyti nubaidyti baidytis
išgąsdinti gąsdinti išgąstis išsigąsti išsigandęs gąsdinimas pagąsdinti
džiaugtis pasidžiaugti džiaugsmas džiugus džiugiai džiuginti pradžiuginti apsidžiaugti džiaugsmingas džiaugsmingai nudžiugti nudžiuginti džiūgauti
liūdnas liūdėti liūdnai liūdesys nuliūsti nuliūdinti liūdinti nuliūdęs liūdnumas paliūdėti
laimė laimingas laimingai laimėti laimėjimas nelaimė nelaimingas laimėtojas nelaimėlis palaima laimikis laimėtoja palaiminti palaimintas pralaimėti pralaimėjimas laiminti
pykti supykti pyktis piktas piktai susipykti supykdyti piktintis pasipiktinti pykdyti piktybiškas pasipiktinimas piktadarys piktavalis piktybinis piktžolė užpykti
nustebti nustebinti stebėtis stebinti stebuklas stebuklingas nuostabus nuostabiai nuostaba stebėti stebėtojas stebėjimas pastebėti stebėtinai pastebėjimas pastaba nustebęs pastabus stebuklingai nepastebėti
įdomus įdomiai įdomu domėtis pasidomėti sudominti susidomėti domėjimasis dominti įdomumas susidomėjimas įdomybė neįdomus įdomauti
nuobodus nuobodžiauti nuobodulys nuobodu nuobodžiai nusibosti pabosti nuoboda nuobodumas
keistas keistai keista keistuolis keistenybė keistumas keistokas
keisti pakeisti keistis pasikeisti pakeitimas pasikeitimas išsikeisti keitykla kaita pakaitalas keitimas kintamas kisti kaitalioti sukeisti nepakeičiamas nekintamas pakaita kintantis kaitaliotis iškeisti kitimas kintamasis apykaita keitimasis pokytis pakitimas pakisti
kitas kitaip kitur kitoks kitados kitatautis kitąmet kitoniškas
visas visai visada visi viskas visur visiškai visuomenė visuomeninis visuotinis viso visuomet visoks visuma visata visaip visiškas visapusis visgi visagalis visuomenininkas visažinis
vienas viena vienatvė vienišas vienintelis vienuolika vienodas vienodai vieningas vienybė vienetas vienuolis vienkartinis vienuolynas suvienyti vienyti nevienodas nevienodai pavienis vienpusis vienuolė vienumas vienur vienąkart vienaip vienkiemis susivienijimas vienbalsiai vienišius vienutė vienaskaita vienareikšmis vieneri vienuoliktas vienspalvis vienovė vienetinis
du dvi dvylika dvidešimt dvejetas dviratis dvigubas dvynys dvyniai dviese dvejoti dvikova dvikalbis dvejonė dviprasmiškas dvyliktas dvidešimtas dvigubai dviratininkas dviratukas dviaukštis dvejopas dveji padvigubinti padvigubėti dvejetainis
antras antradienis antrininkas antraeilis antrinis antrokas antraip antrąkart antrinti antrarūšis
trys trečias trečiadienis trylika trisdešimt trejetas trikampis triratis trise treji trečdalis trikojis trečiokas trigubas trišalis trigubai trečiasis tryliktas trisdešimtas triaukštis
keturi ketvirtas ketvirtadienis keturiolika keturiasdešimt ketvirtis ketvertas ketveri keturkampis ketvirtokas ketvirtadalis keturiese keturkojis keturioliktas ketvirtfinalis
penki penktas penktadienis penkiolika penkiasdešimt penketas penkeri penktokas penkiese penktadalis penkmetis penkiakampis penkioliktas
šeši šeštas šeštadienis šešiolika šešiasdešimt šešetas šešeri šeštokas šešiese šešioliktas šešiakampis
septyni septintas septyniolika septyniasdešimt septynetas septyneri septynioliktas septintokas septyniese
aštuoni aštuntas aštuoniolika aštuoniasdešimt aštuonetas aštuoneri aštuntokas aštuonkojis aštuonioliktas aštuoniese
devyni devintas devyniolika devyniasdešimt devynetas devyneri devintokas devynioliktas devyniese
dešimt dešimtas dešimtis dešimtmetis dvidešimt dešimtadalis dešimtokas dešimtainis dešimtkovė dešimtukas dešimtinė
šimtas šimtmetis šimtąkart šimtinė šimtakojis šimtasis šimtametis šimtininkas šimteriopai
tūkstantis tūkstantmetis tūkstantasis
pirmas pirmadienis pirmenybė pirmininkas pirmiausia pirmininkė pirmokas pirmyn pirma pirmasis pirminis pirmtakas pirmenybės pirmagimis pirmauti pirmąkart pirmokė pirmūnas pirmykštis pirmaeilis pirmiau pirmininkauti pirmapradis
daug daugiau daugybė dauguma daugiausia daugėti daugintis daugyba dauginti daugkartinis padauginti daugmaž nedaug daugiskaita padaugėti daugialypis daugiaaukštis daugiametis daugeriopas daugelis dauginimas daugiareikšmis daugiabutis
pusė puslapis pusryčiai pusryčiauti papusryčiauti pusmetis pusbrolis pusseserė pusvalandis pusiaukelė pusinis pusiau pusiasalis pusiausvyra pusiaudienis vienpusis abipusis pusfinalis pusiaunaktis įvairiapusis pusfabrikatis pusantro
lapas lapelis lapuotas puslapis lapija žemėlapis lapinė lapuotis lapkritis belapis žiedlapis trauklapis atlapas
medis medelis medinis mediena medkirtys medžiaga medelynas medžiaginis vaismedis
medžioti medžioklė medžiotojas sumedžioti medžioklinis medžiojimas
medus medutis meduolis meduoliukas medunešis
gėlė gėlytė gėlynas gėlininkas gėlininkė gėlėtas gėlininkystė
miškas miškelis miškingas miškininkas miškinis miškininkystė pamiškė
upė upelis upinis upynas paupys upokšnis upeivis aukštupys žemupys
jūra pajūris jūrininkas jūrinis jūreivis jūreivystė jūrligė užjūris jūrlapis
ežeras ežerėlis paežerė ežeringas ežerynas
gatvė gatvelė skersgatvis gatvinis šaligatvis
mėnuo mėnulis mėnesis mėnesiena mėnesinis mėnraštis mėnesinės pusmėnulis
savaitė savaitgalis savaitinis savaitraštis savaitadienis
valanda valandinis pusvalandis valandėlė ketvirtvalandis
savas savo savybė savitas savininkas savininkė savarankiškas savarankiškai savanoris savanorė savęs savimeilė savaime savižudis pasisavinti savanaudis savanaudiškas savitarna savimonė savikritika savivaldybė savijauta savanoriškas savastis savaiminis nuosavybė nuosavas savigyna savigarba saviškis savotiškas savikaina saviraiška
jausti jaustis pajausti jausmas jausmingas jautrus jautriai jautrumas pasijausti pojūtis jutimas savijauta jutiklis užuojauta atjauta atjausti nejautrus užjausti nujausti nuojauta jausminis pajusti užjautimas juslė nejausti nepajusti pasaulėjauta
jaudinti jaudintis susijaudinti jaudulys susijaudinimas nesijaudinti jaudinantis sujaudinti susijaudinęs jaudinimasis
rūpėti rūpintis pasirūpinti rūpestis susirūpinti rūpestingas rūpestingai aprūpinti rūpinimasis susirūpinęs rūpinti susirūpinimas aprūpinimas nerūpestingas rūpestingumas parūpinti rūpintojas
kviesti pakviesti kvietimas kviestinis pakvietimas iškviesti iškvietimas pasikviesti užkviesti sukviesti kviestis kvieslys
svečias svečiuotis svetainė svetimas svetingas svetimšalis svetys svetingumas pasisvečiuoti svetur svetimauti svetingai
viešas viešai viešbutis viešnagė viešėti viešnia viešinti paviešinti viešuma paviešėti viešumas vieškelis viešinimas viešbutukas
sutikti susitikti pasitikti susitikimas sutikimas pasitikimas aptikti nesutikti nesutikimas sutiktuvės susitikinėti patikti
tikėti patikėti tikėtis pasitikėti pasitikėjimas tikėjimas tikintis nepasitikėti netikėtas netikėtai nepatikimas patikimas tikyba tikimybė tikintysis įtikinti įtikinamas įtikėti netikėtumas nepasitikėjimas įsitikinti įsitikinimas tikėtinas
tikras tikrai tikrinti patikrinti pasitikrinti tikrovė patikra tikrinimas patikrinimas tikriausiai netikras tikrintis tikroviškas užtikrinti tikrumas tikrintojas užtikrintai tikrinis netikrumas užtikrinimas apytikris
patikti nepatikti
tikslas tikslus tiksliai tikslinti patikslinti tikslumas netikslus tikslingas tikslinis netikslumas betikslis
tiesa tiesus tiesiai tiesiog tiesiogiai tiesioginis netiesa ištiesti tiesti tiesė ištiesinti nutiesti tiesinti patiesti netiesioginis tiesinis
teisė teisingas teisingai teisinis teismas teisėjas teisininkas teisybė teisėtas neteisėtas neteisingas neteisingai neteisybė teisus teisėja teisininkė teisti teisingumas teisintis pasiteisinti teisėtvarka pateisinti pateisinimas neteisus nuteisti pasiteisinimas teisinti nuteistasis lygiateisis teisėsauga teisumas išteisinti
taisyti pataisyti ištaisyti taisyklė taisymas pataisa taisyklingas taisyklingai taisykla pasitaisyti taisytis sutaisyti netaisyklingas pataisymas prietaisas įtaisas
klaida klaidingas suklysti klysti klaidingai paklysti klaidinti suklaidinti klaidžioti klaidelė klystkelis klaidinantis neklysti klaidus
didžiuotis pasididžiavimas išdidus išdidumas išdidžiai didžiavimasis
puikus puikiai puiku puikybė puikuolis puikuotis puikavimasis
drąsa drąsus drąsiai drąsuolis padrąsinti nedrąsus drįsti išdrįsti drąsinti nedrąsiai nedrįsti padrąsinimas įsidrąsinti
kaltas kaltė kaltinti apkaltinti kaltinamasis nekaltas kaltininkas kaltinimas nusikaltėlis nusikaltimas nusikalsti nekaltybė kaltininkė apkalta nusikalstamas nusikalstamumas nekaltumas
skola skolinti skolintis paskolinti pasiskolinti paskola skolingas skolininkas skolinys įsiskolinti skolinimas įsiskolinimas
pinigas pinigai piniginė pinigėlis piniginis piniguočius arbatpinigiai pinigingas rankpinigiai
kaina kainuoti įkainis nukainoti nukainotas įkainoti kainoraštis įkainojimas neįkainojamas kainodara nukainojimas savikaina
brangus brangiai brangti pabrangti branginti brangenybė brangakmenis brangumas brangusis brangiau brangenybės pabrangimas
pigus pigiai pigti atpigti pigiau piginti pigumas atpiginti
verta vertas vertė vertybė vertingas vertinti įvertinti vertinimas įvertinimas vertybinis vertintojas nevertas bevertis nuvertinti pervertinti nevertinti vertingumas
versti išversti vertimas vertėjas vertėja apversti apvirsti virsti paversti verstis pavirsti nuversti perversti perversmas vertėjauti nuvirsti parvirsti virsmas užversti
dainuoti padainuoti daina dainininkas dainininkė dainavimas dainelė dainius dainorėlis sudainuoti dainuojantis uždainuoti dainingas
groti pagroti grojimas grotuvas grojaraštis sugroti grojantis užgroti
šokti pašokti šokis šokėjas šokėja šokdynė šokinėti įšokti iššokti nušokti peršokti šokimas šuolis šokdinti užšokti atšokti šuoliuoti šuolininkas šoktelėti prišokti
muzika muzikantas muzikinis muzikalus muzikuoti muzikantė muzikavimas
menas menininkas menininkė meniškas meninis menotyra meniškumas
piešti nupiešti piešinys pieštukas piešėjas piešimas piešinėlis perpiešti pripiešti
dažyti nudažyti dažai dažymas dažytojas dažiklis perdažyti dažytas pasidažyti dažytis padažas dažas
fotografuoti nufotografuoti fotografas fotografija fotografė fotografavimas fotoaparatas fotografuotis fotografinis
traukti ištraukti patraukti nuotrauka traukinys įtraukti užtraukti trauka patrauklus sutraukti pertrauka traukimas pertraukti ištrauka nutraukti pritraukti pasitraukti traukinukas nepatrauklus pertraukėlė atsitraukti nutraukimas ištraukimas išsitraukti atitraukti potraukis trauktis pasitraukimas
trūkti nutrūkti trūkumas pritrūkti netrūkti trūkis pratrūkti įtrūkti trūktelėti įtrūkimas trūkčioti
trukti užtrukti trukmė netrukus trumpatrukmis ilgatrukmis trukdyti truktelėti
trukdyti sutrukdyti trukdis trukdymas netrukdyti
žodis žodynas žodelis žodinis žodžiu veiksmažodis žodynėlis slaptažodis bežodis priežodis naujažodis kryžiažodis keiksmažodis žodyninis
vardas pavardė vardadienis vardinis būdvardis daiktavardis įvardis vardinti pravardė vardan vardininkas įvardyti pravardžiuoti bevardis skaitvardis išvardyti vardyti vietovardis slapyvardis
vadinti pavadinti vadintis pavadinimas pasivadinti vadinimas vadinamasis vadinasi išvadinti
šaukti sušukti šaukimas pašaukti šūksnis šūkis pašaukimas iššaukti šūkauti apšaukti iššūkis šūktelėti atsišaukti atsišaukimas šūkavimas susišaukti prisišaukti šauksmas šauktukas šauksmininkas
šaukštas šaukštelis šaukštukas
lėkštė lėkštelė lėkštas
stiklas stiklinė stiklainis stiklinis stikliukas stiklainiukas stiklelis
vynas vyninė vynuogė vyndarys vynuogynas vynmedis vyndarystė
alus aludė aludaris alutis
pienas pieninis pienelis pieniškas pienininkystė pieninė pienė rūgpienis pienininkas
duona duonelė duoninė duonkepis duonriekė
kiaušinis kiaušinienė kiaušiniukas kiaušinėlis
žuvis žuvytė žuvienė žuvauti žuvėdra žuvininkystė žuvinis
žvejys žvejoti žvejyba žvejybinis pažvejoti
mėsa mėsinis mėsainis mėsininkas mėsytė mėsiškas mėsėdis mėsinė
obuolys obelis obuoliukas obuolienė obelynas obuoliauti obuolinis
bulvė bulvinis bulvytė bulvytės
daržas daržovė daržininkas daržinė darželis daržininkystė darželinukas
vaisius vaisinis vaisingas nevaisingas bevaisis vaismedis vaisingumas šakniavaisis
uoga uogauti uogienė uogelė uogautojas uogavimas vynuogė uogingas uoginis žemuogė
grybas grybauti grybautojas grybavimas grybelis pagrybauti grybinis grybiena
sriuba sriubelė srėbti išsrėbti
miltai miltinis miltuotas miltingas milteliai
malti sumalti malūnas malimas maltas maltinis malūnininkas malūnsparnis
kąsti kąsnis kąsnelis įkąsti sukąsti kandžiotis įkandimas atkąsti užkąsti užkandis užkandžiauti kandus užkandinė apkandžioti kandžioti atsikąsti užkandėlė prikąsti perkąsti kandis
alkanas alkis išalkti išalkęs alkti praalkti
troškulys ištroškęs trokšti troškimas ištrokšti troškus užtrokšti troškinti troškinys trokštamas
šventė švęsti šventas šventinis atšvęsti šventykla šventasis šventimas pašventinti šventovė šventiškas šventiškai šventumas šventikas šventinti šventvagystė pasišvęsti pasišventimas
kalėdos kalėdinis kalėdaitis kalėdoti
velykos velykinis velykaitis
apsirengti rengtis nusirengti persirengti rengti surengti rengėjas renginys apranga įranga įrengti įrengimas parengti rengimas pasirengti pasirengimas įrenginys aprengti parengtis apsirengimas nurengti pasirengęs ranga rangovas įrengtas rengimasis persirengimas parengimas išsirengti
vilkti apsivilkti nusivilkti vilkėti persivilkti pavilkti nuvilkti įvilkti vilkimas išsivilkti atsivilkti vilkikas vilkinti apvalkalas užvalkalas
vilkas vilkiukas vilkė vilkinis vilkolakis vilkšunis
viltis viltingas nusivilti nusivylimas beviltiškas neviltis viltingai beviltiškai nuvilti nusivylęs
kepurė kepuraitė kepurėlė raudonkepuraitė
marškiniai marškinėliai
batas batai batelis bateliai batukas batsiuvys batraištis
siūti pasiūti siuvėjas siuvėja siūlas susiūti siuvinys siuvinėti siuvimas įsiūti siūlė prisiūti siuvykla išsiuvinėti batsiuvys persiūti siuvinėjimas siuvamas sąsiuvinis
siūlyti pasiūlyti pasiūlymas pasiūla siūlymas siūlytis pasisiūlyti įsiūlyti siūlomas
megzti numegzti mezgimas megztinis mazgas mezginys mezgėja užmegzti megztukas mazgelis užmazgyti
rišti surišti pririšti atrišti užrišti raištis ryšys ryšulys batraištis raištelis perrišti susirišti ryšininkas ryšuliukas išrišti aprišti rišamas parišti prisirišti prisirišimas kaklaraištis sąryšis
ryškus ryškiai ryškumas paryškinti išryškinti ryškėti išryškėti raiška raiškus išraiška raiškiai išraiškingas
reikšti išreikšti reikšmė reikšmingas išraiška raiška raiškus išraiškingas pareikšti pareiškimas pareiškėjas reiškinys reikštis pasireikšti nereikšmingas vienareikšmis mažareikšmis reiškimas daugiareikšmis reikšmingai pasireiškimas saviraiška apraiška
reikėti reikia reikalas reikalauti reikalingas reikalavimas prireikti nereikia nereikalingas poreikis reikalingumas reikmenys pareikalauti pareikalavimas reiklus reikmė reikalaujamas nereikėti
pareiga pareigos pareigūnas pareigingas pareigūnė įpareigoti pareigingai pareigybė pareigingumas įpareigojimas
įvairus įvairiai įvairovė įvairinti įvairumas paįvairinti įvairiaspalvis įvairiapusis
panašus panašiai panašumas panašėti nepanašus supanašėti
skirtis skirti skirtingas skirtingai skirtumas atskirti atskiras atskirai išskirti išsiskirti skyrybos skyrius paskirti paskyrimas paskirtis skyryba skirstyti paskirstyti išskirtinis perskirti skiriamasis susiskirstyti perskyra paskyra skirtukas atskirtis išskirtinai skiriamas poskyris priskirti neatskiriamas išsiskyrimas
lygus lygiai lygis lyginti palyginti lygybė lygintuvas palyginimas lyguma išlyginti sulyginti lygiosios nelygus lygiateisis nelygybė lygiagretus lygtis lyginis lygumas lygiuotis prilygti lygintis lyginimas nepalyginamas nelyginis lygiavertis
sąlyga sąlygos besąlygiškas sąlyginis sąlygoti sąlygiškai besąlygiškai
bendras bendrai bendrauti bendravimas bendrovė bendrabutis bendruomenė bendradarbis bendradarbė bendraamžis bendraklasis bendrininkas bendrija bendrystė bendrakeleivis bendrinis bendruomeninis bendraklasė bendramintis pabendrauti bendražygis bendramokslis apibendrinti apibendrinimas bendradarbiauti bendradarbiavimas bendraautoris bendrakalbis bendraujantis
amžius amžinas amžinai bendraamžis amžinybė amžininkas viduramžiai viduramžiškas
lietuva lietuvis lietuvė lietuviškas lietuviškai lietuvaitė lietuvybė sulietuvinti lietuvinti
vilnius vilnietis vilnietė vilnietiškas vilniškis
kaunas kaunietis kaunietė kauniškis
klaipėda klaipėdietis klaipėdietė
latvija latvis latvė latviškas latviškai
lenkija lenkas lenkė lenkiškas lenkiškai
rusija rusas rusė rusiškas rusiškai
vokietija vokietis vokietė vokiškas vokiškai
prancūzija prancūzas prancūzė prancūziškas prancūziškai
anglija anglas anglė angliškas angliškai anglis
italija italas italė itališkas itališkai
ispanija ispanas ispanė ispaniškas ispaniškai
japonija japonas japonė japoniškas japoniškai
korėja korėjietis korėjietė korėjietiškas korėjietiškai
amerika amerikietis amerikietė amerikietiškas
ukraina ukrainietis ukrainietė ukrainietiškas
baltarusija baltarusis baltarusė baltarusiškas
europa europietis europietiškas europinis europietė
estija estas estė estiškas
šalis šalininkas svetimšalis trišalis pašalinis pašalietis dvišalis vienašališkas
šalia šalutinis pašalinis pašalinti šalinti šalin šalikelė šalimais pašalinimas pašalietis šalintis nuošalus
šonas šoninis pašonė šonkaulis
užsienis užsienietis užsienietė užsieninis užsienietiškas
kaimas kaimynas kaimynė kaimiškas kaimietis kaimelis kaimynystė kaimyninis kaimyniškas
tauta tautinis tautybė tautietis tautiškas tarptautinis tautosaka tautietė tautodailė kitatautis tautiškumas
kraštas kraštinis kraštotyra kraštietis kraštutinis pakraštys kraštovaizdis kraštinė
krantas pakrantė krantinė
durys durininkas durelės tarpduris
langas langelis palangė langinė langinės belangis
stogas pastogė stogelis stoginė
siena sienelė pasienis sieninis sienojas pasienietis užsienis užsienietis
kambarys kambarėlis kambariokas kambariokė kambarinis kambariukas prieškambaris
stalas staliukas stalius staltiesė užstalė stalelis stalčius stalčiukas stalinis stalviršis pastalė prekystalis
kėdė kėdutė kėdelė
lova lovelė lovatiesė lovytė
vonia vonelė voniutė
skalbti išskalbti skalbimas skalbykla skalbiniai skalbinys skalbyklė skalbėja išsiskalbti skalbiamas
prausti nusiprausti praustis prausykla prausimasis prausimas praustuvas nuprausti prausiamasis išsiprausti apsiprausti
muilas muilinas muilinti muiluotas muilinė išmuilinti
šluoti iššluoti šluota pašluoti šluostyti nušluostyti šluostė rankšluostis šlavėjas šlavinys sušluoti nusišluostyti išsišluostyti šlavimas šluostytis nušluoti
šukos šukuoti šukuotis susišukuoti šukuosena šukavimas iššukuoti
raktas rakinti užrakinti atrakinti raktelis užraktas įrakinti raktinis raktažodis užsirakinti raktininkas atsirakinti
įjungti išjungti jungti jungiklis sujungti prijungti prisijungti jungtis jungimas susijungti junginys sąjunga perjungti jungtinis sąjungininkas atjungti atsijungti jungtuvės jungtukas jungiamas susijungimas įjungimas išjungimas prisijungimas
degti uždegti sudegti degtukas degtinė deginti sudeginti padegti degalai degalinė uždegimas nudegti degimas padegėjas įdegti įdegis deginimas nusideginti degus dagtis nudegimas išdegti deglas padegimas užsidegti apdegti deginimasis nuodėgulis deguonis
ugnis ugniagesys ugnelė ugnikalnis ugninis ugniakuras ugniavietė ugningas
gesti užgesti užgesinti gesinti gesintuvas ugniagesys gesinimas prigesinti
gesti sugesti sugadinti gadinti gedimas sugedęs gendantis pagesti
laužyti sulaužyti sulūžti laužas lūžti lūžis laužytis išlaužti laužtuvas nulaužti atlaužti nulūžti laužti įlaužti įsilaužti įsilaužimas įsilaužėlis palūžti laužavietė perlaužti ledlaužis nuolauža atlauža
kirsti nukirsti iškirsti kirvis sankirta kirtimas perkirsti kirtis kirtėjas medkirtys sukirsti kirčiuoti įkirsti kertamas
kirpti nukirpti kirpėjas kirpėja kirpykla kirpimas apkirpti nusikirpti kirptis iškarpa iškirpti karpyti karpinys pasikirpti
mušti sumušti pramušti muštis mušimas muštynės numušti primušti atmušti užmušti išmušti sumuštinis susimušti mūšis sumušimas
kovoti kova kovotojas kovinis dvikova kovingas dešimtkovė iškovoti kautis kautynės nukauti kovotoja
karas karinis kareivis karys kariauti karžygys kariuomenė kariškis karininkas pokaris prieškaris karingas pokarinis kareivinės kariškas karžygiškas kariūnas tarpukaris kariauna prieškarinis
taika taikus taikiai susitaikyti taikytis taikinti taikdarys sutaikyti taikumas susitaikymas
taikyti pritaikyti taikinys taiklus taikymas pataikyti nusitaikyti taikomas pritaikymas nutaikyti prisitaikyti taikomasis prisitaikymas taiklumas
vogti pavogti vagis vagystė vagišius apvogti vogtas vogimas vagiliauti šventvagystė išvogti
slėpti paslėpti slėptis pasislėpti paslaptis paslaptingas slaptas slaptai slapyvardis slėpynės slapstytis slėptuvė slaptažodis paslaptingai slėpimas slaptukas nuslėpti slapukas slaptumas slapukauti paslaptingumas neslėpti
mirksėti mirktelėti akimirka mirksnis sumirksėti akimirksnis pamirksėti akimirksniu mirkčioti
mirkti mirkyti išmirkti pamirkyti mirkymas permirkti
pamiršti užmiršti užmaršus užmarštis neužmirštuolė pamirštas nepamirštamas neužmirštamas užuomarša užmirštas
stengtis pasistengti pastangos įstengti stengimasis pastanga
bandyti pabandyti bandymas išbandyti bandomasis išbandymas bandytojas
mėginti pamėginti mėginys mėginimas
pavykti nepavykti
sekti pasekti sekėjas sekėja sekimas pasekmė sekantis pasekėjas atsekti seklys susekti nuoseklus nuoseklumas persekioti persekiojimas
sektis pasisekti sėkmė sėkmingas sėkmingai nesėkmė nesėkmingas pasisekimas nepasisekti nusisekti nesisekti
vykti įvykti atvykti išvykti nuvykti vykdyti įvykdyti įvykis vyksmas išvyka atvykimas išvykimas vykdymas vykdytojas parvykti vykdomasis atvykėlis įvykdymas užvykti
grįžti sugrįžti grąžinti grąža grįžimas sugrąžinti grąžinimas sugrįžimas negrįžti saulėgrįža grįžtamas negrįžtamas negrįžtamai grįžtamasis
sukti suktis pasukti apsukti susukti sukinėtis posūkis sūkurys suktukas atsukti atsuktuvas įsukti išsukti persukti užsukti apsisukti sukčius sukčiauti galvosūkis atsisukti pasisukti sūkis sukimas suktinis suktinukas nusukti užsukamas sukinys sukamas susisukti apsisukimas sukčiavimas sūkuringas
kristi nukristi iškristi įkristi kritimas kritulys krituliai lapkritis užkristi atkristi parkristi krintantis sukristi nukritimas nuokrytis prakristi
griūti nugriūti sugriauti sugriūti griauti griuvėsiai nugriauti griūtis pargriūti griovimas griuvimas griovys apgriuvęs įgriūti
griausmas griausti griaustinis griausmingas sugriaudėti griaudėti
žaibas žaibuoti žaibiškas žaibiškai žaibolaidis sužaibuoti
dangus dangoraižis dangiškas padangė
dengti uždengti dangtis dangtelis atidengti apdengti danga priedanga uždanga padengti pridengti dengtas nudengti dengimas dangalas dangstyti atidengimas
kloti pakloti užkloti antklodė paklodė apkloti klotis klojimas užsikloti apklotas susikloti klostyti atkloti išklotinė paklotas nukloti
viršus viršutinis viršūnė viršininkas viršininkė paviršius viršum viršyti paviršutiniškas viršijimas viršelis viršugalvis viršvalandis viršvalandžiai viršūnėlė paviršinis stalviršis paviršutiniškai viršaitis raudonviršis
apačia apatinis apačioje apatiniai
vidus vidinis viduje vidurys vidutinis vidurnaktis vidurdienis vidurkis vidurinis viduriuoti viduramžiai viduriai vidutiniškai vidutiniokas
išorė išorinis išoriškai
priekis priekinis priekyje
kabėti pakabinti kabinti kabykla pakaba priekaba kablys kabutės kabintis prikabinti užkabinti kablelis nukabinti priekabus kabinimas kabyklė kabantis kabliukas užsikabinti pakabukas priekabiauti prisikabinti priekabiavimas apkabinti
priešas priešingas priešingai priešiškas prieštarauti pasipriešinti priešininkas priešintis prieš priešpiečiai prieškaris prieštaravimas priešininkė priešingybė pasipriešinimas prieštaringas priešiškumas priešvėjis
pietūs pietauti papietauti pietinis popietė priešpiečiai pietietis popietinis pietryčiai pietvakariai pietavimas pietietiškas
šiaurė šiaurinis šiaurietis šiaurietiškas šiaurys
tarp tarpas tarpinis tarpininkas laikotarpis tarptautinis tarpusavis tarpais tarpduris tarpeklis tarpininkauti tarpininkavimas tarpusavio
vieta vietinis vietovė vietoj vietelė vietininkas gyvenvietė vietovardis vietomis darbovietė vasarvietė stovyklavietė laužavietė prekyvietė aklavietė turgavietė statybvietė vienvietis dvivietis
plotas plotelis plotis plotmė
aikštė aikštelė
aiškus aiškiai aiškinti paaiškinti paaiškinimas aiškintis išsiaiškinti aiškinimas aiškumas neaiškus paaiškėti neaišku aišku aiškėti neaiškumas neaiškiai išaiškinti pasiaiškinti pasiaiškinimas išaiškėti aiškiaregys aiškiaregystė išaiškinimas
regėti regėjimas reginys regykla regimas neregys aiškiaregys regėtojas trumparegis silpnaregis toliaregis regimybė aiškiaregystė
toli tolimas tolis toliau tolti nutolti tolumoje toluma netoli tolesnis tolimesnis nutolęs nuotolis atitolti netolimas nuotolinis toliaregis
arti artimas artėti artinti priartėti artimasis artumas artintis artimieji artinimasis artėjantis suartėti artėjimas artimai artyn
arklys arklidė arkliukas arkliena arkliškas
šuo šuniukas šunelis šunytis šuninis šuniškas šunidė šunininkas vilkšunis
katė katinas kačiukas katinėlis katytė
paukštis paukštelis paukštiena paukštininkystė paukščiukas paukštidė paukštynas
višta viščiukas vištiena vištelė vištidė vištytė
karvė karvutė karvidė
jautis jautiena
kiaulė kiauliena kiaulytė kiaulidė kiaulystė kiauliškas kiaulininkystė
avis aviena avelė avinas avinėlis avidė avikailis avininkystė
ožys ožka ožiukas ožkytė
zuikis zuikutis zuikelis
kiškis kiškutis kiškelis
meška meškiukas meškinas meškutė meškėnas
lapė lapiukas lapinas lapytė laputė
pelė peliukas pelytė pelėda pelėkautai
bitė bitutė bitininkas bitininkystė bitelė bitynas bitininkauti
skubėti paskubėti pasiskubinti skuba skubus skubiai skubinti skubėjimas nuskubėti atskubėti neskubėti paskubomis skubotas skubotai išskubėti
vėluoti pavėluoti vėlus vėlai vėlavimas vėlesnis vėliau pavėlavimas vėlyvas pavėluotas pavėluotai vėliausias
ankstus anksti ankstyvas anksčiau ankstesnis paankstinti ankstinti išankstinis
baras barmenas
barti barnis bartis susibarti išbarti subarti pabarti
ginčas ginčytis susiginčyti ginčytinas neginčijamas ginčijamas nenuginčijamas nuginčyti ginčijimasis
ginti apginti apsiginti gynėjas gynyba gintis gynimas ginklas ginkluotas gynybinis ginkluoti nusiginkluoti ginkluotė beginklis nuginkluoti ginkluotis gynėja apsigynimas savigyna
saugoti apsaugoti saugus saugiai saugumas apsauga saugotis apsaugininkas pasisaugoti saugykla saugojimas nesaugus išsaugoti saugotojas pasaugoti nesaugu saugu aplinkosauga gamtosauga sauga saugas teisėsauga
pavojus pavojingas pavojingai nepavojingas pavojingumas
kenkti pakenkti kenksmingas kenkėjas nekenksmingas kenkimas kenksmingumas nekenkti kenkėjiškas
kraujas kraujuoti kraujotaka kraujagyslė kruvinas kraujavimas kraujospūdis mažakraujystė sukruvinti
kaulas kaulėtas kaulinis kauliukas kaulelis šonkaulis nugarkaulis pašonkaulis žandikaulis
oda odinis odelė juodaodis baltaodis
kūnas kūniškas kūnelis antkūnis įkūnyti įsikūnyti įsikūnijimas
kvėpuoti įkvėpti iškvėpti kvėpavimas įkvėpimas atsikvėpti kvapas kvėptelėti nekvėpuoti pakvėpuoti įkvepiantis kvepėti kvepalai kvapnus iškvėpimas atokvėpis atsikvėpimas pakvipti pasikvepinti kvapusis kvepiantis
uostyti pauostyti uoslė apuostyti užuosti
uostas uostamiestis
oras orinis oro orlaivis oreivis oreivystė beoris
laivas laivelis laivyba laivynas laivininkystė orlaivis burlaivis garlaivis laivininkas
valtis valtelė valtininkas
irkluoti irklas irkluotojas irklavimas irklentė irkluotoja
burė buriuoti burlaivis buriavimas buriuotojas burinis buriuotoja burlentė
ratas ratelis dviratis dviratininkas triratis ratai ratukas vairaratis ratuotas keturratis ratlankis
vairas vairuoti vairuotojas vairuotoja vairavimas vairininkas vairaratis pavairuoti vairuojantis
degalai degalinė
spausti paspausti spaudimas nuspausti prispausti išspausti spaudinys spauda spausdinti atspausdinti spaustuvė spausdintuvas įspūdis įspūdingas įspausti spausdinimas suspausti spūstis įspūdingai spūdis kraujospūdis atspaudas apspausti atspausti užspausti
durti įdurti durklas dūris susidurti susidūrimas pradurti sudurti nudurti įsidurti durstyti
traškėti traškutis traškus traškučiai traškesys sutraškėti
tekėti ištekėti nutekėti tekėjimas tekantis saulėtekis įtekėti tėkmė pratekėti kraujotaka nuotekos ištekėjusi užtekėti pritekėti ištakos nutekėjimas
takas takelis pirmtakas kraujotaka įtaka ištaka
įtaka įtakingas
tekti patekti užtekti atitekti netekti netektis patekimas užtektinai netekimas
teikti pateikti suteikti teikėjas pateikimas teikimas tiekti tiekėjas tiekimas patiekti patiekalas suteikimas
teigti teiginys teigiamas teigiamai teigimas
neigti neigiamas neigiamai paneigti neigimas paneigimas nepaneigiamas
steigti įsteigti steigėjas steigimas įstaiga steigiamasis įsteigimas steigėja
staiga staigmena staigus staigiai staigumas
kurti sukurti kūrėjas kūryba kūrybinis kūrybingas kūrinys kūrybiškas kūrimas įkurti įkūrėjas įsikurti kūrėja sukūrimas įkūrimas kūrybiškai atkurti kūrybingumas įkurtuvės susikurti atkūrimas kūrybiškumas kurtis naujakurys įsikūrimas kūrinija
kūrenti užkurti kuras kūrenimas ugniakuras pakūrenti
gaminti pagaminti gamyba gaminys gamintojas gamykla gaminimas pasigaminti gamybinis gamintis gaminamas gamyklinis
gamta gamtininkas gamtinis gamtosauga gamtovaizdis antgamtinis gamtininkė gamtosaugininkas
naudoti panaudoti naudotis pasinaudoti nauda naudingas naudojimas naudotojas naudotas nenaudingas naudojamas išnaudoti nenaudėlis nenaudojamas išnaudotojas sunaudoti savanaudis išnaudojimas panaudojimas naudingumas naudotoja savanaudiškas naudmena sąnauda
vartoti vartotojas vartojimas suvartoti pavartoti vartojamas vartotoja vartosena
vartai vartininkas vartelis varteliai
sportas sportininkas sportininkė sportuoti sportinis sportiškas pasportuoti sportavimas sportiškai
futbolas futbolininkas futbolininkė futbolinis
krepšinis krepšininkas krepšininkė
krepšys krepšelis krepšinis krepšininkas krepšininkė
kamuolys kamuoliukas kamuolinis
komanda komandinis komanduoti
bilietas bilietėlis
kasa kasininkas kasininkė
kasti iškasti kasinėti užkasti kasykla kasinėjimas atkasti kalnakasys įkasti kastuvas kasimas perkasti pakasti iškasena apkasas iškasenos kastuvėlis
paštas paštininkas paštininkė
bankas bankininkas bankinis bankomatas bankininkystė bankininkė banknotas
telefonas telefoninis
kompiuteris kompiuterinis kompiuterininkas kompiuterizuoti
elektra elektrinis elektrikas elektronika elektroninis elektrinė elektronas
istorija istorinis istorikas istoriškai istoriškas istorikė priešistorė priešistorinis
kultūra kultūrinis kultūringas kultūringai nekultūringas
politika politikas politinis politikė politikuoti
ekonomika ekonominis ekonomistas ekonomiškas
technika technikas techninis technologija technologinis techniškas
turistas turizmas turistinis turistė turistauti
studentas studentė studijos studijuoti studija studentiškas studijavimas
universitetas universitetinis
gimnazija gimnazistas gimnazistė
klasė bendraklasis bendraklasė klasiokas klasiokė
egzaminas egzaminuoti egzaminuotojas
profesija profesinis profesionalas profesionalus profesionaliai
direktorius direktorė direkcija
programa programuoti programuotojas programavimas programėlė programinis programuotoja
planas planuoti suplanuoti planavimas planinis suplanuotas planuotojas neplanuotas perplanuoti
organizuoti organizatorius organizacija organizavimas suorganizuoti organizatorė organizacinis organizuotas
informacija informuoti informacinis informatika informavimas informatyvus
problema problemiškas probleminis
rezultatas rezultatyvus
idėja idėjinis
svajoti svajonė svajotojas pasvajoti svajingas svajojimas svajotoja svajoklis svajingai svajoklė
sapnas sapnuoti sapnuotis susapnuoti sapnininkas
bažnyčia bažnytinis bažnytėlė bažnytkaimis
dievas deivė dievaitis dieviškas dievinti dievybė dievobaimingas bedievis dieviškai pusdievis
melstis melsti pasimelsti malda maldininkas maldauti maldaknygė maldavimas maldingas
velnias velniškas velniukas velniškai velniava
būdas būdingas būdvardis būdinga lengvabūdis lengvabūdiškas apibūdinti apibūdinimas nebūdingas pobūdis
rūšis rūšiuoti rūšiavimas išrūšiuoti antrarūšis surūšiuoti
dalis dalyvauti dalyti dalytis dalintis dalinti pasidalinti pasidalyti išdalinti padalinti dalyvis dalyvė dalyvavimas dalelė dalinis padalyti padalinys dalybos dalijimas dalijimasis dešimtadalis ketvirtadalis sudalyvauti trečdalis penktadalis nedalomas išdalyti
dalykas dalykinis dalykiškas
daiktas daiktelis daiktavardis daiktinis
rekomenduoti rekomendacija parekomenduoti rekomenduojamas rekomendavimas
kontrolė kontroliuoti kontrolierius kontroliuojamas kontrolinis sukontroliuoti nekontroliuojamas kontrolierė
registruoti registracija registratūra užregistruoti registruotis užsiregistruoti registras registravimas registratorė registruotas
vizitas vizitinis vizituoti
komentaras komentuoti pakomentuoti komentatorius komentavimas
kinas kinoteatras kinematografija
filmas filmuoti nufilmuoti filmavimas filmukas filmavimasis filmuotis
teatras teatrinis teatrališkas kinoteatras teatralas
muziejus muziejinis muziejininkas
biblioteka bibliotekininkas bibliotekininkė bibliotekinis
restoranas restoranėlis
baseinas baseinėlis
turgus turgavietė turgelis
kiemas kiemelis kieminis vienkiemis kiemsargis
akmuo akmenukas akmeninis akmenuotas brangakmenis akmenynas suakmenėti akmenėlis akmenligė akmentašys
auksas auksinis auksakalys paauksuoti auksuotas auksaplaukis auksuoti
sidabras sidabrinis sidabruotas pasidabruoti
geležis geležinis geležinkelis geležinkelininkas
popierius popierinis popierėlis popieriukas
smėlis smėlėtas smėlynas smėlingas smėlinis priesmėlis
dulkė dulkėtas dulkėti dulkės apdulkėti dulkinas dulkelė dulksna
purvas purvinas purvinti išpurvinti purvynas susipurvinti
sausas sausra sausis sausai sausinti nusausinti sausainis sausėti sausuma sausumas sausakimšas sausainiukas sausringas
džiūti išdžiūti džiovinti išdžiovinti džiovintuvas džiovykla džiovintas nudžiūti džiūvėsis džiovinimas džiūvėsiai džiova padžiūti
šlapias šlapiai sušlapti šlapti sušlapinti šlapintis šlapdriba peršlapti šlapimas šlapinti šlapumas
drėgnas drėgmė drėkti drėgnumas drėkinti sudrėkti drėgnai sudrėkinti drėkinimas drėkinamasis
tuščias tuštėti ištuštinti tuščiai ištuštėti tuštuma tuštybė tuštinti
pilnas pilnai pilnatis pilnėti pilnutinis pilnametis pilnatvė nepilnametis pilnutėlis pilnavertis pilnametystė apypilnis nepilnametė
pilti įpilti išpilti užpilti pripilti supilti pylimas užpilas nupilti įsipilti perpilti piltuvas papilti prisipilti pilstyti išsipilti apipilti apsipilti
pildyti užpildyti papildyti papildomas papildas išpildyti pildymas išsipildyti užpildas papildomai pildytis papildymas išpildymas prisipildyti atpildas
pilvas pilvukas papilvė pilvotas pilvūzas
abejoti abejonė abejingas abejotinas suabejoti neabejoti abejingai neabejotinai neabejotinas abejingumas
spręsti nuspręsti išspręsti sprendimas apsispręsti apsisprendimas sprendžiamasis nuosprendis
liesti paliesti lietimas liečiamas prisilietimas prisiliesti neliesti susiliesti neliečiamas neliečiamybė
glostyti paglostyti
bučiuoti pabučiuoti bučinys bučiuotis pasibučiuoti bučkis apibučiuoti
apkabinti apsikabinti apkabinimas apsikabinimas
kęsti iškęsti pakęsti kantrus kantriai kantrybė kančia kankinti kentėti nekantrus nekantriai kentėjimas pakenčiamas nepakenčiamas nekantrauti nekęsti kankinys kankintis nekantrumas iškentėti nepakantus kankinimas nukankinti nukentėti nukentėjęs nekantravimas nukentėjusysis pakantumas
skėsti skendimas skandinti nuskandinti nuskęsti paskęsti skęsti skenduolis nuskendęs skęstantis paskandinti
skėtis skėtelis išskėsti skėčioti skėsčioti išskėstas
skrybėlė skrybėlaitė
baldas baldai baldininkas
balsas balsuoti balsavimas balsiai balsinis balsingas vienbalsiai balsė balsuotojas balselis pabalsuoti pusbalsis priebalsis nubalsuoti pusbalsiu
tarti ištarti pritarti tartis pasitarti pasitarimas susitarti susitarimas tarimas patarti patarimas patarėjas patarlė pritarimas sutartis sutarti tarmė aptarti aptarimas patarėja sutartinis tarmiškas nesutarimas nesutarti sutartinai taryba tarybinis patarinėti nepritarti sutartinė nutarimas įtarimas įtarti santarvė prietaras tarminis
aptarnauti aptarnavimas tarnauti tarnas tarnyba tarnautojas tarnautoja tarnaitė tarnybinis patarnauti savitarna patarnautojas patarnavimas tarnavimas patarnautoja
diskutuoti diskusija padiskutuoti
kritika kritikuoti kritikas kritiškas kritiškai sukritikuoti savikritika savikritiškas kritikavimas
gerbti pagarba gerbiamas pagarbus pagarbiai gerbėjas garbė garbingas garbinti gerbėja negarbingas pagerbti nepagarbus garbinimas garbingai pagerbimas garbus nepagarba garbintojas savigarba
dėkoti padėkoti dėkingas dėkui padėka dėkingai dėkingumas nedėkingas atsidėkoti
dėmesys dėmesingas dėmesingai nedėmesingas dėmesingumas
atidus atidžiai atidumas neatidus neatidumas
dėmė dėmėtas dėmelė
tikti tinkamas tinkamai netinkamas netinkamai pritikti netikęs tinkamumas netikti
tinklas tinklelis tinklinis tinklininkas tinklalapis tinklaraštis tinklainė žiniatinklis voratinklis tinklininkė tinklaraštininkas
voras voratinklis voriukas
kietas kietai kietėti kietumas sukietėti kietinti kietasis kietakaktis užkietėti puskietis kietokas
minkštas minkštai minkštimas minkštinti suminkštėti minkštumas minkštasuolis suminkštinti minkštėti
švelnus švelniai švelnumas švelninti sušvelninti švelnėti
aštrus aštriai aštrumas aštrinti paaštrinti aštrėti paaštrėti
bukas bukumas atbukti bukagalvis atbukęs
apvalus apvalumas apvalainas suapvalinti apvalėti
kampas kampelis kampinis trikampis keturkampis stačiakampis kampuotas penkiakampis šešiakampis kampainis pakampė užkampis
gabalas gabalėlis gabalinis gabaliukas
gabus gabumas gabiai gebėti gebėjimas sugebėti sugebėjimas negabus
gabenti pergabenti nugabenti atgabenti gabenimas pargabenti išgabenti
krauti pakrauti iškrauti krautis susikrauti išsikrauti įkrauti įkroviklis krovinys krova krovikas prikrauti krūvis krautuvė krūva apkrauti krovininis perkrauti sukrauti krautuvas įkrovimas pakrovimas krūvelė apsikrauti krautuvėlė perkrova iškrovimas apkrova krautuvininkas kraustytis išsikraustyti įkrova apkrovimas
kišti įkišti kišenė iškišti kišeninis kištis įsikišti užkišti kištukas prikišti įsikišimas kišimasis kišenvagis pakišti kišenėlė užkišimas
kamštis užsikimšti užkimšti kimšti kamščiatraukis kamšyti prikimšti sausakimšas atkimšti prisikimšti sukimšti kamštelis
klijai klijuoti suklijuoti priklijuoti užklijuoti klijavimas įklijuoti
karalius karalienė karalystė karaliauti karališkas karalaitis karalaitė karaliūnas karaliavimas
ponas ponia ponaitis poniutė poniškas
pana panelė
mergaitė merga mergina mergytė mergužėlė mergautinis mergaitiškas mergvakaris mergelė mergiūkštė
berniukas bernas berniokas bernelis berniukiškas bernvakaris berniūkštis
vyras vyriškas vyriškis vyriškumas vyriškai vyrukas vyriškasis didvyris vyrauti
vyriausybė vyresnis vyriausias vyresnysis vyriausybinis vyresnybė vyrauti
šokoladas šokoladinis šokoladukas
ledas ledai ledinis ledynas ledkalnis ledainė ledukas ledinukas ledlaužis apledėti apledėjimas apledėjęs poledinis
pyragas pyragaitis pyragėlis
sultys sultingas sulčiaspaudė sultinys sula
aliejus aliejinis aliejingas
česnakas česnakinis
svogūnas svogūninis svogūnėlis
agurkas agurkėlis
pomidoras pomidorinis pomidoriukas
morka morkytė
kopūstas kopūstinis kopūstienė
grūdas grūdinis grūdelis grūdėtas
kviečiai kvietinis kvietys
sėkla sėti pasėti sėja sėjėjas pasėlis užsėti
derėti derėtis suderėti susiderėti derybos derinti suderinti derinys derybininkas dermė derinimas suderinamas derėjimasis derantis nederėti
derlius derlingas derlingumas nederlius nederlingas
kilimas kilimėlis
ypatingas ypatingai ypač ypatybė ypatumas ypatus ypatingumas
prastas prasčiau prastai prastėti suprastėti prasčiokas
paprastas paprastai paprastumas nepaprastas nepaprastai supaprastinti supaprastinimas
trintukas trinti ištrinti nutrinti patrinti trintis trynimas trynys įtrinti trynukas sutrinti
trenkti trenktis atsitrenkti trenksmas partrenkti trankytis užtrenkti trankus sutrenkti trankyti nutrenkti sutrenkimas trinktelėti
belsti pabelsti beldimas beldimasis belstis pasibelsti
kalti įkalti kalvis kalvė prikalti nukalti nukaldinti iškalti auksakalys kalimas iškaltas sukalti
plakti plaktukas plakimas suplakti išplakti plakinys plaktas nuplakti plaktuvas
kalėti kalėjimas kalinys įkalinti kalinti kalinė įkalinimas
virvė virvutė virvelė
vaiduoklis vaidentis pasivaidenti vaiduokliškas
vaidinti suvaidinti vaidinimas vaidmuo pavaidinti vaidyba vaidybinis
lūpa lūpdažis lūpytė lūpos
liežuvis liežuvėlis liežuvauti liežuvautojas
nosis nosinė nosytė nosinis
petys petnešos petnešėlė antpetis
nugara nugarinė nugarkaulis nugarinis nugarėlė
pirštas pirštinė pirštinės pirštelis antpirštis pirštukas
kaklas kaklaraištis kaklaskarė kaklelis pakaklė antkaklis
kakta kietakaktis kaktomuša
skara skarelė kaklaskarė
sijonas sijonėlis pasijonis
suknelė suknia
kelnės kelnaitės
paltas lietpaltis
lagaminas lagaminėlis
mandagus mandagiai mandagumas nemandagus nemandagiai
kuklus kukliai kuklumas kuklintis pasikuklinti nekuklus
malonus maloniai malonumas malonu malonė nemalonus nemaloniai nemalonumas malonėti maloningas nemalonė nemalonu
mielas mielai meilė mylėti mylimas meilus
drausti uždrausti draudimas draudžiamas uždraustas apdrausti apsidrausti drausmė drausmingas uždraudimas nedrausmingas draudėjas draudikas drausminti nedraudžiamas draustinis drausminis
lankyti lankytis aplankyti lankytojas lankymas apsilankyti apsilankymas lankomas lankytoja lankymasis lankomumas atlankyti nelankyti lankytinas aplankas
palankus palankiai nepalankus palankumas nepalankiai
lankas lankelis lankininkas ratlankis
lankstus lankstyti lenkti sulankstyti nulenkti lankstumas lankstinys lankstinukas sulenkti lenktas pasilenkti palenkti išlenktas nusilenkti lankstymas lankstas nelankstus lankstomas nusilenkimas
lenktynės lenktyniauti lenkti aplenkti pralenkti lenktynininkas lenktyninis lenktyniavimas aplenkimas lenkimas
linkėti palinkėti linkėjimas linkėjimai nelinkėti palinkėjimas
linksmas linksmai linksmintis pralinksminti linksmybė pasilinksminti linksminti linksmumas pasilinksminimas linksmuolis nelinksmas palinksminti linksmėti palinksmėti
ramus ramiai ramybė raminti nuraminti nusiraminti ramintis neramus neramiai ramumas nurimti aprimti aprimęs neramumas neramumai raminamasis surimti
nerimas nerimauti sunerimti nerimastingas nerimavimas sunerimęs nerimastingai
rimtas rimtai rimtis rimtumas nerimtas surimtėti nerimtai
stresas stresinis
pavargti pavargęs nuovargis vargas vargti vargšas varginti nuvarginti varginantis vargingas vargu vargšė vargingai nuvargti vargstantis nuvargęs varganas suvargti
ilsėtis pailsėti poilsis poilsiauti ilsėjimasis poilsiautojas pailsti nepailstamas poilsinis nepailstamai poilsiavimas pasilsėti poilsiavietė ilsinti poilsiautoja pailsinti
atostogos atostogauti atostogautojas paatostogauti atostogavimas atostogautoja
tingėti tinginys tingus tingiai tinginiauti patingėti tinginystė tingulys tingumas tinginė netingėti aptingti
tęsti tęstis pratęsti tęsinys pratęsimas tęsimas tęstinis užsitęsti tęstinumas nutęsti
kreipti kreiptis atkreipti kreipinys nukreipti kreipimasis kreipimas nukreipimas iškraipyti pakreipti iškreipti kraipyti krypti
kryptis krypti nukrypti kryptingas kryptingai nuokrypis kreipti nukreipti pakrypti nuokrypa kryptingumas nukrypimas
kreivas kreivė iškreivinti kreivai kreivumas kreivinti
kairė kairys kairėje kairysis kairiarankis kairėn
dešinė dešinys dešinėje dešinysis dešiniarankis dešinėn
gandas gandai
gandras gandriukas gandralizdis
lizdas lizdelis gandralizdis
sluoksnis sluoksniuotas daugiasluoksnis
slidus slidinėti slidė slidės slidininkas slidinėjimas slysti paslysti praslysti nuslysti slidininkė slidumas slidinėtojas pasislidinėti slystantis išslysti slidu slidinėtoja
čiuožti čiuožykla čiuožėjas pačiūžos pačiūža čiuožimas čiuožėja čiuožinėti nučiuožti pačiuožinėti
rogės rogutės
kaukė kaukėtas
gyvatė gyvačiukas
tvora tvorelė aptverti tverti užtvara aptvaras gyvatvorė patvorys aptvarėlis pertvara užtverti patvorė atitverti pertverti
tvirtas tvirtai tvirtinti patvirtinti tvirtovė tvirtumas patvirtinimas įtvirtinti tvirtėti sutvirtinti pritvirtinti sutvirtėti tvirtybė įsitvirtinti tvirtinimas netvirtas įtvirtinimas nepatvirtintas
pilis pilaitė piliakalnis papilys
pilietis pilietybė pilietinis pilietė pilietiškas bendrapilietis pilietiškumas
bokštas bokštelis bokštinis
varpas varpelis varpinė varpininkas
tiltas tiltelis
skylė skylutė skylėtas skylmušis
žiedas žiedelis žydėti pražysti žiedinis žiedlapis žydėjimas žiedadulkė žydintis sužydėti pražydęs peržydėti žiedadulkės nužydėti
sužadėtuvės sužadėtinis sužadėtinė žadėti pažadėti pažadas pasižadėti susižadėti pasižadėjimas žadas prižadėti
žadinti pažadinti žadintuvas prižadinti sužadinti žadinimas
pabusti atsibusti nubusti budėti budrus budėtojas prabusti budintis budinti budrumas pabudinti budėjimas prabudimas pabudimas budėtoja budriai
apetitas apetitiškas
receptas receptinis nereceptinis
operacija operuoti operacinis išoperuoti operacinė
alergija alergiškas alerginis alergikas
kosėti kosulys sukosėti kosėjimas atsikosėti kostelėti atkosėti
čiaudėti čiaudulys nusičiaudėti sučiaudėti
niežėti niežulys niežai panižti užniežėti
šlubuoti šlubas šlubčioti šlubavimas šlubis
aklas aklumas apakti aklai aklasis apakinti aklavietė apakęs akligatvis
kurčias apkursti kurtumas kurčiasis kurčnebylys apkurtinti
nebylys nebylus kurčnebylys nebyliai
gailėti gaila gailėtis pagailėti pasigailėti gailestis gailestingas gailus apgailestauti apgailėtinas gailestingumas apgailestavimas pagaila gailiai negailestingas negailėti pasigailėjimas gailestingai negailestingai gailėjimasis atgaila
gėda gėdytis susigėsti gėdingas begėdis gėdinti susigėdęs sugėdinti begėdiškas gėdingai begėdė
drovus droviai drovumas drovėtis nedrovus drovu nesidrovėti
pavydas pavydėti pavydus pavyduolis nepavydėti pavydėtinas
meluoti pameluoti melas melagis melagingas sumeluoti melagė nemeluoti melavimas nemeluotas melagingai
išdykauti išdykęs išdykėlis išdykavimas išdykti išdykėlė
bausti nubausti bauda bausmė baudžiamasis baudėjas baudinys nubaudimas nenubaustas nebaudžiamas
apdovanoti apdovanojimas apdovanotas
prizas prizinis prizininkas prizininkė
nugalėti nugalėtojas nugalėtoja pergalė pergalingas nenugalimas
varžybos varžytis varžovas varžovė varžymasis pasivaržyti
rungtynės rungtis rungtyniauti rungtyniavimas
treniruotė treneris treniruotis treniruoti trenerė treniruotas pasitreniruoti treniruoklis netreniruotas
judėti pajudėti judesys judėjimas judinti pajudinti judrus judumas nejudėti nejudamas judantis sujudėti sujudinti nejudantis judamas
liautis paliauti paliaubos nepaliaujamai nepaliaujamas nepaliauti
likti palikti pasilikti išlikti likutis atlikti liekana paliktas palikimas atliekos atliekamas atlikėjas atlikėja atlikimas užsilikti išlikimas nelikti išlikęs atlikinėti palikuonis palikuonys likęs
lemti nulemti lemtis lemtingas lemiamas nulemtas lemtingai
trikdyti sutrikti sutrikimas sutrikęs trikdis sutrikdyti trikdymas trikdžiai
ryti praryti nuryti rijimas rajus rajūnas apsirijimas apsiryti suryti ryklė
sotus sotis pasisotinti sotinti besotis sotumas sočiai nepasotinamas prisisotinti
lašas lašelis lašėti lašinti lašinukas lašinimas įlašinti nulašėti palašinti
aktorius aktorė aktorinis
artistas artistė artistiškas artistinis
rūbas rūbinė rūbininkė rūbininkas
drabužis drabužėlis drabužinė drabužiai drabužinis
puodas puodelis puodukas puodynė puodžius
peilis peiliukas
šakutė šaka šakelė šakotas šakotis šakė šakės išsišakoti išsišakojimas atšaka
šaknis įsišaknyti šakninis šaknelė šakniavaisis įsišaknijęs
uodega uodegėlė uodeguotas
sparnas sparnuotas sparnelis malūnsparnis sparnuotis besparnis sraigtasparnis šikšnosparnis
plunksna plunksnuotas plunksninis plunksnelė plunksninė plunksnuotis
kailis kailinis kailiniai avikailis kailininkas kailinukai
ragas ragelis raguotas raganosis vienaragis raguolis
ragana raganius raganauti raganiškas raganaitė
ragauti paragauti ragavimas užragauti prisiragauti
burti burtas burtininkas burtai burtininkė būrėja užburti burtažodis užburtas išburti
žavus žavėti žavėtis sužavėti žavesys susižavėti žavingas žaviai žavinga susižavėjimas apžavėti žavėjimasis apžavai
nykštukas nykštys
milžinas milžiniškas milžinė milžinkapis
herojus herojiškas herojė herojiškai herojinis
švaistyti iššvaistyti švaistūnas švaistymas švaistytis
taupyti taupus sutaupyti taupyklė taupymas taupiai taupumas netaupus pataupyti santaupos
šauti nušauti pašauti šūvis šaudyti šaudymas šaulys iššauti šautuvas šovinys sušaudyti peršauti nusišauti šaudmenys
šaunus šauniai šaunumas šaunuolis šaunuolė
grupė grupelė grupinis grupuoti grupuotė grupiokas grupiokė sugrupuoti pogrupis
būrys būrelis būriuotis susiburti suburti
vengti išvengti vengimas neišvengiamas vengiantis neišvengiamai išvengiamas
linija linijinis liniuotė linijuotas
gręžti grąžtas išgręžti gręžinys gręžimas pragręžti
ženklas ženklinti ženkliukas ženklus paženklinti ženkliai ženklinimas ženklelis
žymėti pažymėti žymus žymiai pažymys pažymėjimas žymė pasižymėti žymėjimas žymuo žymeklis atžymėti pažymėtas pažymėtinas įžymus įžymybė įžymybės pasižymintis atžyma
žingsnis žengti pažengęs žingsniuoti įžengti žingsnelis peržengti pažengti žengimas nužingsniuoti išžengti atžengti žingsniavimas
pažanga pažangus pažangiai pažangumas nepažangus
spyris spirti įspirti paspirti spardyti spardytis nuspirti paspirtukas spyruoklė atspirtis atsispirti
pavyzdys pavyzdingas pavyzdinis pavyzdžiui
lazda lazdelė
krautuvė krautuvininkas krautuvėlė krautuvininkė
sandėlis sandėliuoti sandėliukas sandėlininkas sandėliavimas
įmonė įmonininkas
verslas verslininkas verslininkė verslus verslauti verslumas verslinis
biuras biurokratas biurokratija biurokratinis
fabrikas fabrikantas
statistika statistinis statistikas
chemija chemikas cheminis chemikalas chemikė
fizika fizikas fizinis fizikė
matematika matematikas matematinis matematikė
biologija biologas biologinis biologė
geografija geografas geografinis
filosofija filosofas filosofinis filosofuoti filosofė
psichologija psichologas psichologinis psichologė
literatūra literatūrinis literatas
poezija poetas poetinis poetė poetiškas
eilė eilutė eilėraštis eiliuoti eilinis eiliškumas eiliuotas antraeilis pirmaeilis eilėdara eiliavimas
romantika romantiškas romantikas romantiškai romantizmas
fantastika fantastinis fantastas fantazija fantazuoti fantastiškas fantastiškai
tekstas tekstinis tekstukas kontekstas potekstė
tema tematika teminis tematinis
gramatika gramatinis gramatiškai gramatiškas
raidė raidelė raidynas paraidinis paraidžiui
abėcėlė abėcėlinis
akcentas akcentuoti akcentavimas
kinija kinas kinė kiniškas kiniškai kinietis kinietė
seilė seilės seilėtis apseilėti seilėtas
ašara ašaroti ašarėlė ašarotas apsiašaroti
prakaitas prakaituoti suprakaituoti prakaitavimas prakaituotas išprakaituoti
pūsti pučiamas pūslė užpūsti pripūsti papūsti pūstis išpūsti pūslelė išsipūsti nupūsti pūtimas pūga
skaidrus skaidrė skaidriai skaidrumas skaidrės praskaidrinti skaidrinti neskaidrus nuskaidrėti skaidrėti
giedras giedra pragiedrėti pragiedrulis giedrėti nusigiedrinti
debesis debesuotas debesėlis debesuotumas
rūkas rūkana
rūkyti parūkyti rūkymas rūkytas rūkalius nerūkyti rūkalas rūkykla surūkyti rūkantysis užsirūkyti
dūmas dūmyti dūmtraukis dūmai dūminis dūmelis pridūmyti dūmingas
tepti užtepti tepalas patepti tepamas sutepti ištepti užtepėlė tepimas teplioti teptukas išsitepti teptis susitepti pasitepti apsitepti
sviestas sviestinis sviestuotas sviestainis
juosta juostelė vaizdajuostė juostinis apjuosti juosti juostuotas juosmuo susijuosti prijuostė
kilogramas gramas
kilometras kilometražas
metras centimetras kilometras milimetras metrinis
litras mililitras
minutė minutėlė minutinis
sekundė sekundinis
trupinys trupėti trupinėlis sutrupinti trupinti ištrupėti nutrupėti trupus trupinėti
truputis truputį truputėlis truputėlį
šukė šukės
dužti sudužti sudaužyti daužyti duženos dūžis dužus sudužęs nedūžtamas daužytis daužymas išdaužti sudužimas išdužti išdaužyti dužena
plyšti suplyšti plyšys plėšti suplėšyti plėšyti nuplėšti atplėšti plėšikas perplėšti plėšrus plėšrūnas suplyšęs apiplėšti plėšimas apiplėšimas plėšikauti įplyšti atplaiša išplėšti nuplyšti įplėšti praplyšti plyšelis akiplėša
lopas lopyti užlopyti lopinys sulopyti lopymas
lopšys lopšelis lopšinė
griebti pagriebti sugriebti griebtis nugriebti prigriebti užgriebti
čiupti pačiupti sučiupti čiupinėti čiuptuvas nučiupti
nykti išnykti pranykti nykus išnykimas nykimas nykstantis išnykęs
naikinti sunaikinti panaikinti naikinimas naikintuvas sunaikinimas išnaikinti panaikinimas naikintojas nesunaikinamas
dingti pradingti dingimas dingęs
žūti žūtis pražūti pražūtis pražudyti žudyti nužudyti žudikas žudymas nužudymas nusižudyti savižudis savižudybė žudikė pražūtingas žudynės nužudytas savižudė išžudyti
žvilgsnis žvilgtelėti žvelgti pažvelgti žvalgytis apžvelgti įžvelgti apžvalga įžvalgus žvalgas apsižvalgyti žvalgyba įžvalga žvilgčioti apžvalgininkas žvalgybininkas žvalgyti
blizgėti blizgus blizgutis blizgesys blizgantis blizginti sublizgėti nublizginti
žvaigždė žvaigždutė žvaigždėtas žvaigždynas
kosmosas kosmonautas kosminis kosmonautika kosmonautė
planeta planetinis
raketa raketinis
kreida kreidelė kreidinis
kuprinė kupra kuprotas kuprius kuprotis kupranugaris
lėlė lėliukė lėlininkas lėlytė
sūpynės sūpuoti suptis supti įsisupti
eglė eglutė eglynas eglinis eglišakė
pušis pušynas pušelė pušinis
beržas beržynas beržinis berželis
ąžuolas ąžuolynas ąžuolinis ąžuoliukas
liepa liepaitė liepžiedis
klevas klevelis
rožė rožinis rožytė rožynas
kaštonas kaštoninis
vyšnia vyšninis vyšnynas
kriaušė kriaušaitė
citrina citrininis citrinžolė citrinmedis
apelsinas apelsininis apelsinmedis
braškė braškinis braškynas
riešutas riešutinis riešutauti riešutmedis
varlė varliukas varlytė
vabalas vabaliukas vabalėlis
musė muselė musmirė
ropoti ropinėti užropoti nuropoti roplys išropoti ropomis
šliaužti nušliaužti šliaužioti šliaužimas nuošliauža šliaužte įšliaužti
slinkti nuslinkti slinktis pasislinkti atslinkti slankioti slinkimas paslinkti praslinkti slankus
stumti pastumti stumdyti stumdytis nustumti atstumti atstumas ištumti įstumti pristumti stumtelėti atstumtasis perstumti
tempti ištempti nutempti įtempti įtampa tampyti įsitempti pertempti įtemptas pritempti patempti atitempti tempimas įtemptai tamprus tamprės
šaltinis šaltinėlis
sala salelė salynas salietis pusiasalis
banga bangelė banguoti bangavimas banguotas banglentė banglentininkas bangolaužis
žvakė žvakidė žvakelė žvakutė
lempa lempelė lemputė
veidrodis veidrodinis veidrodėlis
rėmas rėmelis rėmai aprėminti įrėminti
remti paremti parama rėmėjas remtis atremti ramstis atsiremti rėmimas paremtas prisiremti pasiremti užremti ramstyti rėmėja atrama
remontas remontuoti suremontuoti remontininkas remontavimas
mašina mašinėlė mašinistas mašininis
automobilis automobilinis automobilininkas automobilizmas
motociklas motociklininkas motociklininkė
šachmatai šachmatininkas šachmatininkė šachas
korta kortelė kortuoti
atviras atvirai atvirumas atvirukas atverti atsiverti
atvirkštinis atvirkščiai atvirkščias
verti įverti varstyti suverti užverti atverti praverti praviras vėrinys atsiverti užsiverti
naršyti naršyklė naršymas panaršyti išnaršyti
kompanija kompanionas
kolega kolegė kolegialus kolegija kolegiškas
partneris partnerystė partnerė
narys narystė narė
klientas klientė klientūra
sprogti susprogti sprogimas sprogdinti susprogdinti sprogmuo sprogdintojas sprogstamasis sprogdinimas
svaigti svaigulys svaiginti apsvaigti svaigus apsvaigęs svaigalas svaiginantis svaigalai svaigimas apsvaiginti
alpti nualpti apalpti alpimas alpulis
rizika rizikuoti rizikingas surizikuoti rizikingai rizikavimas
klimatas klimatinis
švarkas švarkelis
nuolat nuolatinis nuolatos
nuolaida nuolaidus nuolaidžiauti nuolaidžiai nuolaidumas nusileisti
kiek kiekis kiekvienas kiekybė kiekybinis
keli keletas keliese kelintas keleri keliolika keliasdešimt keleriopas
kada kadaise niekada kažkada niekados
kur kažkur niekur kurgi
kas kažkas niekas kasgi kasdien kasmet kaskart
koks kažkoks kokybė kokybiškas nekokybiškas kokybiškai kokybinis
kaip kažkaip niekaip
niekas niekis nieko niekinis niekinti niekingas paniekinti panieka niekšas niekšybė niekšiškas niekada niekur niekaip paniekinamas niekšelis
taip taipogi
čia čionai čionykštis
ten tenai tenykštis
dabar dabartis dabartinis
tuomet tuometinis anuomet
retas retai retenybė retėti retkarčiais praretėti retumas neretai išretėti
dažnas dažnai dažnis dažniausiai dažnėti dažnumas dažnokai padažnėti nedažnai
aplink aplinka aplinkinis aplinkui aplinkybė aplinkosauga aplinkiniai aplinkkelis aplinkybės aplinkosaugininkas aplinkraštis
pėsčias pėsčiomis pėstysis pėstininkas
priklausyti priklausomas priklausomybė nepriklausomas nepriklausomybė
centras centrinis
televizorius televizija
internetas internetinis
tobulas tobulėti tobulinti tobulybė patobulinti tobulinimas tobulėjimas tobulumas
labai labiau labiausiai
butelis buteliukas
loti lojimas suloti
sergėti sargas sargyba sargybinis sargauti atsargus atsargiai atsarga atsargos neatsargus neatsargiai atsarginis atsargumas neatsargumas lietsargis kiemsargis
pats pati patinas patelė
sistema sisteminis sistemingas susisteminti
asmuo asmeninis asmenybė asmeniškai asmeniškas asmenukė
ūkis ūkininkas ūkininkė ūkinis ūkininkauti
forma formuoti formulė formavimas
siekti pasiekti pasiekimas siekis siekimas susisiekti susisiekimas
projektas projektuoti projektavimas projektuotojas
pagrindas pagrindinis grindys grįsti pagrįsti pagrindimas
tirti ištirti patirti patirtis tyrimas tyrinėti tyrinėtojas tyrėjas patyrimas
norma normalus normaliai norminis
specialistas specialistė specialus specialiai specialybė
dokumentas dokumentinis dokumentacija
šnekėti pasišnekėti šnekėtis šneka pašnekovas pašnekesys
dvasia dvasinis dvasininkas dvasingumas
santykis santykiai santykinis santykiauti
riba riboti apriboti ribotas apribojimas neribotas
patenkinti tenkinti patenkintas pasitenkinimas nepatenkintas
elgtis elgesys pasielgti poelgis
energija energingas energetika
priežastis priežastinis
skelbti paskelbti skelbimas apskelbti
doras dorovė padorus dorovinis
spėti suspėti atspėti įspėti įspėjimas perspėti spėlioti
organas organizmas
komunikacija komunikuoti komunikacinis
tipas tipiškas tipinis
kaupti sukaupti kaupimas
policija policininkas policininkė
detalė detalus detaliai
siela sielotis
lenta lentelė lentyna
konkretus konkrečiai konkretumas
daktaras daktarė daktariukas
slaugyti slauga slaugė slaugytoja paslauga paslaugus
maišyti sumaišyti maišytis mišinys mišrus susimaišyti sumišti
maišas maišelis maišiukas
maistas maitinti maitinimas maistingas pamaitinti maitintis
brėžti apibrėžti pabrėžti brėžinys apibrėžimas
nagrinėti išnagrinėti nagrinėjimas
krikščionis krikščionybė krikščioniškas krikštas krikštyti pakrikštyti krikštynos krikštatėvis
kūdikis kūdikystė kūdikėlis
religija religinis religingas
stambus stambumas
situacija situacinis
produktas produktyvus produkcija produktyvumas
tradicija tradicinis tradiciškai
talpa patalpa talpykla patalpinti
pora porelė
kunigas kunigystė
finansai finansinis finansuoti finansavimas
diegti įdiegti įdiegimas
mechanika mechanikas mechaninis mechanizmas
individualus individualiai individas individualumas
žeisti sužeisti įžeisti įsižeisti pažeisti pažeidimas įžeidimas žaizda
pulti užpulti puolimas užpuolimas užpuolikas puolėjas priepuolis
krūtinė krūtis
dujos dujinis
inžinierius inžinerija inžinerinis
griežtas griežtai griežtumas sugriežtinti
stabilus stabilumas stabiliai
praktika praktiškas praktinis praktiškai praktikantas
angelas angelėlis angeliukas
stilius stilingas stilingai stilistas
autorius autorė autorinis
skatinti paskatinti skatinimas paskata
privatus privačiai privatumas
smulkus smulkmena smulkinti smulkiai
paveikslas paveikslėlis paveiksliukas
konkurencija konkurentas konkuruoti konkurencingas
mąstyti mąstymas apmąstyti pamąstyti susimąstyti mąstytojas
spindėti spindulys atspindėti atspindys spinduliuoti
automatas automatinis automatiškai
srovė srovinis
kliūti kliūtis pakliūti užkliūti
transportas transportuoti
telkti sutelkti telkinys
menkas menkinti
skiepas skiepyti pasiskiepyti skiepijimas
patogus patogiai patogumas nepatogus nepatogumas
aktyvus aktyviai aktyvumas
skleisti atskleisti paskleisti
konsultuoti konsultacija konsultantas konsultuotis
kapas kapinės
apskritas apskritis apskritimas
drebėti drebulys sudrebėti drebulė
streikas streikuoti
efektas efektyvus efektyvumas
garantija garantuoti garantinis
chirurgas chirurgė chirurgija chirurginis
globa globoti globėjas globėja
sekretorius sekretorė
egzistuoti egzistavimas egzistencija
žurnalas žurnalistas žurnalistė žurnalistika
ketinti ketinimas
mainyti mainai mainas pamaina atmaina permaina išmainyti
lydėti palydėti palydovas palydovė išlydėti lydėjimas
kvailas kvailys kvailystė kvailai kvailė kvailioti
grynas grynai grynieji grynumas
reklama reklamuoti reklaminis
prognozė prognozuoti
svyruoti svyravimas
lavinti išsilavinimas lavinimas išsilavinęs
modernus modernizuoti moderniai
kratyti iškratyti nusikratyti
administracija administratorius administratorė administracinis
tėtis tėtė tėtukas tėtušis
sieti siejimas susieti sąsaja
masė masinis masiškai
faktas faktiškai faktinis
blokas blokuoti užblokuoti
žvėris žvėrelis žvėriškas
šienas šienauti šienavimas
liudyti liudytojas liudijimas liudininkas
populiarus populiarumas nepopuliarus
merkti užmerkti atmerkti atsimerkti užsimerkti
jaukus jaukiai jaukumas nejaukus
dėžė dėžutė
burna burnelė
taškas taškelis taškuotas
nervas nervinti nervintis nervingas nervinis susinervinti
vamzdis vamzdelis
simbolis simbolinis simboliškas simbolizuoti
numeris numeruoti numeruotas
ferma fermeris
sagė sagtis saga atsegti segti užsegti susegti segtukas segtuvas prisegti
tvenkinys užtvenkti
tankus tankiai tankumas tankmė tankumynas
meistras meistriškumas meistrauti pameistrys meistriškai
logika logiškas logiškai nelogiškas
gaivus gaivinti atgaivinti gaiva gaivumas gaivinantis
erdvė erdvus erdvinis
emocija emocinis emocingas
dvaras dvarininkas dvarelis
teta tetulė
tapyti tapytojas tapytoja tapyba nutapyti
skystas skystis skystimas
eksperimentas eksperimentuoti eksperimentinis
skaldyti suskaldyti
pilkas pilkšvas pilkuma pilkai
krūmas krūmelis krūmynas
plokštė plokštelė plokščias plokštuma
pelnas pelningas pelnyti nusipelnyti užpelnyti
liepsna liepsnoti liepsnelė
indas indelis indaplovė
gardus gardžiai gardumynas gardėsis
trauma traumuoti
smagus smagiai smagumas
dairytis apsidairyti pasidairyti
bjaurus bjauriai bjaurybė bjaurėtis pasibjaurėjimas
dailus dailininkas dailininkė dailė apdaila
alkoholis alkoholinis alkoholikas nealkoholinis
nagas naginė nagingas
metalas metalinis
švedas švedė švedija švediškas švediškai
sostinė sostas
keiktis keikti prakeikti keiksmas keiksmažodis
investuoti investicija investuotojas
pageidauti pageidavimas geisti
ganyti ganykla ganytojas
dubuo dubenėlis duobė
mūras mūrinis mūryti
molis molinis
skųstis skųsti skundas apskųsti
ryžtis pasiryžti pasiryžimas ryžtingas ryžtas ryžtingai
dėdė dėdulė
periodas periodinis
priekaištas priekaištauti
gretimas greta gretinti sugretinti
riedėti riedučiai riedulys
pensija pensininkas pensininkė
maudytis išsimaudyti maudyti maudynės maudymasis
badas badauti
rėkti rėkauti rėksmas
riebus riebalai riebalas riebumas
karjera karjeristas
charakteris charakteringas
norvegas norvegė norvegija norvegiškas norvegiškai
danas danė danija daniškas daniškai
koncertas koncertuoti
paveldas paveldėti paveldėjimas paveldėtojas
triukšmas triukšmingas triukšmauti triukšmingai
stoka stokoti
raumuo raumeningas raumeninis
nuoma nuomoti nuomininkas nuomininkė išsinuomoti išnuomoti nuomotis
glausti glaustis priglausti prieglauda glaudus
žibėti žiburys žibintas žibalas žibutė žibintuvėlis
tirpti ištirpti ištirpinti tirpalas tirpinti
duslus dusti dusulys uždusti atsidusti
`;
window.LANGS.lt.lemmas = `
aš: man mane manęs manyje manim manimi mano
tu: tau tave tavęs tavyje tavim tavimi tavo
mes: mus mums mumis mūsų mumyse mūs
jūs: jus jums jumis jūsų jumyse
jis: jo jam jį juo jame
ji: jos jai ją ja joje
jie: jų jiems juos jais juose
jos: joms jas jomis
būti: yra esu esi esame esate buvo buvau buvai buvome buvote bus būsiu būsi būsime būsite būna būnu
eiti: einu eini eina einame einate ėjo ėjau eis eisiu eisime
norėti: noriu nori norime norite norėjo norėjau norėčiau norėtumėte norėtų
turėti: turiu turi turime turite turėjo turėjau turės turėsiu
gerti: geriu geri geria geriame geriate gėrė gėriau gers
žmogus: žmogaus žmogų žmogui
žmonės: žmonių žmones žmonėms
vaikas: vaikus vaikų vaikai vaikams vaiko vaiką
vaikystė: vaikystės vaikystę vaikystėje
diena: dienos dieną dienų dienas
medis: medžiai medžių medžius
draugas: draugai draugų draugus draugo draugą
karta: kartos kartoms
vertybė: vertybę vertybes vertybės vertybių
skirtumas: skirtumų skirtumai skirtumus
skirtingas: skirtingos skirtingi skirtinga
jaunas: jaunesnių jaunesnis jaunesni
laimingas: laimingesnis laiminga laimingi
išmintingas: išmintingesni išmintingesnis
lietuva: lietuvoje lietuvos lietuvą
šalis: šalyje šalies šalį šalys
šeima: šeimos šeimą šeimoje
kartas: kartai kartus
klausimas: klausimai klausimų klausimus
gimtas: gimtojoje gimtoji
blynas: blynai blynų blynus
bendrauti: bendravo bendrauja
perduoti: perdavė perduoda
suprasti: supranta suprantu suprato
atpažinti: atpažįstate atpažįsta
pastebėti: pastebite pastebi pastebėjo
išmokti: išmokote išmoko
skirtis: skyrėsi skiriasi
nesutarimas: nesutarimus nesutarimai
apibūdinimas: apibūdinime
ateitis: ateities ateitį ateityje
parduotuvė: parduotuvės parduotuvę parduotuvėje
pardavėja: pardavėjos pardavėją
moteris: moterys moterų moteris
mažas: mažesnę mažesnių mažesnis mažesnė maža
didelis: didelė didelį didelę dideli didesnis didesnė
gražus: gražių gražesnis gražesnė
būdas: būdu būdą
metai: metų metus metais
priklausyti: priklausote priklauso
tapti: tampame tampa tapo
visas: visi visų visus visa visą
`;
