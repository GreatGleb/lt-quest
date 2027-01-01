// LT Quest — word families of the course «sk» (js/family.js). The rules of the file: js/roots/lt.js. Reflexive verbs stand without sa / si.
window.LANGS.sk.famRules = {
  base: /^(aký|sa|vy|ja|ty|on|my|ten)$/,          // short dictionary forms an English gloss names in brackets: «(aký)»
  strip: s => s.replace(/\s+(sa|si)$/, ""),            // «otvoriť sa» → otvoriť
  skip: /^(sa|si)$/,
  neg: "ne",
  verb: /ť$/,
  prefix: /^(ne|do|na|ob|od|po|pre|pri|roz|u|vy|za)(?=.{4})/,
};
window.LANGS.sk.families = `
káva kávička kaviareň kávový kávovar kaviarenský
čaj čajík čajový čajovňa čajník
voda vodný vodička vodník vodopád vodovod podvodný vodnatý vodárenský
človek ľudia ľudský ľudstvo ľudový človečina ľudskosť človiečik ľudnatý
ísť prísť odísť vojsť výjsť vyjsť nájsť prejsť zísť obísť dôjsť zájsť príchod odchod vchod východ prechod chodiť chôdza chodník chodec chodba prichádzať odchádzať vchádzať vychádzať prechádzať prechádzka nachádzať schádzať schod schody schodisko obchádzať obchádzka dochádzať dochádzka chod návštevník rozchod rozísť pochod pochodovať príchodzí východisko schôdza schôdzka
obchod obchodný obchodník obchodníčka obchodovať obchodík veľkoobchod obchodovanie
východ východný juhovýchod severovýchod východniar
mesto mestský mestečko veľkomesto predmestie mešťan námestie
miesto miestny miestnosť umiestniť umiestnenie námestník miestenka premiestniť miestečko
kúpiť kupovať nákup nakupovať nakúpiť kúpa kupec kupujúci výkup vykúpiť nákupný odkúpiť skúpiť kníhkupec kníhkupectvo
dať dávať predať predávať predaj predavač predavačka predajňa výdaj vydať vydávať vydanie vydavateľ vydavateľstvo podať podávať pridať pridávať dodať dodávať dodávka oddať zadať zadanie odovzdať odovzdávať podanie dávka dodávateľ predajca vydaj výdavok pridaný dodatok dodatočný prídavok rozdať rozdávať vypredať vypredaj vypredaný vydatá poddať
jesť zjesť jedlo jedáleň jedálny jedák najesť jedlý nejedlý jedenie dojesť jedávať predjedlo
piť vypiť nápoj pitie pitný napiť pijak dopiť popíjať opiť opitý napájať pijan
dobrý dobre dobrota dobro dobrovoľný dobrovoľník dobrák dobroty dobrosrdečný dobrodružstvo dobrodruh dobrodružný dobrodinec
lepší najlepší lepšie zlepšiť zlepšenie zlepšovať najlepšie polepšiť
zlý zle zlo zlosť zlostný zloba zlodej zločin zločinec zlodejka zločinný zlostiť nazlostiť zlodejstvo
krádež kradnúť ukradnúť okradnúť kradmý vykradnúť
ráno ranný rano raňajky raňajkovať naraňajkovať raňajší
večer večera večerať navečerať večerný večierok predvečer podvečer
deň denný denne dnes dnešný denník celodenný týždeň poludnie dopoludnie popoludnie každodenný všedný narodeniny dopoludnia popoludní deníček dennodenne
poludnie poludňajší dopoludnie popoludnie dopoludnia popoludní popoludňajší
týždeň týždenný týždenník týždenne
noc nočný polnoc prenocovať nocľah nocovať nocľaháreň polnočný
čítať prečítať čitateľ čítanie čitáreň čítanka čitateľný čitateľka dočítať prečítaný nečitateľný začítať počítať
kniha knižka knižnica knižný knihovník knihovníčka kníhkupectvo kníhkupec knihovňa
písať napísať zapísať opísať podpísať prepísať vypísať písmo písmeno písanie písomný písomne spisovateľ spisovateľka zápis zápisník podpis opis nápis predpis dopis odpis rukopis popis popísať dopísať predpísať spis spisovný pravopis podpisovať zapisovať opisovať písomka prípis časopis pisár vypisovať životopis zemepis cestopis
čas časový včas časopis súčasný súčasnosť súčasne počas občas dočasný časom predčasný súčasník predčasne dočasne načas občasný polčas
časť čiastka účasť účastník čiastočný čiastočne zúčastniť súčasť čiastočka účastníčka súčiastka
hrať zahrať hra hráč hračka hrací hráčka herec herečka herný vyhrať výhra prehrať prehra hrávať ihrisko vyhrávať prehrávač hravý hranie hračkárstvo herňa hrajúci prehrávať výherca
dom domček domov doma domáci domácnosť domový domovník domovina panelák domácky domorodec bezdomovec
byť byt bytosť bývať bývanie bytový bydlisko obyvateľ obyvateľstvo obývať obývačka nábytok pobyt pobudnúť dobytok príbytok bývalý ubytovať ubytovanie ubytovňa ubytovací prebývať zbytok zbytočný zbytočne dobyť nebyť neobývaný ubytovaný spolubývajúci spolubývajúca obyvateľka
mať majetok majiteľ majiteľka majetný imanie
robiť urobiť robota robotník robotníčka výroba výrobok vyrobiť vyrábať výrobca zarobiť zarábať zárobok robot výrobný spracovať odrobiť prerobiť porobiť narobiť
práca pracovať pracovník pracovníčka pracovisko pracovný spolupráca spolupracovať spolupracovník pracovňa spracovať spracovanie pracovitý vypracovať odpracovať prepracovaný prácička
prať práčka pranie vyprať práčovňa prací oprať
otvoriť otvárať otvorený otvor otváranie otvorenie otvárač otvorene otvárací zatvoriť
zatvoriť zatvárať zatvorený uzavrieť zavrieť zatváranie
priateľ priateľka priateľstvo priateľský spriateliť nepriateľ nepriateľský priateliť priateľsky nepriateľstvo
kamarát kamarátka kamarátstvo kamarátsky skamarátiť kamarátiť
hovoriť hovor rozhovor dohovoriť dohovor prehovoriť hovorca hovorový výhovorka vyhovoriť dohovárať príhovor nahovoriť prihovoriť pohovor hovorkyňa ohovárať zhovárať
jazyk jazykový jazyčnica dvojjazyčný cudzojazyčný jazykoveda jazykovedec jazýček
reč rečník rečový prerieknuť riecť výrečný výrok rečniť porekadlo rečnícky
učiť naučiť učiteľ učiteľka učenie učebnica učebňa učivo učeň naučený vyučovať vyučovanie vyučovací doučovať učiteľský učenec doučiť odnaučiť samouk náuka náučný vyučiť učený
škola školský školák školáčka školiť školenie školiteľ školník škôlka školstvo vyškoliť predškolský spolužiak
žiak žiačka spolužiak spolužiačka žiacky
študent študentka študovať štúdium študentský štúdia vyštudovať naštudovať študovňa preštudovať študovaný
veda vedec vedkyňa vedecký vedieť vedomosť vedomie vedomý svedomie povedomie dozvedieť vedúci svedomitý nevedomý uvedomiť nevedieť vedome bezvedomie povedať odpovedať odpoveď svedok výpoveď jazykoveda prírodoveda jazykovedec
povedať odpoveď odpovedať zodpovedný zodpovednosť výpoveď vypovedať poviedka predpoveď predpovedať prepovedať zodpovedne spoveď zodpovedať spovedať nezodpovedný
poznať spoznať poznávať známy známa známosť neznámy rozoznať poznanie uznať uznanie priznať priznanie poznámka oznámiť oznámenie znalosť znalec oznam zoznámiť zoznámenie zoznam spoznávať uznávať priznávať vyznať poznatok zaznamenať záznam vyznanie známka znak značka znamenie znamenať označiť význam významný poznačiť značný oznamovať vyznamenanie
znak značka označiť označenie značiť vyznačiť značkový znamenie znamenať význam príznak značenie
vidieť uvidieť videnie viditeľný neviditeľný vidina vidno závidieť závisť závistlivý viditeľne dovidenia nevidiaci nevidieť viditeľnosť
hľadať vyhľadať hľadanie vyhľadávať vyhľadávač hľadač hľadisko hľadieť pohľad pohľadnica prehľad prehliadka prehliadnuť vzhľad ohľad náhľad pohliadnuť ohľaduplný dohľad prehľadný výhľad hľadaný prehliadať prehliadač nadhľad zahľadieť vzhľadom ďalekohľad
pozerať pozrieť pozor pozornosť pozorný pozorovať pozorovateľ pozorne prezerať prezrieť dozor nazerať pozorovanie názor upozorniť upozornenie obzor nepozorný obzerať dozorca zrak
počuť vypočuť počúvať počúvanie počutie nepočujúci započúvať počuteľný nepočuť vypočúvať
slúchať poslucháč slúchadlo sluch poslúchať poslušný slúchadlá neposlušný neposlúchať poslucháčka poslucháreň
pýtať opýtať spýtať vypytovať opýtaný dopytovať dopyt výpytovať
prosiť poprosiť prosba prosím vyprosiť prosebný
žiadať požiadať žiadosť požiadavka žiadateľ žiadaný vyžiadať nežiaduci požadovať žiaduci dožadovať
rozumieť porozumieť rozum rozumný porozumenie nerozumný zrozumiteľný dorozumieť nedorozumenie nezrozumiteľný rozumne
myslieť myšlienka premýšľať vymyslieť zmysel myseľ rozmýšľať myslenie zamyslieť premyslieť zmyselný nezmysel úmysel úmyselný úmyselne výmysel vymýšľať pomyslieť zamyslený rozmyslieť nezmyselný zmysluplný premýšľanie domýšľavý zmýšľanie
pamäť pamätať zapamätať pamiatka pamätník pamätný pamätihodnosť pamätihodnosti pamiatkový
spomenúť spomienka spomínať pripomenúť pripomienka pripomínať upomienka spomínaný pripomienkovať spomienkový
zabudnúť zabúdať nezabudnuteľný zábudlivý zabudnutý nezabúdka zabudnutie
chcieť zachcieť chcenie nechcieť nechcený nechať
ľúbiť obľúbený obľúbiť zaľúbiť zaľúbený ľúbostný zľúbiť obľuba ľúby
láska láskavý láskavosť láskavo láskyplný láskať
milý milovať zamilovať milovaný milenec milovník miláčik zamilovaný milosť milosrdný milo premilý nemilý milenka milostný umilený
žiť život živý živiť prežiť prežívať zážitok živočích výživa živobytie životný oživiť živelný výživný živočíšny životopis žijúci užiť použiť používať užívať užitočný užitok zažiť nažive požívať neživý zneužiť zneužívať používateľ použitie využiť využívať využitie nežiť neužitočný spolužitie životospráva
použiť používať použitie používateľ použiteľný použitý nepoužiteľný používaný
zviera zvieratko zvierací zverinec zver zverolekár zverina
cestovať cesta cestovateľ cestujúci cestovanie cestovný precestovať cestička cestovateľka cestovka vycestovať cestopis scestovaný cestár
vlak vláčik vlakový vliecť vlek vlečka
viesť vodič vodička vedúci vedenie doviesť previesť priviesť odviesť vodca zaviesť úvod uviesť uvádzať sprievodca sprievod odvod prevod prevádzka prevádzkovať vodiť vyviesť zvod prevádzať predviesť predvádzať úvodný dôvod odôvodniť pôvod pôvodný sprevádzať doprevadiť závod rozvod rozviesť rozvedený sprievodkyňa závodník závodiť zavádzať pôvodne
viezť voziť voz vozidlo vozík doviezť odviezť dovoz vývoz vyviezť priviezť rozvoz vozovka preprava zaviezť previezť zviezť prevoz rozvážať dovážať odvoz odvážať vyvážať
niesť nosiť priniesť odniesť prinášať nosič zniesť nosný vyniesť preniesť prenosný prenos výnos nosidlá znášať prenášať nositeľ doniesť znesiteľný neznesiteľný odnášať roznášať vynášať nosenie podnos
nos nosový nosáľ nosohltan nosík
brať zobrať vybrať zbierať zbierka výber zber zberateľ odber vyberať prebrať nazbierať pozbierať nabrať odobrať obrať výberový odoberať vybraný zberný preberať
vziať zajať najať prijať prijatie príjem príjemný prijímať zaujať zaujímavý zaujímať záujem nájom nájomník nájomné prenajať prenájom prenajímať prijateľný neprijateľný zajatec pojem dojem objať objatie príjemca výňatok zaujímavo zaujímavosť záujemca prijímač prijímačky nezaujímavý nájomníčka dojať dojímavý pojať odňať podnikať podujatie prenajímateľ najímať
príjemný príjemne nepríjemný spríjemniť nepríjemnosť nepríjemne
ruka rukáv rukavica ručný ručička rúčka rukopis zručný zručnosť ručne ručiť záruka zaručiť rukavička poručiť odporučiť odporúčať odporúčanie obrúčka príručka náruč príručný doručiť doručenie nezručný ručenie
noha nôžka nohavice nohavica nožný dvojnohý štvornohý nohavičky
oko okuliare očko očný okuliarnik okamih okamžite okamžitý očiť očividný okamžik zoči
ucho uško náušnica ušný ušatý
zub zubár zubný zubatý zubárka zúbok bezzubý zúbkovaný
hlava hlavný hlavička hlavne náhlavný hlavatý záhlavie hlavolam nadhlavník bezhlavý hlavičkový úhlavný dvojhlavý hlavátka
vlas vlasy vlasový vlások dlhovlasý vlasatý čiernovlasý
tvár tváriť tvárny stvárniť tvárový utvárať tvor tvoriť stvoriť tvorba tvorca tvorivý tvorivosť vytvoriť vytvárať utvoriť tvar výtvor výtvarník výtvarný stvorenie stvoriteľ pretvoriť vytvorenie
srdce srdečný srdiečko srdcový srdečne srdečnosť milosrdný bezsrdcový dobrosrdečný
zdravý zdravie zdraviť pozdrav pozdraviť zdravotný nezdravý zdravotník uzdraviť vyzdravieť pozdravovať zdravotníctvo ozdraviť zdravo uzdravenie zdravotnícky zdravotníčka pozdravenie
chorý choroba chorobný ochorieť ochorenie choroboplodný chorľavý chorobopis choro
nemoc nemocnica nemocný onemocnieť nemocničný
liek liečiť lekár lekárka lekársky lekáreň lekárnik liečba vyliečiť liečebný liečivý lekárstvo liečiteľ lekárnička liečenie lekárnický liečivo liečebňa zverolekár
bolieť bolesť bolestivý bolestný rozbolieť zabolieť bôľ bezbolestný boľavý
dieťa deti detský detstvo dieťatko detinský bezdetný detičky detskosť
chlap chlapec chlapček chlapčenský chlapský chlapík
dievča dievčatko dievčenský dievčina dievka
muž mužský mužstvo manžel manželka manželstvo mužný manželský mužíček mužnosť
žena ženský ženiť oženiť ženích ženatý žienka ženskosť manželka oženený ženičky
matka mama mamička materský materstvo mamka matkin maminka materčina materinský
otec otecko otcovský otčim otcovstvo otčina praotec
brat bratský bratranec bratstvo braček
sestra sestrička sesterský sesternica sestričkin
syn synček synovec synovský
dcéra dcérka dcérenka
rodina rodinný rodič rodičia rodiť narodiť narodenie narodeniny rodisko rodný rodák národ príroda prírodný úroda úrodný zrodiť pôrod pôrodnica rodičovský rodokmeň rod rodička novorodenec prírodoveda prirodzený prirodzene urodzený neprirodzený porodiť zrod
národ národný národnosť medzinárodný znárodniť národnostný vnútroštátny
starý starec staroba starnúť zostarnúť starenka starší starobylý starodávny starožitnosť starožitný staroveký starobinec starucha prastarý starovek
starosť starostlivý starostlivosť starostlivo starať postarať bezstarostný ustarostený starosta nestarať starostka
nový novinka noviny novinár novinárka obnoviť novota novoročný novomanžel novodobý znova obnova novinový novinársky obnovenie novorodenec novostavba novosť novučičký novotvar novovek
mladý mladosť mládež mladík mládenec omladnúť mladší mládenecký omladiť mláďa mladistvý
veľký veľkosť veľmi veľa zväčšiť väčší väčšina najväčší veľkolepý zveličovať zväčša veličina veličenstvo veľkomesto väčšinou zväčšenie veľkoryso veľkorysý
malý málo zmenšiť menší menšina najmenší maličký maličkosť malinký najmenej menej maloobchod nemalý zmenšenie
vysoký výška vyšší zvýšiť výškový zvyšovať najvyšší vysoko povýšiť výšina výšava zvýšenie povýšenie povyšovať výškár vyvýšený vysočina
nízky nížina nižší znížiť nízko zníženie ponížiť znižovať najnižší poníženie
dlhý dĺžka dlho dlhší predĺžiť dlhodobý predĺženie dlhoročný zdĺhavý podlhovastý dlhovlasý predlžovať nadlho
dlh dlhovať dlžník dlžný dlhopis zadlžiť zadlžený
krátky skrátiť krátko skratka kratší krátkodobý skrátka skrátený nakrátko skracovať krátkozraký skrátenie ukrátiť prednedávnom
široký šírka šíriť rozšíriť širší rozšírenie rozširovať šírenie široko širokouhlý rozšírený šíry
úzky úzko zúžiť úžina úzkosť úzkostlivý užší zúženie
hlboký hĺbka hlboko prehĺbiť hlbina hlbší hĺbkový prehlbovať priehlbina
ťažký ťažko ťažkosť obťažovať ťažoba ťarcha záťaž zaťažiť ťažiť ťažidlo sťažovať sťažnosť ťažší obťažný zaťaženie ťažkopádny preťažiť preťažený sťažiť
ľahký ľahko ľahkosť uľahčiť odľahčiť ľahkomyseľný ľahší uľahčenie ľahkovážny ľahučký
silný sila silák zosilniť posilniť posilňovňa zosilňovač násilie posila úsilie usilovný usilovať násilný posilňovať silne zosilnieť usilovne násilník bezsilný bezsilnosť nasilu vysiliť vysilený
slabý slabosť oslabiť slabnúť slabo zoslabnúť slaboch oslabenie zoslabiť zoslabnutý
rýchly rýchlo rýchlosť zrýchliť rýchlik urýchliť rýchlejší rýchlostný zrýchlenie rýchločistiareň vysokorýchlostný
pomalý pomaly pomalosť spomaliť spomalenie pomalší spomaľovať
teplý teplo teplota teplomer oteplenie teplučký otepliť zatepliť tepláreň tepláky teplotný teplejší oteplovanie zateplenie
studený studňa stud studenokrvný studnička studenec
chlad chladný chladnička chladiť ochladiť nachladnúť vychladnúť nachladnutie chladenie prechladnúť prechladnutý prechladnutie ochladnúť chládok ochladenie chladič chladnokrvný schladiť vychladiť
zima zimný zimovať prezimovať zimomriavky zimník prezimovanie
leto letný letovisko letnička predletný
jar jarný predjarie
jeseň jesenný
sneh snežiť snehuliak snehový zasnežený snehobiely sniežik snežný snehulienka nasnežiť
dážď dažďový dáždnik daždivý dážďovka dáždniček
pršať pršiplášť spŕška sprcha sprchovať osprchovať spŕchnuť pŕchať poprchať sprchový
vietor veterný veterník vetrať vyvetrať záveterný vetrák veterno prievan bezvetrie vetranie závetrie
slnko slnečný slniečko slnečnica slniť slnovrat oslniť oslnivý slnečník poslnenie
svetlo svetlý svietiť osvetliť svietnik svetielko osvetlenie vysvetliť vysvetľovať vysvetlenie svetlomet svetelný zasvietiť presvetliť osvetľovať svitať úsvit svitanie rozsvietiť svetlomodrý osvietiť
svet svetový svetoznámy celosvetový svetadiel svetobežník
tma tmavý zatmenie tmavomodrý stmievať zotmieť stmavnúť potme tmavnúť stmievanie
hora horský horal pohorie horolezec horolezkyňa hôrka náhorný horolezectvo horstvo zhora hore horný nahor nahore
horieť zhorieť horiaci horák vyhorieť prihorieť prihorený dohorieť horľavý horúci horúčava horúčka vyhorený nehorľavý
les lesný lesík lesník zalesnený zálesák lesníctvo horáreň lesnícky zalesniť
strom stromček stromový stromoradie
kvet kvetina kvetinárstvo kvitnúť rozkvitnúť kvetinový kvietok kvetinár kvetnatý kvetináč zakvitnúť rozkvet kvetinárka kvetový odkvitnúť
list listový lístok lístoček listnatý listina listovať lístie listáreň
záhrada záhradný záhradník záhradka záhradníctvo záhradníčka záhradkár ohrada hrad zahradiť hradiť hrádza ohradiť priehrada hrádok priehradka ohradený
hrad hradný hradisko hrádok hradby podhradie
more morský zámorie námorník prímorský námorný zámorský prímorie podmorský námorníctvo
rieka riečka riečny poriečie
breh nábrežie pobrežie brehový pobrežný nábrežný
jazero jazierko jazerný
ryba rybár rybársky rybí rybička rybárka rybník rybárčiť rybárstvo rybárik
vták vtáčik vtáčí vtáčka vtáctvo
pes psík psí psíček psica psisko psíčkar
mačka mačiatko mačací mačička
kôň koník konský konina koníček koniareň
krava kravička kravský kravín
sviňa sviniar svinstvo svinský
včela včelár včelí včielka včelárstvo včelín
medveď medvedík medvedica medvedí
vlk vlčí vlčiak vlčica vlkolak
líška lišiak líščí
lev levica levský levíča
jeleň jelenica jelení jelenček
chlieb chlebík chlebíček chlebový chlebník
mlieko mliečny mliekareň mliečko mliekar mliečnik
mäso mäsový mäsiar mäsiarstvo mäsitý mäsko
vajce vajíčko vaječný vajcovitý
soľ soliť slaný soľnička osoliť solený presoliť slanina presolený nesolený
sladký sladkosť sladkosti osladiť sladidlo sladko sladiť presladený sladkokyslý sladkovodný
kyslý kyslina kyslík kysnúť kyslosť vykysnúť kysnutý kyslastý okysličiť
horký horkosť horčica zahorknutý horkastý
polievka polievať poliať polievkový poliaty polievanie
liať naliať vyliať nalievať rozliať zaliať leják vylievať naliaty polievať preliať prilievať záliv zálievka príliv odliv
variť uvariť var varenie variaci varený dovariť navariť varič prevariť vývar odvar povariť pivovar kávovar varecha
kuchyňa kuchár kuchárka kuchynský kuchárska kuchynka
piecť upiecť pečenie pekár pekáreň pec pečivo pečený pečienka zapekaný pekáč pekárka zapiecť opekať opekačka prepečený pečeň opiecť
krájať nakrájať krajec pokrájať odkrojiť krojiť rozkrojiť vykrojiť rozkrájať
kraj krajina krajný okraj krajan krajčír pokraj krajský krajinný vnútrozemie krajnosť okrajový krajíček krajanka pokrajina krajinka
zem zemský územie pozemok podzemie prízemie zemepis uzemniť vnútrozemie zemina zemiak podzemný pozemný zemetrasenie zemeguľa uzemnenie prízemný pozemský územný zemepisný tuzemský vnútrozemský
zemiak zemiakový zemiačik
cudzí cudzinec cudzina cudzinka cudzojazyčný cudzinecký scudziť odcudziť
slovensko slovák slovenka slovenský slovensky slovenčina poslovenčiť slovakista slovenskosť československo
česko čech češka český česky čeština československo československý čechy
nemecko nemec nemka nemecký nemecky nemčina
rusko rus ruska ruský rusky ruština
poľsko poliak poľka poľský poľsky poľština
maďarsko maďar maďarka maďarský maďarsky maďarčina
rakúsko rakúšan rakúšanka rakúsky
anglicko angličan angličanka anglický anglicky angličtina
francúzsko francúz francúzka francúzsky francúzština
taliansko talian talianka taliansky taliančina
španielsko španiel španielka španielsky španielčina
ukrajina ukrajinec ukrajinka ukrajinský ukrajinčina ukrajinsky
európa európan európsky európanka
amerika američan američanka americký
bratislava bratislavský bratislavčan bratislavčanka
košice košický košičan košičanka
tatry tatranský podtatranský tatranec
slovo slovník slovný slovíčko sloveso predslov príslovie prídavný príslovka doslova doslovný slovosled oslovenie osloviť doslov oslovovať slovníček
meno menovať pomenovať menoviteľ menný podstatný menovite pomenovanie vymenovať menovka menoslov menovaný premenovať bezmenný
volať zavolať vyvolať privolať volanie povolať povolanie odvolať zvolať dovolať vyvolávať prevolať
voľba voliť zvoliť volič voľný voľno dovoliť dovolenka povoliť vôľa ľubovoľný svojvoľný volebný voľnosť dovolenkár povolenie uvoľniť uvoľnený povolený dovolené nedovolený voľne zvolený zvolenský vyvoliť dovolenkovať voľby ľubovôľa uvoľnenie nevôľa samovoľne
smiať smiech smiešny zasmiať usmievať úsmev usmiať vysmievať výsmech smiešne usmievavý usmiaty rozosmiať vysmiať posmech posmievať smievať
plakať plač zaplakať rozplakať vyplakať plačlivý uplakaný oplakávať poplakať
radosť rád radostný radovať radostne radšej rada
tešiť potešiť potešenie útecha utešiť utešovať potecha natešený tešenie potešujúci
smutný smútok smutne smútiť zosmutnieť smútočný zármutok zarmútiť
šťastie šťastný šťastne nešťastie nešťastný šťastlivec prešťastný našťastie nešťastne nešťastník nanešťastie
hnev hnevať nahnevaný nahnevať rozhnevať hnevlivý hnevanie pohnevať hnevník
báť bojazlivý bojazeň obávať obava bojko neobávaný obávaný
strach strašný strašiť strašidlo strašne vystrašiť strašidelný strašiak vystrašený postrašiť nastrašiť prestrašený hrôzostrašný odstrašiť ustráchaný zastrašiť
prekvapiť prekvapenie prekvapený prekvapujúci prekvapivý prekvapene prekvapivo prekvapovať
čudovať čudný čudák začudovaný čudo čudne začudovať čudáctvo
div divný diviť divoký podivný divák divadlo divadelný obdivovať obdiv podiv divoch divočina údiv zdivočený udivený divne divadielko obdivovateľ obdivuhodný údivný diváčka divizňa
pomoc pomôcť pomáhať pomocník pomôcka pomocný svojpomoc bezmocný dopomôcť pomocníčka nápomocný vypomôcť napomáhať bezmocnosť
môcť moc mocný možný možno možnosť nemožný zmocniť premôcť umožniť mocnosť splnomocniť nemožnosť všemocný veľmoc možne splnomocnenie premáhať umožňovať pomoc pomôcť bezmocný nemoc
chyba chybiť chybný pochybiť pochybnosť pochybovať chýbať chybne nepochybne pochybný bezchybný chybička pochybenie nepochybný
správny správne správa správca nesprávny spravovať správnosť nesprávne upraviť úprava príprava pripraviť opraviť oprava pripravený pripravovať opravovať opravár naprávať napraviť náprava opravný oprávniť oprávnenie spraviť úpravca opravovňa neoprávnený pripravenosť oprávnený
pravý právo pravda pravdivý právnik pravidlo pravidelný pravdepodobný právny spravodlivý spravodlivosť pravopis pravdepodobne pravidelne práve právnička doprava vpravo napravo pravica nepravda nepravidelný nespravodlivý opravdivý spravodlivo ospravedlniť ospravedlnenie pravouhlý pravítko nepravdepodobný nespravodlivosť pravdovravný bezprávie pravdepodobnosť
dopraviť doprava dopravný preprava prepraviť prepravovať výprava dopravca odprava vypraviť prepravca výpravca dopravovať
stáť postaviť státie postoj stánok zostať zostávať stály stanica prestať prestávka zastaviť zastávka stav stavať stavba stojan stanovište vstať vstávať predstaviť predstavenie predstava výstava vystaviť ustáť obstáť dostať dostávať stále neustále stavebný stavenisko stavbár stavebnica prístav prístavok nadstavba povstanie povstať obstarať pozostalý pristáť pristátie prestavba prestavať rozostaviť zostaviť zostava zastavenie predstavivosť predstavovať zastavovať vystavovať zostávajúci zostatok sústava sústavný neustály stavebníctvo stavbárstvo postava ústav ústava dostavba ustavičný ustavične nestály
stanica staničný staničník
stôl stolík stolička stolový stolár stolovať stolovanie stolárstvo stolčok stolný
stavba stavať staviteľ postaviť stavebný stavebnica novostavba prestavba staviteľstvo
budova budovať vybudovať budovanie budovateľ budovateľský
sedieť sadnúť sedadlo sediaci posadiť sedačka posadnutý zasadnutie sedlo sídlo sídlisko sídliť usadiť usadlosť presadnúť prísediaci zasadať zasadačka posedieť zosadnúť sedenie vysedávať nasadnúť presadiť prísada
ležať ľahnúť ležadlo ležiaci ležanie poležať ložisko políhať ležatý priľahlý uložiť líhať záležať záležitosť preležať príležitosť príležitostný
položiť založiť vložiť uložiť odložiť priložiť preložiť poloha zloženie zložiť zložitý vložka príloha skladať rozložiť náložka doložiť predložiť podložka podložiť založenie zložka uloženie naložiť vyložiť výložka zložitosť položka ložisko záložka obloženy obložiť obložený predloženie predložka
príklad napríklad príkladný príkladne
pokladňa pokladnica pokladník pokladníčka poklad pokladnička
spať spánok zaspať vyspať spálňa spací ospalý spáč zaspatý nevyspatý prespať pospať vyspatý prespávať ospalosť spánkový nespavosť zaspávať uspať uspávanka uspávať
sen snívať snový zasnívaný prisniť snár vysnívaný bezsenný zasnívať
budiť zobudiť budík prebudiť vzbudiť prebúdzať zobúdzať pobudiť vzbura prebudenie vzbudzovať
vstať vstávať vstávanie povstanie povstalec povstať
obliecť oblečenie obliekať oblek preobliecť prezliecť vyzliecť vyzliekať prezliekať oblečený navliecť povlak obliekanie preobliekať obliečka vyzlečený vyobliekaný prezlečený obleček
šaty šatka šatník šatňa šatstvo ošatenie šatôčka
topánka topánky topánočka
košeľa košieľka
sukňa suknička
čiapka čiapočka
kabát kabátik
umyť umývať umývadlo umývanie umývačka poumývať myť mydlo mydliť umytý neumytý vymyť umyváreň namydliť
čistý čistiť vyčistiť čistota čistiareň čisto očistiť čistič čistenie nečistota znečistiť znečistenie čistotný čistička nečistý očistný vyčistený znečistený
špina špinavý zašpiniť špiniť špinavosť ušpiniť zašpinený
kľúč kľúčik kľúčový kľúčenka kľúčiar
zámok zámka zamknúť odomknúť zamykať zámočník zámocký zámoček odomykať zamknutý podzámčie uzamknúť odomknutý
dvere dvierka dverný predné dverník
okno okienko okenný okenica okenice
izba izbový izbička izbietka
stena stenový nástenka nástenný
strecha strešný prístrešok prístrešie striecha strieška
posteľ postieľka posteľný ustlať postlať podstielka
ulica uličný ulička pouličný
auto autíčko automobil autobus autoškola autobusový automobilový autoservis autopožičovňa automechanik
lietať letieť let lietadlo letisko letec letecký letenka letuška odlet prílet odletieť priletieť vyletieť výlet výletník preletieť prelet lietadielko letáčik leták vzlietnuť výletný odlietať prilietať letiskový letectvo zalietať letný
bežať behať beh bežec behanie pribehnúť vybehnúť bežný bežne dobehnúť ubehnúť zabehnúť bežky bežkár prebehnúť priebeh obeh bežkyňa odbehnúť príbeh priebežný priebežne rozbehnúť obežný
plávať plavec plaváreň plavky plávanie plavba preplávať plavčík plavkyňa zaplávať plaviť plavidlo doplávať odplávať vyplávať splaviť
loď lodný loďka lodenica lodivod loďstvo vzducholoď
stratiť strata stratený strácať
hodina hodinky hodiny hodinár hodinový polhodina štvrťhodina hodinka hodinárstvo polhodinový
minúta minútka minútový
rok ročný ročník výročie ročne novoročný polrok výročný storočie desaťročie každoročný celoročný tisícročie priestupný celoročne dvojročný polročný jednoročný minuloročný každoročne tohtoročný dlhoročný
mesiac mesačný mesiačik mesačne polmesiac mesačník
peniaz peniaze peňaženka peňažný peniažky peňažník
cena cenný ceniť oceniť cenník cenovka ocenenie bezcenný ocenený cenina
drahý draho drahší zdražieť drahota predražený zdražiť drahocenný drahokam zdraženie predrahý drahocennosť
lacný lacno lacnejší zlacnieť zlacniť zľava lacnosť
platiť zaplatiť plat platba poplatok výplata zaplatený predplatiť vyplatiť splatiť platný splátka vyplácať platiteľ doplatok platobný platnosť neplatný predplatné bezplatný bezplatne splácať odplata zaplatenie preplatiť doplatiť poplatník predplatiteľ
banka bankový bankovka bankár bankomat bankárka
počítať počítač počet spočítať vypočítať počítačový účet účtovník výpočet početný nespočetný odpočítať pripočítať napočítať výpočtový rozpočet prepočítať rozpočtový počítanie odpočet počty účtovať účtovníctvo účtenka účtovníčka vyúčtovanie vypočítavý
číslo číslica číselný číslovať číselník očíslovať číslovka
jeden jedna jednotka jednota jednoduchý jednoducho jediný jednotlivý jednotlivec zjednotiť jedinečný jedenásť jednosmerný zjednodušiť jednostranný ojedinelý jednotný jednorazový zjednotenie jedináčik jednoročný jednotlivo jednoduchosť zjednodušenie jedenásty
dva dvaja dvojica dvojča dvanásť dvadsať dvojitý zdvojiť dvojka dvojčatá dvojzmyselný dvojposteľový dvojizbový dvojnásobný dvadsiaty dvakrát dvanásty dvojník dvesto dvojjazyčný dvojbodka obidva
tri tretí tretina trojica trinásť tridsať trojuholník trojka trojnásobný tretiak trinásty tridsiaty trojizbový traja trikrát tristo trojčatá
štyri štvrtý štvrtok štvorec štrnásť štyridsať štvrť štvorka štvrťrok štvrtina štvorcový štvrťhodina štyristo štyrikrát štrnásty štyridsiaty štvornohý štvorica štvrťfinále štvrták
päť piaty piatok pätnásť päťdesiat pätina pätica päťka piatak pätnásty päťdesiaty päťsto päťkrát päťuholník
šesť šiesty šestnásť šesťdesiat šestina šestka šestnásty šesťdesiaty šesťsto
sedem siedmy sedemnásť sedemdesiat sedmina sedmička sedmokráska siedmak sedemdesiaty sedemsto sedemnásty
osem ôsmy osemnásť osemdesiat osmina osmička ôsmak osemdesiaty osemsto osemnásty
deväť deviaty devätnásť deväťdesiat deviatka deviatak deväťdesiaty deväťsto devätnásty
desať desiaty desiatka desatina desiata desiatovať desaťročie desatoro desiatnik desiatok
sto stovka storočie stotina storočný stý stonásobný stonožka storočnica
tisíc tisícka tisícina tisíci tisícročie
prvý prvok prvák prvenstvo najprv prvotný prvky prvotriedny prvýkrát prvoradý prvenec prváčka prvobytný
druhý druhotný druhák druhoradý druhýkrát
druh družstvo družný súdruh družina združenie druhový združiť družka družstevník združovať družica
polovica pol polovičný polnoc poludnie polrok polostrov polkruh polovične spolovice polčas polhodina rozpoliť pologuľa poloostrov polovičatý polosuchý
celý celok celkom celkový celodenný celkovo necelý celistvý celoročný celosvetový celoslovenský
všetok všetci všetko
plný naplniť splniť vyplniť plniť plnka doplniť úplný úplne náplň doplnok plnoletý plno výplň dopĺňať plnenie napĺňať neúplný plnohodnotný preplnený doplnkový neplnoletý splnenie vypĺňať doplnenie naplnený splniteľný nesplniteľný
prázdny prázdno vyprázdniť prázdniny prázdninový prázdnota prázdninovať vyprázdnený
ďakovať poďakovať vďaka vďačný ďakujem poďakovanie vďačnosť nevďačný vďačiť vďačne nevďak ďakovný
vítať privítať uvítať vitaj uvítanie privítanie uvítací vitajte uvítanka
čakať počkať čakanie čakáreň očakávať dočkať očakávanie nečakaný nečakane vyčkať prečkať neočakávaný čakateľ vyčkávať neočakávane očakávaný
poslať posielať posol zaslať poslanec vyslať vysielať vysielanie odoslať odosielateľ zásielka vysielač poslankyňa posolstvo veľvyslanec veľvyslanectvo zasielať preposlať odosielať odoslaný rozposlať
pošta poštár poštový poštárka poštovné
začať začiatok začínať začiatočník začiatočný začatie začínajúci začiatočníčka
koniec končiť skončiť konečný konečne dokončiť ukončiť zakončiť nekonečný konečná nakoniec ukončenie dokonalý koncový koncovka nekonečno dokončenie zakončenie ukončený skoncovať skončený
ukázať ukazovať ukážka preukaz dokázať dôkaz dokazovať ukazovák ukazovateľ zákazník zakázať zákaz odkaz odkázať zakázaný rozkaz rozkázať príkaz prikázať preukázať poukaz poukázať zákazka rozkazovací rozkazovať prikazovať zákazníčka zakazovať poukazovať preukázateľný prikázanie
zmeniť zmena meniť premena výmena vymeniť menlivý premeniť zmenáreň meniaci vymieňať zmenený nezmenený premenlivý premenný zameniť zámena obmeniť nemenný premieňať
zamestnať zamestnanie zamestnanec zamestnankyňa zamestnaný zamestnávateľ nezamestnaný nezamestnanosť zamestnanosť
rozhodnúť rozhodnutie rozhodne rozhodovať rozhodca rozhodný rozhodujúci rozhodovanie nerozhodný nerozhodne nerozhodnosť
hodiť hádzať prehodiť odhodiť zahodiť vyhodiť náhoda náhodný vhodný výhoda výhodný vyhadzovať vhod nevhodný nevýhoda náhodou pohodlie pohodlný dohoda dohodnúť nehoda pohoda hádzaná nevýhodný pohodlne nepohodlný zahadzovať vhodne dohodnutý vyhadzovač náhodne pohodový nehodový rozhodiť
hodný hodnota hodnotiť hodnotenie hodnotný hodnosť ohodnotiť bezhodnotný zhodnotiť hodnotiaci vyhodnotiť dôveryhodný obdivuhodný vyhodnotenie znehodnotiť plnohodnotný
veriť viera uveriť veriaci dôvera dôverovať verný vernosť dôverný overiť neverný nevera neveriaci dôveryhodný overovať nedôvera overenie nedôverčivý neveriť neuveriteľný neuveriteľne zveriť dôverčivý povera poverčivý poveriť nedôverovať overený vierovyznanie dôverne
istý iste istota zaistiť uistiť poistenie poistiť poistka zistiť zisťovať neistý neistota poisťovňa isto uisťovať poistný zaistenie zistenie zaistený poistenec uistenie poistený
vážny vážne vážiť váha váhať odvaha odvážny rovnováha úvaha uvažovať závažný závažie zvážiť vážený prevažne neváhať uváženie rozvaha rozvážny odvážiť vážnosť odvážne nadváha uvážiť prevaha rovnovážny závažnosť vážka váhavý
tichý ticho stíchnuť utíšiť tichúčko tíšiť potichu stíšiť utíchnuť tichučký zatíšie tíško pritíchnuť
hlas hlasný hlasovať hlásiť súhlas súhlasiť hlasno hlasový hlásenie vyhlásiť vyhlásenie prihlásiť prihláška nesúhlas nesúhlasiť ohlásiť samohláska spoluhláska hlasovanie hlások prihlásenie hlásateľ prehlásiť odhlásiť rozhlas rozhlasový ohlas vyhlasovať ohlasovať súhlasný hlasitý hlasito prihlasovať nahlásiť nahlas ohlásenie hlasitosť zahlásiť neprihlásený
spievať spev spevák speváčka zaspievať pieseň pesnička spevník spevácky spievanie piesňový spevokol spevavý pospevovať prespievať pesničkár
hudba hudobný hudobník hudobníčka zhudobniť hudobnina hudobniny
tanec tancovať tanečník tanečnica tanečný zatancovať tancovačka vytancovať tancujúci
maľovať namaľovať maliar maľba maliarka maliarsky maľovaný vymaľovať omaľovánka maliarstvo maľovanie premaľovať vymaľovaný
kresliť nakresliť kresba kreslenie kreslený kresliar vykresliť kreslička prekresliť
farba farebný farbiť zafarbiť ofarbiť prefarbiť farbička farebne farbivo pestrofarebný dvojfarebný jednofarebný bezfarebný farbenie farbiarstvo farebnosť
biely bieliť bielizeň bielok belasý bieloba vybieliť vybielený bielovlasý zbelieť
čierny čerň černieť čiernobiely čierňava očierniť sčernieť čiernovlasý černoch černica
červený červenať začervenať červeň načerveno červenanie červenkastý červenka
modrý modrina modrooký modrastý namodro svetlomodrý tmavomodrý
zelený zeleň zelenina zelenať zelenkavý zeleninový zelenomodrý ozelenenie nazeleno zeleninárstvo
žltý žltačka žltnúť zožltnúť žltkastý nažlto
ovocie ovocný ovocinár plodovocie
jablko jabloň jablkový jabĺčko jablčný
hruška hruškový
hlad hladný hladovať hladomor vyhladnúť hladovka vyhladovaný hladoš
smäd smädný vysmädnúť
chuť chutný chutiť ochutnať ochutnávať chuťový pochutiť nechutný ochutnávka chutne ochutnávanie vychutnať nechuť pochutnať vychutnávať príchuť
voňať vôňa voňavý voňavka zavoňať ovoňať voňavkáreň privoňať
sviatok sviatočný svätý sviatosť svätiť posvätný svätec svätyňa svätožiara vysvätiť svätica
vianoce vianočný povianočný predvianočný
darovať dar darček dárca darovací obdarovať darcovstvo obdarovaný darovanie darkyňa darčekový
hosť hostiteľ hostina hostiť hostinec pohostiť hosťovský pohostinný pohostinnosť hosťovať pohostenie hosteska hostiteľka hostinský
návšteva navštíviť návštevník navštevovať návštevníčka návštevnosť navštívenie
stretnúť stretnutie stretávať stretávka stret
skúsiť skúška skúšať skúsenosť skúsený skúšobný vyskúšať pokus pokúsiť neskúsený skúšobňa pokúšať pokusný odskúšať skúšajúci vyskúšaný preskúšať
snaha snažiť snaživý posnažiť snaživosť vynasnažiť
problém problémový problematický problematika
riešiť vyriešiť riešenie riešiteľ nevyriešený doriešiť vyriešený riešiteľný neriešiteľný
kontrola kontrolovať skontrolovať kontrolór kontrolný kontrolovanie nekontrolovaný kontrolórka nekontrolovateľný
poriadok usporiadať poriadny neporiadok usporiadateľ usporiadanie neporiadny poriadne poriadkový rad radiť zaradiť poradie zoradiť zariadiť zariadenie nariadenie radový nariadiť riadok zariadený riadny riadne mimoriadny mimoriadne nezaradený usporiadaný nezariadený zriadiť zariaďovať poriadkumilovný
rada poradiť radca porada poradca radnica poradenstvo radkyňa poradkyňa zrada zradiť zradca neporadiť bezradný bezradne
upratovať upratať upratovačka upratovanie poupratovať upratovací uprataný
kričať krik vykríknuť zakričať skríknuť výkrik výkričník kriklavý kričanie pokrik krikľúň vykrikovať okríknuť prekričať pokrikovať
kresťan kresťanský kresťanstvo kresťanka krst krstiť krstný pokrstiť krstiny
kostol kostolný kostolík kostolník
boh bohatý boží bohatstvo bohato bohyňa bohužiaľ božský zbohatnúť boháč bezbožný božstvo obohatiť pobožný bohoslužba náboženstvo náboženský bohatier obohacovať pobožnosť zbožňovať
chudobný chudoba chudobinec schudobnieť chudák chudobne chúďa chudera
chudý schudnúť chudosť chudnúť chudnutie vychudnutý chudučký
krásny krása krásne kráska prekrásny okrasný skrášliť krasokorčuľovanie okrasa prekrásne krasokorčuliar skrášľovať krásavec najkrajší krajší krásavica
pekný pekne peknota
škaredý škaredo škaredosť zoškliviť
múdry múdrosť múdro zmúdrieť premúdrelý múdrieť múdrejší
hlúpy hlúposť hlupák hlúpo zhlúpnuť hlúpučký hlupaňa prihlúply
ostrý ostriť naostriť ostrie zaostriť ostro ostrosť zaostrený naostrený zostriť
mäkký mäkkosť zmäknúť mäkčeň mäkko zmäkčiť mäkkýš obmäkčiť mäkčiť
tvrdý tvrdosť tvrdnúť tvrdiť stvrdnúť tvrdo potvrdiť potvrdenie tvrdenie tvrdohlavý zatvrdnutý tvrdiaci utvrdiť potvrdzovať zatvrdiť natvrdo tvrdohlavosť
suchý sucho sušiť vysušiť sušička suchár usušiť sušený súš vyschnúť osušiť sušienka uschnúť schnúť osuška preschnúť suchota suchozemský sušiareň vysušený presušiť
mokrý mokro namočiť močiť zmoknúť močiar zmočiť premoknúť premočiť moč omočiť zmoknutý mokrina premočený máčať namáčať premoknutý
oheň ohník ohnivý ohnisko ohňostroj ohniváč
páliť zapáliť spáliť opáliť zápalka zapaľovač palivo popáliť opálený opaľovať zápal vypáliť popálenina opaľovací podpáliť podpaľač popol spálený prepáliť zapaľovať spaľovať spálenina popálený opaľovanie zápalový pálivý
dym dymiť údený zadymiť dymový zadymený dymovnica
fajčiť fajčiar fajka fajčenie nefajčiar zafajčiť nefajčiť fajčiarka fajčiarsky
lámať zlomiť zlomenina zlom zlomený polámať vylomiť odlomiť zlomok lom prelomiť hlavolam nezlomný ulomiť prelom rozlámať prielom úlomok lámavý
rozbiť biť zabiť boj bojovať bojovník bitka pobiť nabiť nabíjačka nabíjať zbiť rozbitý vybiť vybitý bojový výboj odbiť bojovný vybojovať prebiť rozbíjať zabíjať pribiť zabijak bojovníčka pobíjať súboj bojisko bojovnosť dobíjať vybíjať nabitý pribíjať
vojna vojak vojenský vojsko predvojnový povojnový vojačka vojvoda vojnový vojačik
mier mierový zmierniť zmieriť mierumilovný zmier mierny mierne nezmieriteľný zmierenie zmierovací zmiernenie
smrť mŕtvy smrteľný umrieť mŕtvola zomrieť úmrtie nesmrteľný usmrtiť smrteľne úmrtnosť zomierať umierať smrtka nesmrteľnosť mŕtvica smrtiaci umŕtviť
rásť vyrásť rast rastlina prerásť dorásť rastlinný narásť výrastok porast rastúci prírastok rastlinka vzrast odrásť zarásť rastlinstvo vzrásť podrásť
sadiť sad zasadiť sadenica výsadba posadiť presadiť sadzba sadenie vysadiť sadbový
pole poľný poľnohospodár poľnohospodárstvo poľovník poľovačka políčko poľnohospodársky poľovať poľovníctvo
loviť uloviť lov lovec úlovok lovecký vyloviť lovkyňa uloviteľný
chytiť chytať zachytiť uchytiť pochytiť chyták úchyt vychytať odchyt odchytiť záchyt zachytávať úchytka prichytiť vychytaný
ťahať vytiahnuť zatiahnuť výťah potiahnuť ťah vzťah stiahnuť roztiahnuť rozťahovať príťažlivý sťahovať presťahovať odtiahnuť pritiahnuť sťahovák obťah natiahnuť preťahovať pretiahnuť prisťahovalec sťahovanie nasťahovať príťažlivosť odsťahovať ťahanie vyťahovať vzťahovať poťah zaťahovať zatiahnutý ťahač prisťahovať odťahovať vťahovať podťah
tlačiť tlak tlačidlo tlačiareň stlačiť tlač potlačiť vytlačiť tlačenica natlačiť odtlačiť vtlačiť nátlak tlačiar odtlačok tlačivo tlačený stláčať zatlačiť pretlačiť tlakový nadtlak pritlačiť tlačový vytláčať roztlačiť potlačený
držať udržať dodržať zadržať držiak držanie výdrž vydržať podržať udržiavať údržba dodržiavať obdržať zdržať zdržanlivý údržbár zadržaný pridržať pridržiavať zdržiavať dodržanie predržať neudržateľný zadržiavať
skákať skočiť skok preskočiť vyskočiť skokan skákanie doskočiť poskakovať naskočiť odskočiť skočný zoskočiť výskok skokanský zoskok poskočiť podskočiť vyskakovať skokom priskočiť náskok
padnúť padať spadnúť pád padák západ prípad dopadnúť vypadnúť nápad napadnúť odpad prepadnúť odpadnúť odpadky zapadnúť výpadok nápadný nápaditý prepad prípadný prípadne popadať vypadávať napadať západný odpadkový dopad nenápadný úpadok rozpadnúť rozpad padajúci upadnúť vpád pripadať vypadať prepadnutý nenápadne odpadový dopadať spád nápadne nápadník prepadák
západ západný juhozápad severozápad západniar
sever severný severovýchod severozápad severan severák severský
juh južný juhovýchod juhozápad južan juhoslovan
lezť vliezť vyliezť horolezec zliezť preliezť podliezť preliezka liezť horolezectvo lezecký rozliezť lezenie preliezačka
kruh kružnica krúžok okruh kruhový krúžiť okružný polkruh okrúhly zakrúžkovať krúženie sústredný kružidlo okruhliak zaokrúhliť zakrúžiť
točiť otočiť zatočiť točitý otáčať stočiť pretočiť natočiť otočka zatáčka odtočiť otočený roztočiť pootočiť kolotoč útočiť útok útočník zaútočiť otáčka vytočiť pootáčať útočný natáčať otočný zatáčať útočisko
vrátiť vrátený návrat vracať navrátiť návratnosť vrátenie zvrátiť nenávratný zvrátiteľný nenávratne odvrátiť nezvratný prevrátiť obrátiť prevrat obrat obracať zvrat prevrátený obratný odvrátený odvracať obrátený
vrátnik vráta vrátnica vrátnička
brána brániť obrana obranca zábrana ubrániť obranný zabrániť obrániť bránička obrancovia nebrániť bránka brankár obránca
chrániť ochrana ochranný ochranca ochrániť zachrániť záchrana záchranár chránený nechránený záchranka záchranný záchranca zachraňovať chránič chránenec záchranárka ochranár zachránený ochrankár ochranka ochraňovať
bezpečný bezpečnosť bezpečne bezpečnostný zabezpečiť nebezpečný nebezpečenstvo bezpečie nebezpečne zabezpečenie zabezpečovať zabezpečený ubezpečiť bezpečak
tajný tajomstvo tajomný tajiť utajiť zatajiť tajne utajený tajnosť tajomník tajomníčka tajnička zatajovať utajenie
skryť skrýša ukryť úkryt skrývať skrytý ukrývať skrývačka ukrytý skryte
kryť pokryť prikryť odkryť krytý zakryť prikrývka kryt pokrývka krytie zakrývať pokrytec príkrov odkrývať pokrývať pokrývač nekrytý pokrytie pokrytectvo zakrytý
objaviť objav objavovať objaviteľ objavný javiť jav prejav prejaviť zjav zjaviť javisko výjav prejavovať zjavný zjavenie zjavne vyjaviť objavený neobjavený javiskový objavenie
vynájsť vynález vynálezca vynaliezavý vynaliezavosť vynálezkyňa
dýchať dych dýchanie vydýchnuť nádych oddych oddychovať oddýchnuť nadýchnuť vzduch vzdych vzdychať výdych vzdychnúť dýchací nadychovať oddychový povzdych povzdychnúť zadychčaný dýchavičný vydychovať
vzduch vzdušný vzduchový vzduchotechnika vzduchoprázdno ovzdušie vzducholoď
duch duša duchovný duševný dušička bezduchý jednoduchý dušičky duchaplný veľkodušný dušovať duchovenstvo malodušný nadšený nadchnúť nadšenie dušou nadšene nadšenec
dvor dvorček dvorný dvorec dvorana predvorie nádvorie zdvorilý zdvorilosť zdvorilo nezdvorilý dvoriť dvorník
okolo okolie okolitý okolnosť okolnosti kolo koleso kolesový kolobežka kolotoč kolečko kolovrat koliesko kolobeh kolovať okoloidúci kolesár
bicykel bicyklovať bicyklista cyklista cyklistka cyklistický bicyklový
vláda vládnuť vládca vládny ovládať zvládnuť vladár ovládanie zvládať ovládač ovládnuť nadvláda ovládateľný nezvládnuť samovláda vladyka
kráľ kráľovná kráľovský kráľovstvo kraľovať korunovaný kráľovič kráľovnička
pán pani panovník panstvo panovať panenka panna pánsky paňa panovanie opanovať opanovaný panský
štát štátny štátnik vnútroštátny štátnosť zoštátniť
politika politik politický politička politicky
polícia policajt policajný policajtka
súd súdiť sudca sudkyňa súdny odsúdiť rozsudok odsúdený osud osudný predsudok posúdiť úsudok odsudzovať posudok osudový posudzovať posúdenie súdenie presudzovať
vina vinný vinník viniť obviniť nevinný obvinenie obvinený nevina previnenie previniť obviňovať previnilec previnilý
víno vínny vinič vinohrad vináreň vinár vinica vinohradník vinárstvo vínko
pivo pivný pivovar pivnica pivár pivko
cukor cukrík cukráreň cukrovinka cukrár cukornatý ocukriť cukrovka cukrový cukrovar cukornička cukríček cukrárka
šport športovec športový športovať športovkyňa športovisko športovo zašportovať
futbal futbalista futbalový futbalistka
lopta loptička loptový loptovačka
lyža lyže lyžovať lyžiar lyžovačka lyžiarsky lyžovanie lyžiarka zalyžovať vodnolyžiar
korčuľa korčule korčuľovať korčuliar korčuľovanie korčuliarka korčuliarsky zakorčuľovať
zvyk zvyknúť zvyčajne obvyklý návyk zvykať zvyčajný obyčaj odvyknúť privyknúť obyčajný obyčajne neobyčajný nezvyčajný zlozvyk neobvyklý zvyknutý zvyklosť neobyčajne obvykle
podobný podoba podobať pravdepodobný podobne podobnosť pripodobniť napodobniť napodobňovať napodobenina podobizeň nepodobný
rovný rovnaký rovno rovina rovnať vyrovnať porovnať porovnanie rovnosť rovnako nerovný zrovnať rovnica rovnováha rovnobežný urovnať porovnávať zarovnať rovnoprávny vyrovnaný nerovnosť rovnošata rovník neporovnateľný rovnomerný rovnocenný rovnakosť zrovnávať vyrovnanie rovnobežka
rozdiel rozdielny rozdeliť deliť diel oddeliť delenie oddelenie podiel rozdeľovať podeliť predel oddelený rozdelenie prideliť oddiel nedeliteľný údel udeliť delený zdieľať pododdiel dielec rozdielne nerozdelený predeliť dielčí deliteľ oddeľovať vydeliť
zdieľať zdieľanie zdieľaný
strana stránka stranícky stránkový dvojstranný protistrana jednostranný stranou odstrániť všestranný stranný stránkovať straník nestranný odstránenie odstraňovať
ďaleko ďaleký vzdialený vzdialenosť ďalekohľad diaľka diaľnica ďalší ďalej diaľkový vzdialiť opodiaľ naďalej diaľničný oddialiť vzďaľovať neďaleko neďaleký
blízky blízko blízkosť priblížiť približne najbližší bližší približný približovať zblížiť bližšie nablízku priblíženie zbližovať krátkozraký neblízky
predný predok dopredu vpredu popredie vpred predtým popredný napredovať predovšetkým predkovia
zadný dozadu vzadu pozadie zadok zozadu odzadu
vnútri vnútro vnútorný dovnútra zvnútra vnútorne vnútornosti zvnútorniť
vonku von vonkajší zvonka vonkajšok navonok zvonku
dolný dolu dole nadol dolina údolie dolník zdola podol dolniak
vek vekový odveký stredovek novovek pravek stredoveký vekovitý starovek pravekný staroveký veky
stred stredný stredisko stredoveký streda prostredný uprostred prostredie sústrediť stredoškolák prostriedok stredovek sústredenie sprostredkovať sprostredkovateľ sústredený výstredný stredobod prostredníctvom stredoškolský prostredník stredoeurópsky stredomorský
zvon zvonček zvoniť zazvoniť zvonica zvonenie zvonkohra zvonár zvonivý vyzváňať prezvoniť
telefón telefonovať telefónny zatelefonovať telefonický telefonovanie telefonicky telefonát telefonista
tykať vykať potykať tykanie vykanie
trh trhovisko trhový trhovník tržnica tržba
trhať roztrhnúť odtrhnúť trhlina vytrhnúť trhnúť pretrhnúť útržok natrhnúť strhnúť roztrhaný trhavý natrhať potrhať utrhnúť vytrhávať potrhaný strhávať
kúsok kus kúsoček
hrýzť uhryznúť hryzúť odhryznúť pohrýzť zahryznúť uhryznutie
obuť obuv obuvník obuvníctvo obúvať vyzuť obutý prezuť prezuvky vyzuvať
oddychovať oddych oddýchnuť oddýchnutý
odpočinok odpočívať odpočinúť odpočinkový odpočívadlo odpočinutý spočinúť
unaviť únava unavený unavovať únavný neúnavný neunavený
lenivý lenivosť leniť lenivec leňošiť lenivo leňoch leňošenie lenivieť
usilovný usilovne usilovnosť
ponáhľať náhly náhle náhlivý náhliť náhlivo unáhlený náhlenie ponáhľanie
meškať zmeškať omeškanie meškanie omeškaný zameškať premeškať zmeškaný omeškať
neskorý neskoro neskôr neskorší oneskoriť oneskorený oneskorenie
skorý skoro skôr skorší
často častý častejšie častokrát
zriedka zriedkavý riedky zriediť zriedkavo riediť rozriediť riedidlo
obed obedovať naobedovať predobedom poobede obedný obednajší predobedie poobedie
potrebovať potreba potrebný potreby nepotrebný spotreba spotrebič spotrebiteľ spotrebovať spotrebiteľský nepotrebovať upotrebiť spotrebný
musieť nemusieť musiaci
fungovať fungovanie funkcia funkčný fungujúci nefunkčný funkčnosť funkcionár nefungovať
otázka otáznik otázny
rozprávka rozprávať rozprávač rozprávkový porozprávať vyrozprávať rozprávkár rozprávanie prerozprávať rozprávkovo
príbeh príbehový
trápiť trápenie potrápiť trápny utrápený strápniť strápnenie natrápiť
natierať natrieť náter nátierka trieť utrieť utierka utierať uterák vytrieť potrieť pretrieť roztierať zotrieť treniť trenie
sfúknuť fúkať vyfúknuť zafúkať fúknuť nafúkať nafúknuť nafúkaný nafukovací nafukovačka fúkanie odfúknuť rozfúkať fukár
sviečka svieca svietnik sviečkový
šokovať šokovaný šok šokujúci
spokojný spokojnosť pokoj pokojný uspokojiť nespokojný pokojne spokojne nepokoj nepokojný upokojiť uspokojenie upokojovať nespokojnosť upokojenie spokojnejší upokojený uspokojivý znepokojiť znepokojený neuspokojivý
nahý nahota obnažiť
pohotovosť pohotový pohotovo pohotovostný
hotový hotovosť dohotoviť zhotoviť hotovo zhotoviteľ hotovostný zhotovenie nedohotovený
ozajstný naozaj naozajstný ozaj
kamenný kameň kamienok kamenistý kameňolom skamenieť kameninový kamenár kamenárstvo skamenelina drahokam
strmý strmina strmo
železo železný železnica železničný železničiar železiarstvo
zlato zlatý zlatník zlatníctvo pozlatiť zlatko pozlátený zlatokop zlatistý pozlátka
striebro strieborný striebristý postriebriť
papier papierový papiernictvo papierik papiereň
sklo sklenený sklár skleník sklený zaskliť sklárstvo sklíčko sklárňa
drevo drevený drevorubač drevina drevár dreviny drevko drevársky
nôž nožnice nožík nožiar nožíček
lyžica lyžička lyžičkový
hrniec hrnček hrnčiar hrnčiarstvo
tanier tanierik
pohár pohárik pohárový
fľaša fľaštička fľašový fľaškový
kráčať krok pokračovať pokračovanie prekročiť kráčanie vykročiť krôčik pokrok prikročiť zakročiť prekračovať pokrokový vykračovať odkráčať zákrok prikráčať
hýbať pohyb pohybovať hnúť pohnúť pohyblivý hybný ohýbať ohnúť nehybný ohyb hnutie zohnúť rozhýbať pohybový nehnuteľnosť ohybný pohnutý pohnútka nehybne zohýbať zahnúť hybnosť zahýbať hýbanie
klamať klamstvo klamár oklamať sklamať sklamanie klamlivý sklamaný klam klamárka klamný zaklamať
hanbiť hanba hanblivý zahanbiť zahanbený hanebný hanblivo hanbenie zahanbujúci
hrdý hrdosť hrdo hrdina hrdinka hrdinský hrdinstvo hrdinsky
odmena odmeniť odmeňovať
trest potrestať trestať trestný trestanec trestnica netrestaný potrestaný potrestanie
súťaž súťažiť súťažiaci súťažný zasúťažiť
víťaz víťaziť zvíťaziť víťazstvo víťazný víťazka víťazoslávny
tréning trénovať tréner trénerka tréningový natrénovať trénovaný
túžba túžiť vytúžený zatúžiť túžobný túžobne
nenávidieť nenávisť nenávistný nenávidený
zázrak zázračný zázračne
čaro čarovať čarodejník čarodejnica čarovný začarovať očariť čarodej očarujúci čary začarovaný odčarovať vyčarovať čarovne očarený
program programovať programátor programový naprogramovať programovanie programátorka
plán plánovať naplánovať plánovanie plánovaný plánovač neplánovaný plánik
organizovať organizácia organizátor zorganizovať organizačný organizovaný organizátorka
informácia informovať informačný informátor poinformovať informovaný informatika
fotka fotografia fotograf fotografovať fotoaparát fotiť odfotiť vyfotiť fotografka fotografický fotografovanie nafotiť
film filmový filmovať filmár sfilmovať filmovanie
register registrovať registrácia zaregistrovať registračný registrovaný neregistrovaný
história historický historik historička historicky
kultúra kultúrny kultúrne nekultúrny
turista turistika turistický turizmus turistka
klásť základ základný základňa zakladať zakladateľ sklad skladník skladovať skladať skladba skladateľ skladačka náklad nákladný nakladať preklad prekladať prekladateľ prekladateľka poklad pokladňa pokladnica pokladník pokladníčka vklad vkladať ukladať odkladať predpoklad predpokladať výklad vykladať obklad príklad napríklad doklad podklad
trpieť utrpenie trpezlivý trpezlivosť trpiaci netrpezlivý utrpieť trpezlivo pretrpieť netrpezlivo vytrpieť netrpezlivosť trpiteľ
žĺtok žltý
babka babička
syr syrový syrček
chvíľa chvíľka chvíľku chvíľkový
sobota sobotný
tradičný tradícia tradične
`;
window.LANGS.sk.lemmas = `
byť: som je sme ste sú bol bola bolo boli budem budeš bude budeme budete budú
ja: mňa ma mne mi mnou
ty: teba ťa tebe ti tebou
on: jeho ho jemu mu ním neho nemu ňom
ona: ju ňu jej ňou nej
my: nás nám nami
vy: vás vám vami
oni: ich im nimi nich ním
mať: mám máš má máme máte majú mal mala mali
ísť: idem ideš ide ideme idete idú šiel išiel išla išli išlo poď
chcieť: chcem chceš chce chceme chcete chcú chcel chcela chceli
môcť: môžem môžeš môže môžeme môžete môžu mohol mohla
ľudia: ľudí ľuďom ľuďmi
mesto: meste mestom mestá
deň: dňa dni dní dňom
`;
