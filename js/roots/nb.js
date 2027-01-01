// LT Quest — word families of the course «nb» (js/family.js). The rules of the file: js/roots/lt.js. Compounds stand with each of their parts. Part of the compound links: Norsk ordbank (Språkbanken, CC BY).
window.LANGS.nb.famRules = {base: /^(ha|få|måtte|skulle|ville|kunne|du|jeg|bli|seg)$/, skip: /^(dyrt|dyrere|dyrest)$/, strip: s => s.replace(/^(en|ei|et|å)\s+/, "")};   // «en kaffe» → kaffe, «å ta» → ta; dyrt (dyr = expensive) is not dyr = animal
window.LANGS.nb.families = `
kaffe kaffekopp kaffetrakter kaffepause kaffebønne kaffebar iskaffe ettermiddagskaffe kirkekaffe morgenkaffe
te tekopp tepose tekanne tekjøkken
kopp kaffekopp tekopp koppene
komme ankomme ankomst velkommen velkomst bortkommen framkomst fremkomst kommende hjemkomst overkomme innkomst tilkomst etterkommer nykommer forekomme avkom oppkomst førstkommende imøtekommende
gå gang inngang utgang overgang nedgang oppgang gående avgang avgå foregå gangvei fotgjenger gågate tilgang undergang omgang omgås framgang fremgang adgang utgått gjennomgang gjennomgå gjenganger pågå gåtur turgåer
gjøre gjøremål gjerning ferdiggjøre avgjøre avgjørelse gjort rengjøre rengjøring utgjøre frigjøre godgjøre klargjøre latterliggjøre løsgjøre muliggjøre sannsynliggjøre ufarliggjøre umuliggjøre vanskeliggjøre
være vesen nærvær fravær tilværelse værende værelse nærværende fraværende overvære tilstedeværelse velvære
bo beboer bolig boligblokk nabo naboland beboelse bosted bopel nabolag bosatt bosette bebo boområde ubebodd nabohus bobil bosetning bosetting dødsbo
hus husly huse husstand rådhus sykehus husleie husdyr høyhus husarbeid drivhus rekkehus lekehus lagerhus husvert varehus husmor husholdning kjøpehus husvegg pakkhus nabohus fyrhus husnummer husnøkkel bedehus drømmehus feriehus gjestehus grisehus gudshus hundehus husbrann husbåt husfred huskatt hustak kongehus parkeringshus posthus spøkelseshus steinhus trappehus trehus
hjem hjemme hjemland hjemmeside hjemby hjemlengsel hjemmelaget hjemmekontor hjemlig hjemløs hjemvei hjemmelekse barndomshjem hjemkomst sykehjem hjemsted hjemmebane gamlehjem hjembygd hjemreise hjemsende hjemsøke hvilehjem
rom soverom baderom klasserom romme rommelig verdensrom arbeidsrom venterom rommet mellomrom romferge romskip hotellrom grupperom gjesterom romvesen romkamerat romfart barnerom bakrom enerom jenterom lasterom lærerrom møterom omkledningsrom prøverom pusterom romjul romstasjon spillerom tidsrom tomrom undervisningsrom vaskerom våtrom
sove søvn soverom sovepose søvnig søvnløs sovn sovesal sovesofa forsove sovevogn sovende søvnløshet utsovet sovemiddel
bad bade baderom badekar badedrakt badstue badebukse badehåndkle badende badestrand badevann badeplass blodbad
kjøkken kjøkkenbord kjøkkenvask kjøkkenbenk kjøkkenvindu tekjøkken kjøkkenkniv gatekjøkken kjøkkendør kjøkkengulv kjøkkenhage
koke kokk kokebok kokeplate kokende kokekunst koking dampkoke
bok kokebok bokhandel bokhylle ordbok bokstav lærebok lommebok dagbok notatbok håndbok bokmål bokhandler sangbok bøker bokstavelig bildebok barnebok bokmerke bokskap tegnebok eventyrbok bankbok bokrygg bygdebok bønnebok historiebok hyttebok kartbok lesebok lovbok lydbok minnebok oppslagsbok skolebok ungdomsbok utklippsbok veibok
lese leser lesning lesesal lesebriller lesebok opplesning leselampe leselig lesestoff forelesning foreleser opplese forelese uleselig høytlesning
skrive skriver skrift beskrive beskrivelse skrivebord forskrift underskrift tidsskrift skriftlig avskrift innskrift oppskrift underskrive skrivemaskin foreskrive skriftspråk skriving utskrift overskrift håndskrift skrivefeil
bord skrivebord kjøkkenbord spisebord nattbord bordduk bordplate bordtennis bordben bordbønn arbeidsbord bordlampe frokostbord gulvbord hagebord julebord langbord matbord middagsbord sybord
stol lenestol rullestol gyngestol liggestol barnestol stolrygg heis talerstol armstol godstol hagestol kongestol kontorstol
seng sengetøy køyeseng sengetid sengekant dobbeltseng barneseng sengeteppe ekteseng himmelseng hotellseng sykeseng
spise spisebord spisestue spiselig spisesal oppspist spiseskje spiseplass spisevaner uspiselig spisested spisevogn
mat matbutikk matpakke matlaging middagsmat matrett matvare mate matlyst fastfood matboks sjømat barnemat matbord matkurv husmannsmat matfestival formiddagsmat hundemat hurtigmat julemat kattemat kveldsmat matforgiftning matglad matjord matlukt matpapir morgenmat skolemat
lage laget hjemmelaget lagre matlaging selvlaget lagspiller
lag lagspiller nabolag selskapslag landslag fotballag underlag lagleder laget lagkamerat bondelag bygdelag grunnlag guttelag jentelag vinnerlag
drikke drikkevann drikkevare drikk drikkende drikkepenger drukken alkoholdrikk drikkeglass oppdrikke
vann vannglass drikkevann vannfall vannkran vannmelon grunnvann ferskvann vanne vanndråpe vannkoker saltvann vannrett vannflaske vanntett regnvann vannkanne vannpytt vanning vannski springvann badevann elvevann fiskevann fjellvann isvann lavvann munnvann sjøvann tidevann undervannsbåt vanndamp vannhjul vannkraft vannledning vannrensing varmtvann
glass vannglass glassmester glasskår vinglass glassmaleri glassvindu forstørrelsesglass drikkeglass glassaktig brennglass eggeglass glassdør glasstak melkeglass speilglass
melk melkeglass melkekartong melke melkesjokolade melkevei kumelk lettmelk melketann tørrmelk
brød brødskive brødrister brødsmule brødkniv ristebrød brødboks brødbaking levebrød
ost brunost ostehøvel ostekake hvitost osteskive geitost ostekniv
kake sjokoladekake bløtkake pannekake kakestykke bursdagskake eplekake småkake kakefat ostekake kakeform pepperkake bryllupskake fiskekake julekake kjøttkake sandkake
eple eplekake eplejuice epletre eplehage eplesaft jordeple øyeeple
potet potetgull potetmos potetsalat potetåker settepotet
kjøtt kjøttkake kjøttdeig svinekjøtt kjøttsaus oksekjøtt kjøttpålegg kjøttmiddag fruktkjøtt reinkjøtt sauekjøtt tannkjøtt
fisk fisker fiske fiskestang fiskebåt fiskesuppe fiskekake fiskebolle tørrfisk fisketur fiskemarked fiskeri fiskekrok gullfisk fiskehandler fiskeutstyr fiskegarn torskefisk fiskevann fiskefangst fiskerestaurant fisketorg
laks røkelaks laksefilet lakseoppdrett laksefiske
egg eggehvite eggeplomme eggerøre påskeegg eggeglass eggeskall frokostegg speilegg
suppe fiskesuppe suppetallerken grønnsakssuppe suppeskje løksuppe søtsuppe
salt salte saltvann saltkar salting saltet usaltet
søt søtsaker søthet søte søtsuppe sursøt søtlig
sjokolade sjokoladekake melkesjokolade sjokoladeplate sjokoladesaus kokesjokolade sjokoladeis
is iskrem iskald isbjørn isbre isfjell isbit ishockey isete isflak iskaffe isvann istapp sjokoladeis islag ishav istid tørris
bjørn isbjørn bjørnebær bjørnunge bamsebjørn bjørnehi vaskebjørn
bær blåbær jordbær bringebær bærtur tyttebær multebær bærplukking bjørnebær solbær bærbusk
grønn grønnsak grønnsaker grønnfarge grønnsakssuppe grønnkål mørkegrønn lysegrønn grønnaktig rødgrønn
rød rødme rødvin rødhåret rødlig mørkerød rødspette rødgrønn knallrød rødhette rødkål blodrød ildrød lyserød
blå blåbær blåhval mørkeblå lyseblå blåne blåaktig blåskjell blåklokke himmelblå blåtone blåmerke blåøyd dypblå
hvit hvitvin hvitne eggehvite hvithet snøhvit hvitløk hvitost kritthvit gråhvit svarthvit
svart svartedauden svartne svarthvit svartbær svarttrost kullsvart
gul gulrot gulne gulaktig lysegul gulfarge
brun brunost brunsnegle brune mørkebrun solbrun lysebrun brunøyd
grå gråne grågås gråaktig gråhåret gråvær mørkegrå gråhvit gråstein
farge farget fargerik fargeblyant fargeløs hudfarge hårfarge fargestift fargeblind ensfarget fargelegge ansiktsfarge grønnfarge gulfarge høstfarge
lys lyse lysegrønn lyseblå nordlys sollys lyserød stearinlys dagslys lyspære belysning lysende lysning belyse trafikklys lysekrone lysestake opplysning opplyse frontlys lyshåret lysegul julelys lyskaster gatelys lysebrun lyskopi månelys søkelys utelys åpenlys
mørk mørke mørkeblå mørkerød mørkhåret mørkegrønn mørkebrun mørkne formørkelse bekmørk mørkredd mørklagt mørkhudet mørkegrå
sol solskinn sollys solfylt solnedgang soloppgang solbriller solkrem solbrent solstråle sole solbrun solsikke solsystem solenergi solrik solhatt soltørket solcelle solvarme kveldssol midnattssol morgensol solbær soleklar soltak vårsol
skinne solskinn skinnende måneskinn gjennomskinnelig togskinne
snø snøball snømann snøfall snøstorm snøfnugg snøskred snømåking snøhvit snøfonn snøvær snødekt snøplog snøfri snøskuffe snøteppe
regn regne regnbue regnjakke regnvær regnskog regnfull regndråpe regnskyll regnkåpe regnvann regntøy yrregn regntung regnbukse
vær værmelding regnvær uvær værforhold snøvær gråvær finvær værkart værstasjon oppholdsvær værhard godvær sommervær tåkevær værvarsel
vind vindu vindkast vindmølle vindstille vindjakke medvind motvind vindfull vindkraft vindstyrke vindretning nordavind vindtett vindusplass
vindu vindusplass vindusvisker butikkvindu vinduskarm vindusrute kjøkkenvindu vindusvask vinduspusser glassvindu takvindu
storm snøstorm stormfull storme stormvarsel sandstorm
sky skyet skyskraper skyfri skylag skyfritt skye tordensky skyhøy
himmel himmelsk himmelseng himmelrike himmelblå stjernehimmel himmelretning nattehimmel himmelfart
stjerne stjernehimmel filmstjerne stjernetegn stjerneklar stjerneskudd fotballstjerne sjøstjerne stjernebilde ledestjerne
måne måneskinn månelys fullmåne halvmåne måneferd månelandskap nymåne
måned månedlig månedskort månedsvis månedslønn månedsskifte månedsbillett
dag daglig middag dagbok hverdag bursdag dagslys dagtid ukedag søndag mandag dagens formiddag ettermiddag fødselsdag dagsavis helligdag hverdagslig dagpenger tirsdag onsdag torsdag fredag lørdag dagsreise nasjonaldag dagstur arbeidsdag morgendag dagmamma juledag fridag skoledag vinterdag sommerdag dagevis dagsorden dagdrøm dagdrømmer dagslang valgdag bryllupsdag dagdrømme farsdag feriedag festdag gammeldags grunnlovsdag hviledag høstdag kvinnedag merkedag minnedag morsdag navnedag påskedag riksdag torgdag vårdag årsdag
middag formiddag ettermiddag middagsbord middagstid middagsmat middagspause formiddagsmat kjøttmiddag ettermiddagskaffe festmiddag middagshvil
natt nattbord nattkjole midnatt nattog nattevakt nattlig nattbuss nattklubb overnatte overnatting nattsøvn nattehimmel godnatt midnattssol sommernatt nattergal bryllupsnatt natteliv nattero frostnatt nattlampe nattsyn
morgen morgenmat morgendag morgenkåpe morgentur morges morgenkaffe morgenfugl morgensol morgengry morgenavis lørdagsmorgen morgenbønn morgengave overmorgen
kveld kveldsmat kveldstur fredagskveld kveldssol kveldskurs kveldsvakt kveldstid lørdagskveld sommerkveld kveldsbønn vinterkveld
uke ukedag ukentlig ukeslutt ukeblad påskeuke ukelønn ukevis arbeidsuke
år årlig årstid årstall årgang århundre årsdag nyttår årsmøte halvår skoleår skuddår jubileumsår tiår årevis årsskifte barneår årelang nyttårsaften budsjettår fødselsår krigsår årtusen
tid tidlig tidspunkt samtid framtid fremtid fortid nåtid fritid årstid tidsskrift tidevann tidligere tidsfrist tide dagtid tidsklemme langtids høytid arbeidstid åpningstid sommertid samtidig midlertidig tidtaker ferietid deltid heltid istid tidsnok betids utid tidløs tidsrom tidsplan sengetid mellomtid ventetid middagstid tidsbruk levetid reisetid framtidig fremtidig besøkstid endetid etterkrigstid frokosttid fulltid førjulstid førkrigstid grotid halvtid hviletid kontortid krigstid kveldstid langtidsvarsel livstid lukketid prøvetid sendetid studietid taletid tidsalder togtid tørketid ungdomstid vintertid
time timeplan halvtime skoletime timelønn matematikktime legetime norsktime timevis kjøretime svømmetime tannlegetime
klokke klokkeslett vekkerklokke kirkeklokke klokkerem dørklokke klokketårn blåklokke klokkeslag ringeklokke stoppeklokke veggklokke øreklokke
vinter vinterferie vinterklær vinterlig vintertid vinterkåpe vinterdag vintersport vinterjakke vintersko vintersolverv vinterdekk vinterkveld senvinter vinterkulde
sommer sommerferie sommerlig sommerkjole sommertid midtsommer sommerdag sommerhytte sommerjobb sommernatt sommerfugl sommervær sensommer sommerkveld sommerskole høysommer sommerfest sommerklær
vår vårlig vårferie vårblomst vårrengjøring vårdag vårsol
høst høstferie høstlig høste innhøsting høstløv høsttur høstdag høstfarge senhøst
by hovedstad bydel storby hjemby bykjerne bygate småby bygd byliv byfolk byrom havneby bytur byvandring byråd bymur bykart bypark byplan byplanlegger byplanlegging landsby spøkelsesby stasjonsby
bygge bygning bygg byggeplass ombygging bygningsarbeider oppbygging nybygg bebygge byggverk byggmester gjenoppbygge oppbygd ombygge bebyggelse nybygger byggekloss boligbygging byggestein
land landsby landskap utland landbruk hjemland innland utlending landsdel naboland utenlandsk landlig fedreland utenlands fastland landskamp landslag innenlands landevei landing lande landgang verdensland landområde innenlandsk landsmann landmann landkart landemerke landstrøm drømmeland utlandet england eventyrland fødeland landesorg lavland russland sørlandet turistland tyskland vestlandet østlandet
norge norsk nordmann norskkurs norsklærer norgeskart norskhet norskamerikaner norsktime fornorske nord-norge norgeshistorie
nord nordlys nordisk nordpol nordlig nordover nordmann nordvest nordøst norden nordavind nordlending nordkapp nordsjø nordside nordfra nord-norge
sør sørlig sørover sørvest sørlandet sørøst sydpol sørlending sørpol sørfra sørside sør-amerika
øst østlig østover østlandet nordøst østkant sørøst østside østblokken østfra
vest vestlig vestover vestlandet nordvest sørvest vestkant vestkyst vestlending vestfra
sverige svensk svenske svenskegrense
danmark dansk danske danskebåt
tyskland tysk tysker tyskkurs tysklærer
england engelsk engelskmann engelsklærer engelskkurs engelskspråklig
frankrike fransk franskmann franskkurs
spania spansk spanjol spanier
italia italiensk italiener
russland russisk russer
japan japansk japaner
polen polsk polakk
litauen litauisk litauer
finland finsk
amerika amerikansk amerikaner nordamerika sør-amerika
europa europeisk europeer europamester
kina kinesisk kineser
verden verdenskrig verdensrom verdensmester verdensdel verdenskart verdensberømt drømmeverden verdenshav omverden dataverden dyreverden verdensfred verdenshistorie
språk fremmedspråk språkkurs språkskole morsmål språklig talespråk skriftspråk flerspråklig språklærer tospråklig andrespråk språkbruk engelskspråklig kroppsspråk ordspråk språkkunnskap tegnspråk
snakke snakkesalig snakk snakkes småsnakke utenomsnakk samsnakke
tale taler samtale avtale talespråk fortale betale omtale uttale tiltale talestol talerstol høyttaler festtale uttalelse telefonsamtale taletid talefeil minnetale takketale åpningstale
avtale avtalt legeavtale fredsavtale
betale betaling betalt innbetaling ubetalt betalingskort utbetaling tilbakebetale
si sies beskjed sagt motsi forutsi motsigelse
ord ordbok ordtak ordforråd fremmedord nøkkelord ordspill ordstilling slagord passord ordliste kryssord ordrett ordfører ordspråk ordløs banneord svarord æresord ordklasse lovord oppslagsord ordvalg spørreord tallord
ordne ordning orden uorden tilordne overordnet ordentlig uordentlig forordning rangordning dagsorden underordnet
spørre spørsmål spørrende spørreskjema forespørsel spørsmålstegn etterspørsel spørreundersøkelse forespørre spørreord
svare svar ansvar ansvarlig besvare besvarelse tilsvarende forsvar tilsvare uansvarlig svarord ansvarsfull ubesvart ansvarsløs
forsvare forsvar forsvarer forsvarlig selvforsvar uforsvarlig forsvarsadvokat forsvarsspiller
høre hørsel hørbar tilhøre tilhører tilhørighet høring uhørt høreapparat hørselshemmet overhøre gehør hørt tilhørende forhør lydhør forhøre hørespill
høyre høyresving høyrehendt høyreside høyrehånd
lytte lytter avlytte lytting lyttende
lyd lydløs lyde lydbok lydlig høylytt lydstyrke lydbølge lydopptak lyddemper musikklyd bakgrunnslyd lydhør ringelyd
se syn utsikt utseende innsikt sett synlig tilsyn overse usynlig ansikt innse oversikt oppsyn synspunkt seer hensyn forsyn synes innsyn utsyn gjensyn anseelse tilsynelatende forutse synsk uforutsett hensikt
syn synlig usynlig synes synspunkt synsk utsyn tilsyn hensyn synsfelt innsyn oppsyn gjensyn blindsyn synsprøve livssyn nattsyn drømmesyn fjernsyn nærsynt synsfeil øyesyn
ansikt ansiktsuttrykk ansiktskrem ansiktsmaling ansiktsfarge ansiktsløs
søke besøk søker søknad undersøke søk undersøkelse oppsøke jobbsøker forsøk forsøke besøke søkelys søkemotor besøkende arbeidssøker asylsøker jobbsøknad søkbar søkende legeundersøkelse hjemsøke
besøke besøk besøkende besøkstid sykebesøk besøker legebesøk
forsøke forsøk forsøksvis forsøkskanin
finne funn oppfinne oppfinner oppfinnelse funnet finner finnes befinne oppfinnsom gjenfinne påfunn finnerlønn oppfinnsomhet
lete leting letende leteaksjon
vise visning anvise bevis utvise henvise henvisning undervise bevise undervisning viser fremvise fremvisning omvisning anvisning veivisning veiviser omviser tilbakevise
undervise undervisning undervisningsrom fjernundervisning underviser undervisningsmateriell
lære lærer lærling læring lærebok lærerinne læremester lærerik lærd norsklærer lærerrom læreplan lærevillig læresetning engelsklærer klasselærer musikklærer belære lærdom lærerværelse innlæring skolelærer
skole skolegutt barneskole skolebuss skolegård skolejente ungdomsskole førskole skoleelev skolebok folkeskole skoledag høyskole skoletime skolevei språkskole skoleferie høgskole skoleår grunnskole kjøreskole skolere skolesekk skolemat musikkskole privatskole skolekamerat svømmeskole sommerskole folkehøgskole planteskole skolearbeid skoleavis skoleavslutning skolebarn skolebibliotek skolefrokost skolelærer skolepolitikk skoleveske
klasse klasserom klassekamerat klassisk klassetur klasselærer førsteklasse klassefest parallellklasse mellomklasse arbeiderklasse overklasse klassiker klassebilde middelklasse ordklasse prisklasse
student studere studie studium studietid studiekamerat studentliv studentbolig studiekompetanse studiested utvekslingsstudent studielån medisinstudent
elev elevråd skoleelev medelev
barn barndom barneskole barnehage barnslig barnebarn barnlig barnevogn barnebok barnevakt barnløs barnesykdom enebarn barneseng barnebidrag småbarn barnevennlig barnerom barnepike spedbarn barndomsvenn barnefilm barnelek oldebarn barnesang barnetog barndomshjem skolebarn fosterbarn barnetrygd stebarn barnealder barnebibliotek barneforestilling barnefødsel barnegråt barneklær barnelege barnemat barneprogram barnesete barneskrik barnestol barnesykkel barneteater barnetegning barnetro barneår bursdagsbarn englebarn gatebarn gudbarn problembarn søskenbarn
mor mormor morfar farmor morsmål moderlig morsdag bestemor svigermor stemor morløs morskap husmor gudmor jordmor
far farfar morfar farmor faderlig farsdag bestefar svigerfar stefar farsfigur faderskap forfader gudfar
farlig fare ufarlig livsfare livsfarlig brannfare brannfarlig faresignal farefull ufarliggjøre skredfare helsefarlig
søster søsken storesøster lillesøster søskenbarn stesøster halvsøster søsterlig søsterdatter tvillingsøster helsesøster søstersønn
bror broderlig storebror lillebror brorskap stebror halvbror brorsønn tvillingbror
sønn svigersønn sønnesønn brorsønn søstersønn stesønn bondesønn kongesønn
datter svigerdatter datterdatter stedatter søsterdatter datterselskap
gutt guttelag skolegutt gutteaktig guttunge guttenavn smågutt guttedrøm
jente jentelag jentenavn skolejente jenteaktig jenterom småjente jentunge
mann mannlig nordmann sjømann mannfolk ektemann brannmann snømann mannskap forretningsmann fagmann mannsperson gammelmann førstemann ombudsmann franskmann mannsalder engelskmann julemann formann fiskermann landsmann manndom tillitsmann bankmann fattigmann fergemann handelsmann kjøpmann landmann minstemann politimann postmann redningsmann rikmann stormann tjenestemann tomannsbolig trollmann vitenskapsmann vognmann
kvinne kvinnelig kvinnedag kvinnesak forretningskvinne kvinnekamp drømmekvinne politikvinne trollkvinne
folk folkelig folkemusikk befolkning folketom folkedans mannfolk folkeeventyr folkerik folkeskole folkevise folketall folkehøgskole folkevalgt folkefest folkeavstemning folkemengde byfolk urfolk folkeavstemming bondefolk bygdefolk fattigfolk fjellfolk folkebibliotek folkehelse folkemuseum folketelling folketrygd hyttefolk politifolk rikfolk tjenestefolk
menneske menneskelig medmenneske menneskehet umenneskelig menneskerett menneskerettighet menneskeliv menneskekropp enkeltmenneske overmenneske menneskeblod vanemenneske
venn vennlig venninne vennskap vennligst uvennlig vennlighet venneløs uvenn barndomsvenn vennskapelig vennegjeng bestevenn uvennlighet bestevenninne brevvenn vennetjeneste miljøvennlig barnevennlig hjertevenn
kjære kjærlig kjærlighet kjæreste kjærlighetsbrev kjærtegn kjærlighetssang kjærlighetshistorie kjær kjærestepar
elske elsker elsket forelske forelsket elskling elskverdig elskelig forelskelse elskerinne nyforelsket elskede
like likevel likhet lik ulik likeså likegyldig likestilling liknende likne ulikhet lignende ligne likeverd likevekt utlikne likedan likegyldighet likesinnet sammenligne sammenligning likeverdig
sammen sammenheng sammenligne sammenligning sammensatt sammentreff forsamling samle samling samfunn samarbeid samtale samtidig samme samvær samarbeide sammendrag samboer sammenkomst sammensetning samlet samler forsamle frimerkesamler samliv
samfunn samfunnsfag samfunnsmessig velferdssamfunn lokalsamfunn samfunnsliv øysamfunn
arbeid arbeide arbeider arbeidsplass arbeidsdag arbeidsledig arbeidsløs arbeidstid samarbeid husarbeid arbeidsgiver arbeidstaker bearbeide medarbeider samarbeide utarbeide skolearbeid arbeidsrom arbeidsliv arbeidsgruppe byggearbeider arbeidsledighet forarbeid arbeidssøker arbeidsom arbeidsklær arbeidsløshet arbeidsuke arbeidsmiljø håndarbeid fabrikkarbeider arbeidskraft arbeidsplan samarbeidspartner fagarbeider arbeidsbord arbeidsdeling arbeidsforhold arbeidsglede arbeidshest arbeidsmarked arbeidsoppgave arbeidsro arbeidssted arbeidsulykke gårdsarbeid hagearbeid kontorarbeid kroppsarbeid papirarbeid straffarbeid veiarbeid
jobb jobbe jobbintervju sommerjobb jobbsøker jobbtilbud jobbsøknad jobbreise deltidsjobb drømmejobb ekstrajobb bijobb feriejobb helgejobb jobbmulighet
sjef sjefete toppsjef redaksjonssjef politisjef personalsjef sjefskokk avdelingssjef banksjef kontorsjef restaurantsjef salgssjef
kontor kontorist hjemmekontor kontorstol kontorbygg kontorarbeid lensmannskontor postkontor kontortid kontorsjef legekontor turistkontor billettkontor havnekontor informasjonskontor trygdekontor
møte møterom møtested møtende årsmøte personalmøte imøtekommende foreldremøte møteplass toppmøte stevnemøte bønnemøte informasjonsmøte
kjøpe kjøp innkjøp kjøper kjøpesenter kjøpmann oppkjøp kjøpehus innkjøpsliste utkjøp kjøpekraft innkjøper kjøpt impulskjøp
selge salg selger utsalg billettselger salgsbod salgsvare salgspris salgssjef utselge utsolgt solgt bilselger tilsalgs torgselger eiendomssalg
butikk matbutikk klesbutikk butikksenter butikkvindu sportsbutikk butikkeier nettbutikk butikkjede bruktbutikk skobutikk bokbutikk lekebutikk blomsterbutikk dyrebutikk gavebutikk gårdsbutikk leketøysbutikk nærbutikk
handle handel handling handlekurv handleliste bokhandel handlende behandle behandling forhandle forhandler utenrikshandel handelsmann handelsgate behandlende handelsbrev mishandle forhandling handletur frihandel avhandling handlenett bokhandler handlevogn
marked fiskemarked markedsføring julemarked markedsplass loppemarked arbeidsmarked boligmarked supermarked markedsføre
penge penger pengeseddel lommepenger pengepung drikkepenger dagpenger pengesum pengeskap småpenger pengegave pengeløs sykepenger
pris prise prisgunstig prislapp prisliste halvpris prisverdig prisvinner nobelpris prisøkning prisforskjell salgspris prisklasse fastpris fredspris billettpris kostpris lavpris leiepris torgpris
koste kostnad kostbar kostbarhet bekoste kostpris omkostning omkostninger kostnadsfri
dyr husdyr dyrepark dyrisk rovdyr dyreliv kjæledyr dyrlege pattedyr dyreart dyrehage villdyr dyreverden dyrevern reinsdyr dyrebutikk dyreunge kattedyr skadedyr vanedyr
billett togbillett billettluke billettpris billettselger bussbillett billettkontroll flybillett billettkontor returbillett kinobillett billettautomat inngangsbillett enkeltbillett månedsbillett fergebillett fribillett plassbillett teaterbillett
tog togstasjon toget togbillett tognett nattog lokaltog togreise barnetog godstog hurtigtog togtur togspor togskinne togkonduktør togtid togulykke demonstrasjonstog togvogn vogntog
buss busstopp bussjåfør skolebuss bussbillett busstur flybuss nattbuss turistbuss busslomme minibuss bussrute busstasjon turbuss
bil bilist lastebil bilvei bilverksted bilnøkkel bildekk politibil biltur drosjebil bilulykke brannbil leiebil elbil bilbelte bilforhandler bilutleie bilferge personbil sykebil bobil bilselger racerbil varebil bildør bilforsikring biltak bilvask bruktbil flyttebil lekebil sportsbil
kjøre kjørekort kjøretøy kjøreskole kjøretur kjøring kjørebane påkjørsel innkjørsel kjøretime overkjøre utkjørsel forkjørsrett kjørefelt avkjørsel skikjøring påkjøre prøvekjøre
fly flyplass flygende flyreise flybillett flyver flyvning flytur flyvertinne flygeblad flyge rutefly flyselskap flykaptein flykropp flyskrekk flypassasjer flymaskin flyulykke flybuss kampfly papirfly
fugl fuglesang fugleunge fuglerede sommerfugl trekkfugl fuglekasse sjøfugl rovfugl morgenfugl nattefugl fugleperspektiv fuglekvitter fugleart fuglebur havfugl fugleskremsel fugleskrik spøkefugl
båt båttur fiskebåt båthavn livbåt seilbåt robåt motorbåt hurtigbåt båtførerprøve dampbåt ubåt båtplass turistbåt husbåt redningsbåt danskebåt elvebåt lastebåt trebåt undervannsbåt
skip skipsfart romskip skipper seilskip skipsreder krigsskip cruiseskip skipbrudd skipsverft vikingskip lasteskip skipsreise dampskip kongeskip spøkelsesskip
sjø sjømann sjømat sjøfart sjøfugl innsjø sjøsyk sjøreise sjøside sjøvann sjøstjerne sjøluft sjøorm nordsjø sjøkart sjørøver sjøbunn sjøhest sjøsyke
hav havfrue havbunn havnivå havfugl havgap havområde verdenshav ishav havutsikt storhav havdyp havgud havtroll
havn havneby flyhavn havnekontor båthavn lufthavn havnefogd havnebasseng fiskehavn
elv elvebredd elvemunning elveleie elvebåt elvevann sideelv elvedal
fjord fjordland fjordarm fjordcruise fjordhest fjordtur fjordlandskap
fjell fjelltur fjelltopp fjellvei fjellhytte høyfjell isfjell fjellklatring fjellkjede fjellvann fjellfolk fjellklatrer fjellrev fjellside fjellvegg fjellandskap fjellbygd fjellrygg påskefjell
skog skogstur regnskog skogbruk skogsvei granskog skogbrann skogholt skogeier furuskog skogshogger urskog bjørkeskog skogkledd skogsområde skogvokter skogbunn skogsarbeider
tre trær juletre treverk epletre trehus trebåt treplanting grantre trestamme trekrone eiketre trestubbe tregren trebord frukttre treskulptur furutre bjørketre tregulv trekasse trekirke treskjærer treskjæring tresko tretopp
blomst blomstre blomsterbukett blomsterbutikk blomsterbed blomsterpotte vårblomst blomstrende avblomstret blomsterhage blomkål markblomst blomstring blomsterstand blomsterkrans
hage hagearbeid barnehage hagegjerde blomsterhage hagebord hageslange hagestol hageplante frukthage eplehage hagefest dyrehage kjøkkenhage hagegang
gård bondegård gårdsplass gårdbruker skolegård kirkegård gårdsdyr bakgård gårdsarbeid gårdsbruk gårdsbutikk nabogård gårdshus kongsgård leiegård
bonde bondegård bondefolk bondesønn bondelag småbonde bondekone sauebonde
gate bygate gågate gatelykt gatehjørne gatekjøkken handlegate sidegate hovedgate gatenavn gatelys gatelangs gatemusikant gatebarn gateselger bakgate gatekunst
vei veiskilt motorvei gangvei veibane omvei veiarbeid veikryss sykkelvei veikant veileder veiledning skogsvei hovedvei riksvei veiviser underveis landevei hjemvei bilvei skolevei fjellvei undervei snarvei luftvei halvveis veilede veibok veidekke avvei veistrekning bakvei melkevei ringvei turvei veikart
plass arbeidsplass parkeringsplass lekeplass flyplass plassere campingplass plassering gårdsplass plassmangel sitteplass markedsplass ståplass torgplass plassbillett byggeplass vindusplass leirplass holdeplass badeplass fotballplass teltplass førsteplass rasteplass praksisplass andreplass bunnplass båtplass gravplass gulvplass møteplass plassbesparende spiseplass
sted stedsnavn oppholdssted hjemsted tilstedeværelse bosted fødested møtested arbeidssted isteden istedenfor stedlig feriested andresteds spisested ingensteds stedfortreder turiststed tilstede fristed tettsted skisted studiested åsted gjemmested hvilested ildsted levested serveringssted stoppested tilholdssted ulykkessted
gi gave gitt avgift tilgi utgi utgiver begivenhet utgave utgift giver tilgivelse oppgi oppgave angi overgi omgi omgivelser omgivelse avgi oppgitt gavmild arbeidsgiver rådgiver overgivelse lovgivning medgift begavet julegave bursdagsgave tilgivende gavekort lovgiver rådgivning hengiven navngi
gave gavekort julegave bursdagsgave gavepapir gavebutikk gavmild begavet pengegave morgengave gavepakke minnegave
oppgave hjemmeoppgave oppgavebok regneoppgave arbeidsoppgave skoleoppgave oppgavetekst
ta tak tatt mottaker mottakelse opptatt vedta overta unntak unnta opptak vedtak delta deltaker deltakelse foreta oppta mottak innta inntak anta antakelse foretak foretaker avta arbeidstaker overtakelse antakelig påta gjennomta ivareta tiltak uttak foretakende tidtaker unntatt mottakelig lydopptak deltakende motta frita godta
tenke tanke tenkelig ettertanke tankefull betenke utenkelig tankeløs tankegang omtanke tenkende betenkelig baktanke gjennomtenkt ettertenksom betenkning ubetenksom tenkeevne tenksom tankeløshet tankestrek nytenkning uttenkt
vite vitne vitenskap viten vitende bevisst uvitende viter bevissthet vitenskapelig allvitende vitebegjærlig ubevisst selvbevisst uvitenhet bevisstløs samvittighet vitenskapsmann rettsvitenskap vitensenter naturvitenskap
kjenne kjent ukjent bekjent kjennskap kjennetegn gjenkjenne kjenning erkjenne godkjenne godkjent bekjentskap kjente gjenkjennelse erkjennelse anerkjenne godkjenning velkjent gjenkjennelig anerkjennelse kjennelse bekjenne frikjenne
kunne kunnskap kyndig kunnskapsrik kunst sakkyndig ukyndig forkunnskap allmennkunnskap språkkunnskap kunnskapsløs
kunst kunstner kunstig kunstverk billedkunst kunstmuseum kunstnerisk kunsthåndverk kunstutstilling kunsthistorie kokekunst kunstgalleri kampkunst kunstløp gatekunst kunstferdig kunstgress bildekunst brukskunst kirkekunst
male maler maleri maling malt glassmaleri oljemaleri ansiktsmaling malerinne malerkost malerisk malermester ommaling veggmaleri
tegne tegning tegner tegnefilm tegneserie tegnestift betegne betegnelse tegnebok barnetegning tegnebrett karikaturtegner tegneblokk undertegne
tegn spørsmålstegn kjennetegn tegnspråk tegnsetting stjernetegn faretegn anførselstegn utropstegn livstegn varseltegn skilletegn kjærtegn
bilde bilderamme bildebok innbilde innbilning speilbilde billedlig billedkunst avbilde bakgrunnsbilde innbilt forbilde stjernebilde bildekunst klassebilde røntgenbilde feriebilde bryllupsbilde bildeskjønn drømmebilde nærbilde selvbilde
musikk musiker musikalsk folkemusikk musikkfestival musikkskole rockemusikk musikkinstrument popmusikk musikksmak dansemusikk musikklærer korpsmusikk julemusikk musikal kirkemusikk musikkinteressert
synge sang sanger julesang nasjonalsang sangtekst sangbok sangerinne fuglesang kjærlighetssang bursdagssang sangkor allsang vuggesang operasanger popsanger syngende barnesang sangstemme
danse dans danser folkedans danserinne ballettdanser dansegulv dansemusikk dansende dansefest danselærer dansekurs selskapsdans dansetrinn
spille spill spiller fotballspiller kortspill skuespiller skuespill dataspill lagspiller spillefilm brettspill spilleautomat medspiller hovedspiller motspiller lykkespill spilleglede spilldåse spillerom sluttspill samspill skuespillerinne innspill innspilling hørespill
leke lek leketøy leksak lekeplass lekekamerat leken lekende barnelek lekebil lekebutikk lekehus lekestue ringlek leketøysbutikk
fotball fotballspiller fotballkamp fotballag fotballbane fotballsko fotballsupporter fotballstjerne fotballplass ball fotballtrening fotballtrener fotballinteressert
ball ballspill snøball fotball håndball tennisball basketball ballong volleyball badeball ballkjole ballsal kasteball
sport sportslig sportsbutikk sportsfiske vintersport sportsklubb sportsutstyr sportsbil sportsjournalist sportssending sportshytte sporty sportsklær kampsport
ski skitur skistav skiløper skisko langrennsski skibakke skikjøring skiføre skianlegg skihopp skispor skiløype skiheis skiferie vannski skiutstyr skihytte skistall skiskyting skisted skistøvel skismøring skisesong skihopper skikonkurranse skiløp turski
løpe løp løper skiløper løpende forløp maratonløp kunstløp skøyteløper løpetur løpesko forløper løpebane utløp innløp løperute oppløp løpssko hinderløp skiløp
hoppe hopp hopper hoppbakke hopptau skihopp høydehopp lengdehopp skihopper hoppende fallskjermhopp
svømme svømmer svømmebasseng svømmehall svømming svømmetur svømmebukse svømmetak svømmeføtter svømmende svømmeskole svømmetime oversvømme
tur fjelltur turgåer sykkeltur turist gåtur skitur kjøretur busstur turkart biltur skogstur turski turkamerat turmat båttur spasertur turbuss fottur flytur togtur hyttetur handletur dagstur fisketur teltur turgåing rundtur bærtur turvei bytur ferietur fjordtur helgetur høsttur klassetur kveldstur løpetur pakketur påsketur svømmetur
turist turistattraksjon turistbuss turistkontor turisme turistsesong turistland turisthytte turiststed turistbåt turistguide turistinformasjon turisthotell
reise reisebyrå reisende togreise avreise innreise utreise flyreise reiseleder bortreist tjenestereise reisefølge gjennomreise hjemreise reisemål reiseforsikring reisefeber sjøreise reisevant reisebrev bryllupsreise reisemåte utenlandsreise reiseveske reiseplan rundreise dagsreise reiselyst feriereise reiserute reisetid studiereise
ferie sommerferie feriereise juleferie feriested vinterferie påskeferie ferietur ferieplan feriehus ferietid høstferie skoleferie feriejobb feriedag feriepenger skiferie feriebilde feriere ferieparadis
hytte hyttetur fjellhytte sommerhytte turisthytte skihytte hyttefolk hytteeier hyttefelt hyttevegg jakthytte hyttebok
telt teltur teltplass teltplugg teltduk festtelt telte sirkustelt
sykle sykkel syklist sykkeltur sykkelvei motorsykkel sykkelsti sykkelhjelm terrengsykkel elsykkel barnesykkel sykling sykkelstativ sykkelløp sykkelsete trehjulssykkel sykkellås
syk sykdom sykehus sykepleier sykemelding sykebil sykelig sjøsyk syke sykmeldt sykepenger sykehjem sinnssyk barnesykdom sjøsyke sykebesøk dødssyk hjertesykdom sinnssykdom sykeseng sykemeldt reisesyk høydesyke kreftsyk
frisk forfriske forfriskende friskhet friskmelding friske oppfriske friskmeldt oppfrisking frisklufts forfriskning
lege tannlege legevakt legekontor legetime legemiddel legeattest fastlege overlege dyrlege barnelege øyelege legeundersøkelse legehjelp legebesøk bedriftslege hudlege legeavtale
tann tannlege tannbørste tannkrem tannpine tannkjøtt jeksel melketann tannlegetime løvetann visdomstann tannpasta tannstikker tannregulering tannhjul
hjelpe hjelp hjelper hjelpsom hjelpeløs hjelpemiddel nødhjelp hjelpepleier hjemmehjelp førstehjelp hjelpende hjelpsomhet selvhjelp hjelpeverb hjelpeorganisasjon leksehjelp u-hjelp behjelpelig
hode hodepine hodepute hodeløs hodetelefon hodeskalle hodelykt hodetelefoner bakhode hodeplagg hodestups overhode hodestilling brohode hoderegning hodeskade
hånd håndkle håndveske håndverker håndtak håndball håndarbeid håndskrift håndtere høyrehånd håndflate førstehånds håndlaget håndtrykk forhånd håndverk håndbok håndledd håndvask håndbagasje håndhilse håndsåpe venstrehånd håndjern annenhånds håndfull bakhånd håndstrikket håndsydd
fot føtter fottur fotball fotspor fotgjenger fotnote fotavtrykk fotsåle fotfeste barfot svømmeføtter fotrapp plattfot fotlenke fotsoldat flyttefot
arm armbånd armhule armbåndsur armlene armkrok armlengde armstol fjordarm overarm underarm armbevegelse
øye øyeblikk øyelege øyelokk øyenbryn øyensynlig øyevipp øyensminke øyeblikkelig øyesyn blåøyd øyevitne øyeeple øyevippe øyenvippe øyedråpe brunøyd øyenvitne øyekontakt katteøye øyehøyde
øre øredobb ørepynt øreklokke ørepine ørering øreverk øreflipp øreplugg ørebetennelse øredøvende øresus
hår hårbørste håret hårfarge rødhåret hårføner hårklipp langhåret hårvask hårete hårløs hårstrå mørkhåret krøllhåret hårnål lyshåret korthåret gråhåret hårtørker hårspray hårbånd gullhår hårtopp
hjerte hjertelig hjerteslag hjerteinfarkt hjertebank hjertesykdom hjertevarm hjerteløs hjerteskjærende hjerteformet hjertevenn hjerteoperasjon helhjertet hjertesorg hjertekirurg hjerteblod
kropp kroppslig kroppsdel kroppsspråk overkropp kroppsvekt kroppsøving menneskekropp underkropp kroppsbygning flykropp kroppsarbeid kroppsvarme
hud hudkrem hudfarge hudpleie hudløs mørkhudet hudlege hudsykdom forhud tynnhudet hudutslett gåsehud hudkreft
klær klesbutikk klesskap kle klesplagg kledd ytterklær påkledning vinterklær påkledd klesvask kledning sommerklær avkledd kleshenger treningsklær arbeidsklær barneklær påkledningsrom omkledning omkledningsrom utkledd kleskode klesstil håndkle avkle bekledning utkledning ullklær sportsklær
sko skobutikk joggesko skolisse skomaker fotballsko skostørrelse løpesko skisko innesko lærsko vintersko skotøy skohylle skokrem tresko skohorn skosåle tursko skopar hestesko skonummer
jakke regnjakke vinterjakke jakkelomme skinnjakke vindjakke jakkeslag dunjakke ullejakke strikkejakke dressjakke jakkeerme
kjole ballkjole kjolestoff brudekjole nattkjole sommerkjole festkjole aftenkjole selskapskjole silkekjole kjolelengde
skjørt miniskjørt skjørtekant underskjørt bunadskjørt
bukse badebukse underbukse buksedress buksebein olabukse buksesele dongeribukse svømmebukse joggebukse bukselomme kortbukse ullbukse strømpebukse regnbukse bukselinning
lomme lommebok lommelykt lommetørkle lommepenger lommekniv baklomme jakkelomme lommeregner bukselomme brystlomme lommetyv lommeur innerlomme busslomme lommespeil
åpne åpen åpning åpenbar åpenhet åpningstid gjenåpne gjenåpning åpner boksåpner flaskeåpner åpenlys åpenbaring åpenbare halvåpen åpenhjertig åpningstale åpningsseremoni uåpnet vidåpen
lukke lukket lukking lukketid innelukket lukning avlukke lukker lukkende utelukke
dør dørklokke dørhåndtak dørstokk dørvakt inngangsdør dørkarm ytterdør dørmatte dørterskel garasjedør bildør glassdør skapdør nabodør dørselger døråpning bakdør kjøkkendør dørnøkkel ovnsdør utendørs
dø død dødelig dødsfall dødsstraff dødssyk utdødd dødsårsak dødelighet udødelig døende avdød dødsannonse dødsbo dødsdom dødsfare dødsens dødsulykke hjernedød dødsleie
nøkkel nøkkelhull nøkkelknippe nøkkelord nøkkelring husnøkkel bilnøkkel skiftenøkkel nøkkelkort dørnøkkel nøkkelperson nøkkelrolle reservenøkkel skrunøkkel
leve liv levende levemåte livlig overleve livsfarlig levebrød opplevelse oppleve livstid livsvarig overlevende livredd livsfare levested livsstil dyreliv levetid livredder livløs livbåt levekår uteliv friluftsliv livvakt livbøye privatliv livsglede livshistorie livsviktig familieliv livsforsikring natteliv livgivende gjenopplive livaktig planteliv etterliv opplive
føde født fødsel fødselsdag fødested medfødt nyfødt fødeland fødestue fødselsår fødeavdeling fødselsnummer fødselsattest førstefødt fødende fødselstall gjenfødt barnefødsel gjenfødelse gjenfødsel
gift gifte giftering gifting giftemål ugift nygift gifteklar
ekte ektemann ektepar ekteskap ektefelle ekteskapelig ektefødt uekte ekteseng ektehustru ekthet ekteskapsbrudd ektevie vaskekte
navn navneskilt etternavn fornavn nevne stedsnavn navnløs brukernavn navnedag mellomnavn guttenavn pikenavn navngi kallenavn tilnavn navneliste nevnt jentenavn familienavn navnetrekk ovennevnt kjælenavn benevne benevnelse dekknavn unevnt varenavn gatenavn egennavn nevneverdig
kalle kall kallenavn tilkalle innkalle såkalt innkalling tilbakekalle gjenkalle kallesignal påkalle fremkalle kallelse fremkalling
rope rop utrop utropstegn anrop anrope opprop tilrop ropende gledesrop hjelperop ropert utrope krigsrop nødrop kamprop
skrike skrik skrikende skrikhals barneskrik fugleskrik
gråte gråt gråtende gråtkvalt gråtferdig barnegråt gråtekone oppgrått
le latter latterlig latterkule latterliggjøre leende latterfull lattermild utle latteranfall
smile smil smilende smilehull smilemunn smilefjes smilerynke
glad glede gledelig gladelig gledesfull gleder livsglede gladsang gledeløs godglad barneglad gledesrop spilleglede arbeidsglede juleglede matglad overglad
lei livslei
leie utleie leieboer husleie leietaker leiebil utleier leiekontrakt leiepris bilutleie fremleie leiegård utleieleilighet leieforhold leiemorder
trist tristhet triste dyptrist sørgetrist
sorg sørge sørgelig sorgfull sørgmodig omsorg besørge kjærlighetssorg sorgfri sorgløs omsorgsfull forsørge hjertesorg forsørger sorgkledt sørgende sorgtung landesorg sørgetale eldreomsorg barneomsorg
redd redsel livredd redde redning redningsvest livredder mørkredd redselsfull redningsbåt redningsmann redningsaksjon redningstjeneste
skremme skrekk skremmende skremsel skrekkelig skrekkfilm skremt fugleskremsel forskrekket skrekkslagen forskrekkelse oppskremt flyskrekk avskrekke
sint sinne sinnsro sinn sinnssyk sinnelag sinnatagg sinnstilstand sinnsbevegelse
trøtt trøtthet trett tretthet dødstrøtt utrettelig
sulte sulten sult sultestreik sultende utsultet
tørste tørst blodtørstig kunnskapstørst
varm varme varmende oppvarming varmedunk varmeflaske hjertevarm varmtvann oppvarmet varmeovn varmekilde sentralvarme varmebølge varmegrad varmegrader gulvvarme solvarme kroppsvarme varmhjertet brennvarm varmblodig
kald kulde iskald kuldegrad kuldegrader kaldblodig vinterkulde kulderystelse kuldskjær kaldt kaldsvette
kjøle avkjøle kjølig kjøleskap avkjøling forkjølelse forkjølet nedkjølt kjølevæske kjøler kjøling avkjølt kjølighet nedkjøling kjøledisk
stor større størst størrelse storby forstørre storesøster storebror storslått storartet stormakt forstørrelse storfamilie skostørrelse stormann storhet kjempestor klesstørrelse storting storeslem størstedel forstørrelsesglass storhandel storfe storhav storrøyker stortorg
liten lite litt lillesøster lillebror mindre minst minske minstelønn småbarn lillefinger små mindretall mindreårig forminske bittelite bitteliten lilleputt minstemann småby formindske småpenger lillejulaften
lang langt lengde lengre lenge forlenge langsom langrenn lengst forlengelse langsiktig langhåret avlang langvarig langdistanse langs langsomt forlengst langsynt langrennsski lengdehopp langfredag bølgelengde halvlang langtidsvarsel langfinger langbord langhelg årelang
kort korthåret kortsiktig korte forkorte forkortelse korthet kortvarig kortbukse kortfilm kortsynt avkorte kortermet kortfattet kortslutning nedkorte
kort kortspill kortstokk postkort visittkort bankkort gavekort kredittkort spillekort kortleser julekort månedskort identitetskort betalingskort bursdagskort adgangskort kjørekort minnekort førerkort klippekort nøkkelkort takkekort vognkort
høy høyde høyhus forhøye høyfjell høyest opphøye høyhet høyskole høyderedd opphøyd høylytt høydepunkt høytid høyttaler høydehopp høyhælt høytidelig øyehøyde høyteknologi skyhøy høydeforskjell høydesyke høyslette høysommer høyspent høygravid
lav lavland lavmælt lavvann lavtrykk lavpris lavlønn lavblokk
bred bredde elvebredd bredbånd utbre utbredt utbredelse breddegrad bredside bredskuldret
tykk tykkelse tykne fortykke tykkhudet tykkmage tykktarm
tynn tynne fortynne tynnhudet fortynning tynnslitt tynnhåret papirtynn tynntarm
dyp dybde dypfryser dypfryst fordype dyptgående fordypning dypfryse dyptrist dypsindig sjødyp havdyp dypblå
tung tyngde tungtveiende tyngdekraft tungsinn betynge tungvekt tynge tungvint regntung tungvektig tyngdepunkt tungrodd nedtynget tungvann baktung sorgtung
lett lette lettelse lettvint lettsindig lettet lettmelk lettvekt lettøl lettlest lettkledd lettbrus lettroende
sterk styrke styrkeprøve forsterke styrketrening forsterkning bestyrke forsterker lydstyrke vindstyrke storsterk viljesterk
svak svakhet svekke svekkelse svaksynt svaktseende svekket avsvekke viljesvak åndssvak
rask raskhet lynrask raskt
hurtig hurtigtog hurtighet hurtigruten hurtigbåt hurtigmat hurtigarbeidende hurtigløp hurtiggående
sen sent forsinkelse forsinke forsinket senere senest sensommer senvinter senhøst sinke
ny nyhet nyfødt nylig nytt nyttår fornye nybegynner nyfiken nygift fornyelse splitterny nymåne nyhetssending nyttårsaften nybygg fornybar nyskapende nyåpnet nyankommet nykommer nyutdannet nyutgave nyforelsket nyhetsbrev nybakt nybygger nyklipt nystekt nysydd nytenkning nyvalg
gammel gammeldags eldre eldst eldgammel gamling gamlehjem gammelmann foreldet alder alderdom eldes eldreomsorg urgammel
alder alderdom middelalder pensjonsalder barnealder aldersforskjell gjennomsnittsalder tenåringsalder aldersgruppe aldrende tidsalder aldersgrense mannsalder aldersdiskriminering alderstrygd gullalder jernalder steinalder
ung ungdom unge ungdomsskole ungdommelig ungkar ungdomstid ungdomsklubb guttunge fugleunge dyreunge ungdomskriminalitet ungdomsbok jentunge kattunge
god godt godhet godkjenne godteri gode godnatt godkjent godmodig godbit kjempegod godartet goder godtroende godta godvær godstol godgjøre godkjenning godvilje selvgod
bedre best forbedre forbedring utbedre bedring beste bestevenn bestefar bestemor besteforeldre bestselger
dårlig dårlighet
vond ondskap ond ondsinnet vondt ondskapsfull ondartet
skjønn skjønnhet skjønne skjønnhetssalong skjønnhetsdronning skjønnlitteratur bildeskjønn uskjønn
pen penhet
pynt pynte julepynt pyntelig ørepynt pyntet utpyntet pyntegjenstand pynting
stygg stygghet styggedom stygging
ren rense rengjøre rengjøring renhet renseri urenslig uren renslig renhold vårrengjøring renselse forurense forurensning renholder renseanlegg vannrensing hudrens
skitten skitt skittentøy tilskitne skitne
vaske vask vaskemaskin oppvask klesvask vaskeri oppvaskmaskin vaskepulver vaskerom vaskeseddel oppvaskkum håndvask vaskemiddel vaskekte vaskebjørn hårvask vaskehjelp vaskekost bilvask uvasket oppvaskmiddel kjøkkenvask vindusvask vaskbar
tørr tørke tørkerull lommetørkle tørketrommel tørketid tørrfisk uttørket tørkestativ tørrmelk uttørre tørkle soltørket tørris hårtørker
våt våtdrakt våtmark gjennomvåt våtrom
full fullføre fullstendig fulltid fulltallig fullmåne fylle fullkommen fullmakt hensynsfull håndfull fullsatt fullvoksen fulltreffer ufullstendig ufullkommen fullbooket ansvarsfull bakfull farefull forståelsesfull forventningsfull fredfull fullende halvfull hemmelighetsfull håpefull ildfull meningsfull munnfull omsorgsfull ondskapsfull redselsfull regnfull smakfull sorgfull spøkefull stemningsfull stormfull tankefull vindfull ærefull
fylle oppfylle utfylle oppfyllelse påfyll fylling fyllepenn utfylling fyll fyllekjøring etterfylle oppfylt påfylling sprengfylt
tom tømme tomhet folketom tomhendt tømming tomrom tomgang tomflaske
rett rettferdig rette retning rettighet rettferdighet urettferdig menneskerett opprette rettssal rettskriving rettsak rettssak matrett retningslinje urett rettidig etterretning forrett opprettholde hovedrett rettsvesen rettledning rettslig himmelretning opphavsrett strafferett urettferdighet stemmerett forkjørsrett ordrett rettsvitenskap vannrett
riktig riktignok uriktig riktighet
viktig viktighet livsviktig uviktig viktigper
feil feilfri feile feilaktig skrivefeil feiltagelse feiltakelse feilbar ufeilbarlig stavefeil feilmelding feilsøking talefeil feilinformasjon feilernæring regnefeil synsfeil trykkfeil feilparkering
begynne begynnelse begynner nybegynner påbegynt begynnende begynnerkurs påbegynne begynnerlønn
starte start starter startskudd oppstart startbane startstrek startnummer flystart omstart
slutte slutt avslutte avslutning beslutte beslutning sluttspill uavsluttet tilslutning sluttføre ukeslutt tilsluttet sluttresultat beslutningstaker skoleavslutning tilslutte
ende endelig uendelig endeløs endelse endestasjon endetid endepunkt endestykke bakende endetarm fullende
stoppe stopp stoppested busstopp stoppeklokke nødstopp stoppeplikt stoppeknapp stoppskilt ustoppelig røykestopp
vente ventetid forvente ventende forventning venterom ventesal uventet forventningsfull venteliste ventelig forventet avvente avventende forventningspress
legge pålegg innlegg belegg vedlegg anlegg utlegg tillegg planlegge planlegging tilrettelegge pålegge anlegge nedlegge grunnlegge grunnlegger fremlegge forlegge forlegger skianlegg vedlegge planlagt overlegge avlegge nedleggelse legning innlagt innleggelse forlag grunnlag fargelegge grunnleggende avleggs opplegg brolegge gravlegge kartlegge
ligge beliggenhet beliggende liggeunderlag liggestol underliggende liggende nærliggende foreligge avsidesliggende liggesår liggeplass mellomliggende overliggende
sitte sitteplass sitting besitte besittelse sittende sittegruppe sittestilling sitteunderlag stillesittende besitter
sette setning besettelse oversette oversettelse oversetter fortsette fortsettelse sete utsette nedsette motsetning ansette ansettelse ansatt sammensetning bosette utsettelse forutsetning oppsett forutsette tegnsetting motsatt avsette påsette utsatt sammensatt bosatt bosetning igangsette motsette nedsatt baksete forsete innsats fastsette bosetting settepotet verdsette besatt barnesete setningsledd innsette ansettelsesforhold
stå stående forstå oppstå motstand avstand bestå stand tilstand forståelse forståelig motstander bestand gjenstand stands understå påstand påstå stått ståplass utstå uforståelig selvstendig standpunkt oppstandelse misforstå misforståelse misforstått forståelsesfull tilstå tilståelse omstendighet bistand bistå bestått fullstendig oppstand motstå forstand bestandig standhaftig ståhei motstandsdyktig bestanddel motstandskamp forståsegpåer stillestående velstående
forstå forståelse forståelig uforståelig misforstå misforståelse misforstått forståelsesfull forstand selvforståelse
stille stillhet stillferdig vindstille stillestående stilltiende stilne bekstille stillesittende dødsstille musestille
stilling stille innstilling utstilling forestilling bestille bestilling fremstille fremstilling innstille framstille forestille likestilling utstille kunstutstilling oppstilling oppstille avstille omstilling omstille teaterforestilling innstilt tilfredsstille tilfredsstillende ordstilling stillas bestilt barneforestilling fremstilt forhåndsbestille problemstilling sittestilling
holde holdeplass innhold underholdning opphold underholde forhold oppholde vedlikehold holdning holdbar innholde forholde avholde beholde beholder holder forbehold overholde oppholdstillatelse oppholdssted vedlikeholde henhold inneholde uholdbar holdepunkt tilbakeholden avholdenhet opprettholde husholdning tilholdssted lønnsforhold holdbarhet kjærlighetsforhold underholdende arbeidsforhold vedholdende forholdsvis forholdsregel værforhold tilbakeholde underholdningsprogram hemmeligholde
bære bærer bærbar bærepose bæreevne bæremeis bærekraftig bærekraft avisbærer ubærelig bæreveske oppbære frembære innebære
bringe anbringe innbringe utbringe medbringe tilbringe frembringe hjembringe overbringe innbringende
hente henting avhente hentested innhente hentemat avhenting
sende sending avsender sendebud utsende utsending sender radiosending avsende innsending tilsende oversende nyhetssending sendetid tv-sending direktesending hjemsende videresende forsendelse sportssending utsendelse
post postkort postkasse postkontor postbud epost poste e-post postnummer postmann postadresse postvesen posthus reklamepost poststempel e-postadresse brevpost pakkepost
brev kjærlighetsbrev brevvenn brevveksling leserbrev brevskriver nyhetsbrev brevsprekk brevdue takkebrev brevpost handelsbrev reisebrev
avis avisbud avisartikkel dagsavis aviskiosk avisoverskrift avislesing avispapir skoleavis morgenavis nettavis avisleser lokalavis riksavis veggavis
papir avispapir papirkurv papirløs toalettpapir innpakningspapir papirfly papirfabrikk papirarbeid papirpose papirtynn papirark gavepapir silkepapir skrivepapir matpapir papirsekk sandpapir sølvpapir
telefon telefonnummer mobiltelefon telefonsamtale hodetelefon telefonere telefonsvarer telefonkatalog telefonsalg telefonist telefonselger smarttelefon telefonkiosk rikstelefon telefonregning
mobil mobiltelefon mobilnummer mobilitet mobillader mobildekning mobilisere mobilnett immobil
ringe ringeklokke oppringning ringetone oppringt innringer ringelyd oppringing ringing
ring ørering giftering forlovelsesring diamantring ringfinger nøkkelring ringvei gullring badering ringformet omringe ringorm ringbrynje fingerring sølvring
data datamaskin dataspill database dataprogram datasystem datamus datakunnskap databehandling datavirus datakurs dataingeniør dataverden persondata datatilsynet dataskjerm
program programmere programmerer dataprogram programleder programmering valgprogram underholdningsprogram festprogram programvare radioprogram fjernsynsprogram barneprogram diskusjonsprogram
film filmstjerne filme spillefilm filmfestival tegnefilm filmskaper kinofilm dokumentarfilm kortfilm skrekkfilm filmrull filmmanus filmkamera filming animasjonsfilm filmanmeldelse barnefilm krigsfilm naturfilm
teater teaterstykke teaterbillett dukketeater teaterforestilling teatralsk friluftsteater teaterscene teatersal barneteater amatørteater teatergruppe
historie historisk historiker historiebok kjærlighetshistorie forhistorie forhistorisk livshistorie kunsthistorie historielærer norgeshistorie spøkelseshistorie verdenshistorie kulturhistorie løgnhistorie
fortelle fortelling forteller fortellende fortellerstemme gjenfortelle gjenfortelling eventyrforteller
eventyr eventyrlig eventyrer eventyrbok folkeeventyr eventyrland eventyrforteller eventyrlyst eventyrlysten eventyrslott eventyrfigur eventyrkonge
telle antall telling tallrik utallig tall telleverk opptelling folketelling uttelling utellelig
tall tallrik årstall antall folketall partall oddetall flertall mindretall tallord utallig hundretall flertallsform tallverdi totaltall rekordtall fødselstall titall
nummer nummerere telefonnummer personnummer nummerskilt husnummer mobilnummer postnummer kontonummer fødselsnummer romnummer nummerering billettnummer startnummer sidenummer nødnummer skonummer
regne regnestykke regning beregne utregning beregning regneoppgave regnefeil lommeregner hoderegning strømregning regnskap prosentregning regnemaskin regnskapsfører telefonregning regneark beregnet omregne tilregnelig utilregnelig overslagsregning
en ene eneste enig enhet enkel enkelt ensom ensomhet uenig alene enebarn ensfarget enkelthet forene forening enerom enighet uenighet ensrettet ensartet forent forenkle eneboer ensidig enstemmig enebolig enhver forenkling eneveldig enkeltbillett ensformig gjenforene gjenforening enveiskjøring enkeltvis enkeltmenneske
to tosidig tospråklig tohjuling toer toetasjes toværelses tomannsbolig todelt toårig tolv tosifret tostemt
tredje tretten tretti trekant tredel tredobbelt trehjulssykkel treer trettende tredjedel treårig trehjuling trekantet trettiende tresifret
fire fjerde fjorten firkant førti firer firkantet firehjuling fireårig fjerdedel fjortende firkløver firbeint firemannsbolig firedobbel
fem femte femten femti femkant femtende femtiende femtedel femmer femåring femårig femdobbel femkamp femhundre
seks sjette seksten seksti sekser sekskant sekstende seksåring sjettedel seksårig sekskantet
sju syv sjuende sytten sytti syvende syttende syttiårig sjuer sjuårig
åtte åttende atten åtti attende åttekant åttiårig åtter åtteårig
ni niende nitten nitti nittende nier niårig nittiårig niendedel
ti tiende tiår tier tikamp tidel tiåring tiendedel tikroner titall
hundre århundre hundrevis hundrelapp hundrekroneseddel hundreåring hundredel hundreårig hundretusen femhundre hundreårsjubileum hundretall
tusen tusenvis tusenlapp årtusen tusenbein tusendel tusenfryd tusenårig hundretusen tusenkunstner
første førsteklasse førsteplass førstehjelp førstegang førstemann førstkommende førstefødt førstegangs førsteårs førsteinntrykk førstedame førstehånds
annen andre andresteds annenhver annerledes forandre forandring forandringer annenhånds forandret andregangs andreplass andrespråk uforandret annenrangs halvannen
halv halvtime halvdel halvøy halvmåne halvpart halvsøster halvår halvsirkel halvpris halvferdig halvere halvbror halvliter halvtid halvkule halvmørke halvspist halvannen halvveis halvåpen halvfull halvlang
hel helt helhet helsides heltid hele helhetlig helhjertet heldags helår helomvending heldagsjobb helfigur
helse helsetjeneste helsesøster helsevesen folkehelse helseattest helsefarlig helsestasjon helsekost uhelse helsebot helsearbeider helsepersonell helseproblem helseskadelig
dele del fordele andel deling fordeling kroppsdel bydel avdeling landsdel utdele fordel utdeling fordelaktig avdelingssjef todelt reservedel delta deltaker verdensdel inndeling utdelt inndele oppdeling oppdele delvis fjerdedel arbeidsdeling tildele udelt rollefordeling
helg helgetur helligdag hellig helgen helgefri helgejobb helligdom langhelg helgeplan julehelg helgekurs helgevakt helgefest
fest festlig festival bursdagsfest festkjole festmiddag julefest filmfestival klassefest bryllupsfest festtale festsal hagefest musikkfestival festdag folkefest festantrekk festkledd sommerfest gårdsfest festdeltaker skolefest innflyttingsfest nyttårsfest dansefest
feire feiring bursdagsfeiring julefeiring feiret jubileumsfeiring seiersfeiring
jul julaften juletre julegave julemann julenisse julekort julepynt julesang juleferie førjulstid julemat julelys juledag jule julekalender julemarked romjul julebord juleglede julestemning julehelg julefeiring lillejulaften julekake juleøl julebakst julefest julehilsen julemusikk julepakke
påske påskeferie påskeegg påskeaften påskedag påskehare påskelilje påsketur påskeuke påskefjell
bursdag bursdagsgave bursdagsfest bursdagskake bursdagsbarn bursdagskort bursdagssang bursdagsselskap bursdagsfeiring
bryllup bryllupsdag bryllupskake bryllupsfest bryllupsreise bryllupskjole bryllupsgjest sølvbryllup bryllupsbilde gullbryllup bryllupsnatt kirkebryllup
gjest gjestfri gjesterom bryllupsgjest gjestfrihet gjestehus gjeste gjestebud gjesteliste gjestespill hotellgjest stamgjest æresgjest
invitere invitasjon invitert uinvitert
hilse hilsen hilsing håndhilse julehilsen hilseform velkomsthilsen
takke takk takknemlig takknemlighet takksigelse utakknemlig takkebrev takkekort takketale
be bønn bønnfalle tilbe tilbedelse bønnebok bordbønn kveldsbønn bønnemøte tilbeder bedehus bønneteppe forbønn morgenbønn
bestemme bestemt bestemmelse ubestemt stemme overensstemmelse stemmerett selvbestemmelse forutbestemt medbestemmelse overbestemme uoverensstemmelse
stemme avstemning stemning stemmerett stemt stemningsfull stemmeseddel folkeavstemning overstemme stemmebånd sangstemme avstemming enstemmig ustemt stemmebruk fortellerstemme
velge valg valgkamp velger valgfri utvalg utvelge valgdag utvalgt valgmulighet stortingsvalg valgprogram valgresultat yrkesvalg gjenvalg kommunevalg valgt gjenvelge ordvalg nyvalg valglokale
håpe håp håpefull håpløs håpløshet forhåpentlig forhåpentligvis forhåpning
drømme drøm drømmejobb drømmende drømmer dagdrøm drømmehus drømmeverden dagdrømme drømmebilde drømmeland drømmesyn ønskedrøm drømmekvinne drømmeprins
ønske ønskelig ønskeliste uønsket ønskedrøm ønskebrønn lykkeønskning uønskelig ønsketenkning lykkeønske ønskebarn
lykke lykkelig ulykke ulykkelig lykkes lykkeønskning mislykkes mislykket lykkespill mislykke trafikkulykke vellykket ulykkestilfelle lykkefølelse lykketreff bilulykke ulykkessted lykkeønske arbeidsulykke flyulykke dødsulykke
føle følelse følsom følelsesmessig medfølelse følbar følelsesløs følsomhet innføling mindreverdighetsfølelse skyldfølelse medfølende følelsesladet lykkefølelse ansvarsfølelse
følge følger oppfølging etterfølge etterfølger følgesvenn oppfølger reisefølge følgelig forfølge forfølgelse ifølge oppfølge rekkefølge følgende forfølger etterfølgende selvfølge
lede leder ledelse ledende veileder veilede innlede innledning avlede reiseleder ledetråd lagleder avledning rettledning foranledning anledning utlede programleder partileder ledning ledestjerne orkesterleder lederskap mellomleder vannledning veiledning
føre fører innføre innføring utføre utførelse oppføre oppførsel overføre overføring fullføre gjennomføre bortføre innførsel utførsel utføring tilføre tilførsel gjennomføring førerkort videreføre markedsføre ordfører hærfører markedsføring fremføre forføre forførelse lokfører regnskapsfører medføre oppføring fremføring turfører sluttføre
flytte flytting flyttebil utflytting innflytting innflytter flyttelass flyttbar omflytting flyttefot utflytter innflyttingsfest flytteplan flyttekasse forflytte forflytning
falle fall forfall tilfelle fallskjerm vannfall forfalle avfall snøfall bortfall innfall nedfall overfall anfall tilfeldig fallende tilfeldighet utfall overfalle fallgruve tilfeldigvis frafall anfalle regnfall dødsfall frafalle hårfall bønnfalle
kaste kast forkaste utkast kasteball kaster vindkast utkaste oppkast forkastelig utkastelse steinkast spydkast innkast bortkastet kastespyd diskoskast utkaster
slå slag slagord forslag foreslå hjerteslag slåss avslag avslå overslag oppslag beslag oppslå slagmark omslag tilslag slagsmål slått hjerneslag anslag anslå oppslagstavle oppslagsbok tordenslag utslag piskeslag oppslagsord klokkeslag takslag innslag slagverk slagferdig
kjempe kamp fotballkamp kjempende kjempestor bekjempe kampsport landskamp valgkamp kjempegod kampvilje kjempegøy motstandskamp boksekamp bekjempelse utkjempe kjemper tvekamp kampkunst kampfly maktkamp kampvogn kampånd nærkamp femkamp
vinne vinner gevinst prisvinner overvinne vinnende gjenvinne gjenvinning vinning uovervinnelig hovedgevinst vinnerlag utvinne utvinning vinnersjanse
tape tap taper tapt fortapt tapsliste blodtap vekttap hukommelsestap inntektstap fortapelse
konkurrere konkurranse konkurrent konkurransedyktig konkurransedeltaker skikonkurranse sangkonkurranse
trene trening trener treningsklær styrketrening treningssenter treningsstudio treningsdrakt fotballtrener treningsøkt utrent treningsleir fotballtrening treningssko
prøve prøvelse prøvetid prøverom utprøving prøving etterprøve generalprøve utprøve prøvekjøre blodprøve prøvende uprøvd styrkeprøve prøvekanin prøverør norskprøve båtførerprøve ildprøve smaksprøve synsprøve
bruke bruk brukbar bruker brukt ubrukt ubrukelig forbruk forbruker bruksanvisning misbruk landbruk skogbruk misbruke bruktbutikk brukernavn bruktbil bruksting forbruke jordbruk gjenbruk strømforbruk gårdsbruk brukskunst alkoholmisbruk brukervennlig språkbruk forbrukerråd energiforbruk forbruksvare gjenbrukbar
trenge trengsel trang gjennomtrenge påtrengende inntrengende trenges inntrenger trengende trangsynt trangbodd inntrenging fortrenge gjennomtrengende
hvile hvilepuls hviletid uthvilt hvilested hvilehjem hvileløs hviledag uthvile middagshvil
puste pust pustende utpust innpust pusterom pustepause andpusten pustebesvær pusterør
ånd ånde åndelig åndedrag åndenød åndedrett innånde kampånd utånde innånding åndsverk åndeløs åndssvak åndsfravær
lukt lukte luktfri luktesans vellukt luktende illeluktende velluktende matlukt
smake smak smaksprøve smakfull smakebit smaksløs smakløs velsmakende smaksans bismak smakssans velsmak ettersmak smakstilsetning avsmak musikksmak
lov lovlig ulovlig lovgiver lovgivning grunnlov lovverk lovbrudd lovforslag lovlydig straffelov lovbryter ulovlighet grunnlovsdag naturlov lovløs lovfeste lovbok tyngdelov lovord lovprise
love forlove forlovet løfte forlovelse lovende lovord løfterik forlovede lovprise forlovelsesring
skylde skyld skyldig uskyldig beskylde uskyld skyldfølelse unnskylde unnskyldning beskyldning uskyldighet medskyldig takknemlighetsskyld skyldspørsmål skyldner
straffe straff straffbar straffesak dødsstraff straffri straffelov straffespark fengselsstraff straffarbeid straffet ustraffet strafferett straffedømt pengestraff
politi politimann politibil politistasjon politihund politikvinne politisjef politibetjent politikontroll politiaksjon politivakt politifolk politiuniform trafikkpoliti politiavhør politiskilt
politikk politiker politisk innenrikspolitikk utenrikspolitikk skolepolitikk klimapolitikk partipolitikk lokalpolitikk toppolitiker upolitisk rikspolitikk
krig verdenskrig kriger krigsskip borgerkrig krigsfange krigersk krigsår krigstid krigsveteran krigsfilm bekrige førkrigstid etterkrigstid krigsinvalid krigserklæring krigsrop krigsseiler krigsforbrytelse krigsforbryter krigsminne krigsmuseum
fred fredelig fredspris fredsavtale tilfreds tilfredsstille verdensfred fredfull utilfreds fredsforhandling fredsprisvinner tilfredshet frede fredsbevarende fredet fredsmekling husfred
fri frihet befri fritid friluft befrielse frigjøre fritt fridag frimerke frivillig frigjøring frikjenne friluftsliv ufri frihetskamp fritak friidrett avgiftsfri ytringsfrihet frita frilans sukkerfri røykfri fribillett feilfri skattefri valgfri frimodig frihetskjemper feberfri frihandel fristed frostfri giftfri gjestfri helgefri kostnadsfri luktfri problemfri skyfri snøfri sorgfri straffri
ville vilje frivillig villig viljestyrke uvillig motvillig velvillig viljesterk uvilje viljeløs velvilje motvilje viljesvak lærevillig ufrivillig godvilje
skrue skrutrekker skru påskrudd avskrudd skruestikke skrunøkkel skrulokk
stein steinete steinhard steinalder edelstein steinkast brostein gråstein murstein steine steinhus steinhugger gravstein kampestein steinbrudd grunnstein steinrøys steinbit steinvegg steinkobbe steintrapp kalkstein hjørnestein byggestein sandstein steinbro steingulv steinrik takstein
jern jernbane jernbanestasjon smijern jernverk strykejern jernkjede brekkjern støpejern jernmalm jernteppe jernhard jernvarehandel jernalder håndjern stangjern skrapjern
jernbane jernbanestasjon jernbanevogn jernbanespor jernbanelinje jernbanebro jernbanetunnel jernbanestrekning jernbaneovergang jernbanenett
gull gullring gullmedalje gullsmed forgylle gylden gullfisk bladgull gullgruve gullgraver gullkjede potetgull gullmynt gullbryllup gullalder gullur gullhår forgylt
sølv sølvsmed sølvmedalje sølvbryllup sølvtøy sølvskje sølvfarget sølvring sølvmynt forsølve sølvpapir kvikksølv sølvgruve
brann brannmann brannbil brannfare brannstasjon brannfarlig skogbrann brannalarm brannslange brannvesen brannslukningsapparat brenne brannsår brannslukking brannfakkel brannsikker brannskade husbrann branntrapp brannvarsler brannøvelse brannmur
brenne brennende forbrenne forbrenning solbrent brensel brennevin brennbar brennmerke avbrenning brent utbrent brenneri brennesle brennglass brennmanet brennvarm avbrent nedbrent forbrent
røyk røyke røyker røykfri røykfull røykpipe røykvarsler røyking røykende røykelse røykforbud tobakksrøyk røykestopp ikke-røyker storrøyker sigarettrøyk røykepause røykfylt
nær nærhet nærme nærmest nærvær nærbilde nærliggende nærmere tilnærme tilnærming nærmiljø nærbutikk nærgående nærsynt nærkamp nærkontakt nærtagende unærmelig tilnærmet jordnær nærværende
fjern fjerne fjernsyn fjernkontroll fjerning fjernundervisning fjernvarme fjerntliggende fjernsynsprogram fjernsynsapparat fjernhet
under understreke undersøke undergrunn underlag underveis underdel nedenunder undertøy undertekst undervann undervannsbåt undervurdere underbukse underlegen undersøkelse undersått undertegne undergang underside underskudd underarm
over oversikt overfor overflate overalt overkropp overfall overnatte overfladisk overdrive overdel overfart overgang overlegen oversvømmelse overskudd overvekt overmorgen overbevise overvære overarm overdreven oversvømme overleppe overskyet
overraske overraskelse overraskende overrasket overraskelsesfest
ute ut uteliv utelys utendørs utside utestengt utover utenfor utenpå utemøbel utestenge utelukke utemøbler utekos utekafé uteservering utvendig utvide utvidelse ytre utenlands
inne inn innenfor innendørs innside inni innover innesko innvendig innestengt inneklima innebære innerst innerside inneklemt indre innerlig innemiljø
topp fjelltopp tretopp toppfart topplue toppmøte toppform toppsjef toppidrett toppunkt toppidrettsutøver toppe toppscorer toppkarakter hårtopp bakketopp topptur topphemmelig toppolitiker
bunn bunnløs bunnfall havbunn bunnlinje sjøbunn skogbunn bunnfryse bunnsolid flaskebunn bunnplass grobunn sandbunn
grunn grunnlag bakgrunn grunnlov begrunne begrunnelse grunnleggende grunnvann undergrunn grunnlegge avgrunn grunnskole grunnstein grunnløs grunnlagt grunnstoff grunne grunneier grunnlønn grunnlovsdag forgrunn grunnfag grunntanke grunnregel velbegrunnet bakgrunnsbilde ubegrunnet bakgrunnslyd grunnlegger
bak bakgrunn bakside bakover baktanke bakhode bakdel bakgård bakfra bakvendt baklengs bakhjul baksete bakdør bakende bakhånd baklykt bakgate bakhold bakrus bakvei bakspeil baklomme bakrom bakben baktung bakfull
bake baker bakeri bakverk baking hjemmebakt bakepulver nybakt bakst baksten nybakte bakeovn brødbaking julebakst bakerovn
steke stekeovn stekepanne steik stek stekt stekeplate svinestek stekespade ovnsstekt gjennomstekt stekeos nystekt lammestek
ovn stekeovn vedovn mikrobølgeovn ovnsstekt varmeovn bakerovn ovnsplate bakeovn kakkelovn masovn ovnsdør smelteovn oljeovn
kasse kassalapp postkasse kasserer kassere søppelkasse kassett fuglekasse sandkasse trekasse flyttekasse kassedame ølkasse verktøykasse sparekasse sykekasse kasseapparat
kniv lommekniv brødkniv smørkniv knivstikk knivblad ostekniv kjøkkenkniv knivskarp skjærekniv knivstikke jaktkniv tollekniv
skjære skjærefjøl skår innskjæring utskjæring oppskåret skjæring treskjæring treskjærer skjærekniv avskjære gjennomskjære beskjære
skarp skarphet skarpsindig skjerpe knivskarp skjerpet uskarp skarpskytter skjerpelse
klippe klipp hårklipp utklipp klipping gressklipper klippekort avklipp nyklipt sauklipping utklippsbok klipper
fange fanget fangst fengsel fengsle fangenskap fangevokter fengslende krigsfange fengselsstraff fiskefangst innfange oppfange fengselsbetjent innfanging fangehull
stjele stjålen bestjele stjålet frastjele
gjemme gjemsel gjemmested gjemt bortgjemt gjemmeplass gjemmelek
hemmelig hemmelighet hemmelighetsfull hemmeligholde topphemmelig yrkeshemmelighet hemmeligstemplet
rik rikdom rikelig berike rike tallrik berikelse kongerike rikfolk rikmann himmelrike fargerik lærerik keiserrike folkerik idérik steinrik innholdsrik berikende rikholdig kunnskapsrik løfterik minnerik solrik
rike kongerike rikspolitikk riksvei keiserrike riksdag riksgrense riksavis riksløve himmelrike innenriks utenriks innenrikspolitikk utenrikspolitikk utenriksminister riksvåpen rikskringkasting rikstelefon frankrike øyrike
fattig fattigdom fattigslig fattigmann utfattig fattigfolk fattighus fattigkvarter
konge kongelig kongerike kongefamilie kongehus kongekrone kongedømme kongebolig eventyrkonge kongsgård kongeskip kongekrabbe kongeørn kongestol fjellkonge kongesønn vikingkonge kongetro kongepuddel
bygd bygdefolk hjembygd bygdedans bygdekvinnelag bygdemuseum fjellbygd bygdebok nabobygd bygdelag kystbygd bygdeungdom
natur naturlig naturvern naturligvis unaturlig natursti naturfag naturvitenskap naturkatastrofe naturlov naturgass naturfilm naturperle naturopplevelse naturområde naturkraft naturreservat overnaturlig naturressurs
kraft kraftig kraftverk kraftløs bærekraft arbeidskraft atomkraft tyngdekraft vannkraft vindkraft livskraft kjernekraft krafttak kjernekraftverk kraftanstrengelse naturkraft kraftuttrykk kraftpakke fossekraft kjøpekraft
kreft kreftsyk kreftsvulst brystkreft lungekreft kreftsykdom kreftforskning kreftpasient hudkreft kreftcelle kreftbehandling
ild ildfull ildsted ildflue peisild ildsjel ildfast ildrød ildslukker leirild ildprøve ildkule
gris grisunge griseri grise grisete villgris sparegris grisehus grisehale griseprat
hund hundehus hundehvalp hundeeier hundekobbel hundevakt politihund førerhund hundemat hundekjeks jakthund vakthund hundeslede hunderase hundespann gjeterhund hundebitt sledehund hundeutstilling hundelufting
katt kattunge katteøye katteaktig kattemat hannkatt villkatt kattepus huskatt kattemynte kattedyr kattepote kattehale kattevask
hest hesteløp hesterygg hestehale hestesko gyngehest hestekrefter hestehandler løpshest hestekjerre hestevogn fjordhest flodhest ridehest sjøhest hestehov arbeidshest hestepasser hestestall hesteskyss
sau saueull saueskinn sauebonde sauegjeter saueflokk sauekjøtt saueklipping sauehund sauebjelle
reinsdyr rein reindrift reinflokk reingjeter reinkjøtt villrein reinlav reinskinn tamrein
ull ullgenser ullsokk ullteppe ulltøy saueull ullklær ullen ullundertøy bomull ullgarn lammeull ullvarer ullvask bomullsskjorte ullstrømpe ullstoff ullbukse
strikke strikking strikketøy strikkepinne strikkegenser strikkejakke strikk strikkeoppskrift håndstrikket strikkelue nystrikket strikkeklubb strikkegarn
sy syerske symaskin søm sytråd påsydd synål sydame håndsydd tilsydd sysaker sybord nysydd sømløs
fryse frossen frysepunkt dypfryser fryser frost dypfryst dypfryse frysende nedfryse frostskade frostfri frostnatt frysepizza stivfrossen fryseboks gjennomfrossen tilfrosset bunnfryse
vokse vekst voksen vokst vekstvilkår voksende vekstsesong tilvekst oppvokst oppvekst voksesmerter fullvoksen utvokst utvekst voksenopplæring gjenvokst voksenliv vekstmulighet tilvokst plantevekst
gro grobunn gjengrodd groende nedgrodd grøde inngrodd grotid
plante plantasje planting husplante planteliv krydderplante hageplante potteplante plantevernmiddel grønnplante stueplante planteskole plantevern planteolje plantejord treplanting medisinplante plantevekst
frukt fruktsaft fruktbar fruktjuice frukthage frukttre tørrfrukt ufruktbar fruktsalat fruktbarhet befrukte fruktskål befruktning sitrusfrukt fruktkjøtt
grave grav gravstein begrave begravelse gravplass utgravning graving gravskrift gravemaskin gravlegge begravelsesbyrå utgraving gravhaug massegrav gravferd gravlund oppgravd
gravid graviditet graviditetstest høygravid
jord jordbær jordskjelv jordbruk jordklode jordklump jorde underjordisk jordnær jordkule jordisk jordskred jordmor jordeple overjordisk jordlapp jordras jordnøtt plantejord jordaktig matjord sandjord
skade skadet skadedyr skadelig skadefro skadeskutt brannskade hodeskade beskadige skadelidende uskadd uskadelig miljøskade miljøskadelig frostskade skadefryd skadeerstatning ryggskade kneskade hjerneskade materialskade helseskadelig skadeverk
såre sår såret sårbar brannsår sårende sårbarhet liggesår magesår usårlig skuddsår kuttsår sårbandasje skrubbsår
blod blodig blodprøve blodtrykk blodgiver blodtype blodåre blodbad blodtap blodtørstig blodrød blodsukker blodpropp blodoverføring blodmangel kaldblodig neseblod blodsprut varmblodig blodforgiftning menneskeblod blodsugende blodgruppe hjerteblod blodbank
nese neseblod nesebor nesetipp neseblødning neserygg neseving nesespray nesedråper nesegrus nesevis neshorn nesehår potetnese
munn munnfull munnhule munnspill munnhell munnvik munnvann elvemunning munnkurv munne muntlig munning munnharpe munnhuggeri smilemunn munnbind munnhugges
finger fingeravtrykk ringfinger fingre lillefinger pekefinger fingernegl fingerbøl fingerferdighet langfinger fingertupp fingerspiss fingermaling fingerring fingerferdig
rygg ryggrad ryggsekk ryggskade ryggsmerte stolrygg hesterygg ryggsvømming bokrygg ryggmerke ryggvondt fjellrygg ryggstø ryggmarg ryggmassasje ryggdekning ryggtavle neserygg
sekk ryggsekk skolesekk søppelsekk potetsekk sekkeløp sekkepipe papirsekk melsekk plastsekk sekkestol sandsekk
veske håndveske skulderveske reiseveske veskenapper lommeveske plastveske vesketyv skoleveske dameveske bæreveske
pakke innpakning innpakket pakkepost matpakke nedpakket julepakke gavepakke pakkhus pakking oppakning innpakningspapir pakketur utpakning utpakking sigarettpakke pakkeliste ompakking kraftpakke
kart verdenskart landkart kartlegge veikart turkart bykart kartblad kartbok sjøkart kartleser kartlegging norgeskart kartkunnskap orienteringskart værkart skattekart
nysgjerrig nysgjerrighet nysgjerrigper
rolig ro uro urolig berolige roe beroligende sinnsro nattero uroe urostifter arbeidsro
trygg trygghet utrygg trygge trygd betrygge betryggende trygdekontor barnetrygd alderstrygd utrygghet trygdeytelse folketrygd uføretrygd
sikker sikkerhet usikker sikre forsikre forsikring sikring sikkerhetsbelte sikkerhetsvakt usikkerhet reiseforsikring bilforsikring forsikringsselskap selvsikker sikkerhetskontroll livsforsikring sikkerhetsnål trafikksikkerhet helseforsikring sikkerhetskopi sikkerhetsrådet sikkerlig brannsikker
ærlig ærlighet uærlig ære ærekrenkelse uærlighet ærefull ærgjerrig ærbødig æresgjest beære æresord æresborger ærbødighet æresdoktor æresrunde æresbevisning
lyve løgn løgner løgnaktig løgnhistorie løgnhals nødløgn løgndetektor livsløgn
tro troende trofast troverdig troskap utro utrolig vantro overtro overtroisk betro trolig trosbekjennelse tiltro troverdighet mistro utroskap betrodd gudstro barnetro lettroende utroverdig mistroisk
venstre venstrehendt venstresving venstreside venstrehånd venstreorientert venstreparti
kirke kirkelig kirketårn kirkegård stavkirke kirkeklokke kirkegjenger domkirke kirkekor statskirke kirkekunst kirkebryllup kirkekaffe kirkebenk kirkemusikk trekirke
museum museumsguide kunstmuseum friluftsmuseum museumsbesøk museumsvokter skipsmuseum museumsgjenstand folkemuseum bygdemuseum krigsmuseum
bibliotek bibliotekar skolebibliotek folkebibliotek bibliotekskort bibliotekbok barnebibliotek universitetsbibliotek
hotell hotellrom hotellgjest hotelleier hotellseng hotellfrokost høyfjellshotell luksushotell turisthotell hotellresepsjon hotellkjede
restaurant restauranteier restaurantbesøk restaurantsjef fiskerestaurant hotellrestaurant restaurantkjede pizzarestaurant
servere servitør servering serveringssted servitrise selvservering uteservering servise
frokost frokostbord frokostblanding hotellfrokost frokostpause skolefrokost frokosttid frokostrom frokostegg
bank bankkort bankkonto banksjef bankboks bankmann bankinnskudd bankran bankansatt nettbank sparebank banklån blodbank bankbok bankvirksomhet bankraner matbank
spare sparepenger sparebank sparegris sparsommelig sparebøsse sparekonto sparing sparsommelighet energisparing innsparing sparsom besparelse strømsparing plassbesparende
trapp trappetrinn trappeoppgang rulletrapp trappegang trappehus branntrapp steintrapp nedtrapping kjellertrapp opptrapping vindeltrapp trappevask trappeløp hovedtrapp
vegg vegglampe fjellvegg yttervegg innervegg skillevegg veggmaleri husvegg steinvegg veggfast veggklokke veggur kjellervegg klatrevegg veggfarge veggavis veggpryd hyttevegg veggteppe
tak takstein taklampe taktekker taknedløp takvindu glasstak soltak stråtak takrenne takterrasse taklekkasje torvtak hustak taksperre takås taklys biltak
gulv dansegulv gulvteppe gulvklut gulvvask gulvvarme gulvflate tregulv gulvplass parkettgulv steingulv gulvbord kjøkkengulv gulvlampe gulvplanke gulvbelegg teppegulv
lampe leselampe taklampe lampett lampeskjerm bordlampe nattlampe vegglampe parafinlampe gulvlampe sparelampe signallampe
speil speilbilde speile speilegg speilglass bakspeil avspeile sidespeil gjenspeile speilvendt lommespeil gjenspeiling speilblank
teppe gulvteppe ullteppe sengeteppe jernteppe veggteppe bønneteppe filleteppe snøteppe teppelagt sceneteppe lappeteppe teppegulv
kopiere kopi kopimaskin kopist kopiering fotokopi sikkerhetskopi lyskopi piratkopi kopierer piratkopiering
informere informasjon informativ informant informasjonskontor turistinformasjon informatikk informasjonsteknologi uinformert informasjonsmøte velinformert
organisere organisasjon organisator omorganisere organisering organisatorisk hjelpeorganisasjon uorganisert velorganisert interesseorganisasjon
interesse interessert interessant interessere uinteressant uinteressert interesseorganisasjon fritidsinteresse interesseløs musikkinteressert fotballinteressert egeninteresse særinteresse
diskutere diskusjon diskutabel udiskutabel diskusjonsgruppe diskusjonsprogram
plan planlegge planlegging timeplan planmessig arbeidsplan tidsplan byplan planløs reguleringsplan ferieplan handlingsplan planløsning reiseplan byplanlegger byplanlegging læreplan flytteplan lasteplan
problem problemfri problematisk problemstilling problemløsning rusproblem alkoholproblem samlivsproblem hovedproblem problembarn helseproblem miljøproblem søvnproblem
løse løsning oppløse oppløsning løs problemløsning utløse forløsning løsne løslate uløst løselig oppløselig løsrive løsepenger uløselig løslatelse avløse avløsning avløser løssluppen forløse løsrivelse løsgjøre
mulig mulighet umulig muligens umulighet muliggjøre valgmulighet umuliggjøre jobbmulighet
nødvendig nødvendighet unødvendig nødvendigvis nød nødhjelp nødsituasjon nødutgang nødlanding nødsfall nødt nødnummer nødlidende nødbrems nødrop livsnødvendig nødlande bolignød nødtilfelle nødløgn nødstilt nødssignal
farvel velferd vel velstand velvære velstående velfortjent velgjørenhet velutviklet velgjører velkledd velskapt velstelt velmenende velvillig vellykket velsmakende velorganisert
selv selvfølgelig selvstendig selvsagt selvforsvar selvbetjening selvmord selvtillit selvbilde selvisk selvsikker selvopptatt selvportrett selvhjelp selvstendighet selvbevisst selvfølge selvgod selvangivelse selvlaget selvlysende selvbiografi selvbestemmelse selvskading selvrespekt selvstyre selvkritikk selvforståelse
tjene tjener tjeneste fortjeneste tjenestepike fortjene betjene betjening betjent sosialtjeneste helsetjeneste militærtjeneste tjenestemann fortjent velfortjent tjenestefolk gudstjeneste tjenestereise ubetjent inntjening selvbetjening gjentjeneste etterretningstjeneste tjenlig utjenlig vennetjeneste
gud guddommelig gudstjeneste gudinne gudstro avgud gudelig gudløs gudfar guddom gudmor gudbarn gudfryktig gudshus havgud
djevel djevelsk djevelskap djevelunge
engel engleaktig skytsengel englevinge juleengel englebarn engleskare englekor
spøk spøke spøkelse spøkefull spøkefugl spøkeri spøkelseshistorie spøkelseshus aprilspøk spøkelsesaktig spøkelsesby spøkelsesskip
troll trolldom trollmann trollkjerring trollbinde fjelltroll havtroll trolle trollunge trollskog trollkvinne trollbundet trollpakk trollstav skogstroll
sann sannhet usann sannsynlig sannsynligvis sannsynlighet usannsynlig usannhet sannferdig sannsiger sanndrøm sannelig sannsynliggjøre
klar klarhet klare forklare forklaring uklar avklare klargjøre forklarlig uforklarlig soleklar klarne avklaring klarsynt klarsignal uklarhet forklarende stjerneklar avklart krystallklar årsaksforklaring klarering klarere gifteklar
vanskelig vanskelighet vanskeliggjøre vanskelighetsgrad vanskeligstilt
vane vanlig uvanlig vanligvis uvane spisevaner vanemessig vant uvant vanesak vanedannende reisevant vanedyr vanemenneske
mene mening meningsfull meningsløs meningsmåling meningsfelle meningsutveksling velmenende meningsforskjell velment ment
minne minnes minnesmerke minnerik påminne påminnelse minnekort minnedag minneverdig barndomsminne minnelig uminnelig minnebok fortidsminne minnetale reiseminne krigsminne minnegave kulturminne barneminne
glemme glemsom glemsk forglemmegei uforglemmelig glemt forglemmelse glemsel uglemt forglemme glemsomhet gjenglemt bortglemt
huske huskelapp hukommelse huskeliste hukommelsestap husketavle korttidshukommelse huskeregel hukommelsestrening huskestue
kysse kyss kyssende kyssing avskjedskyss håndkyss godnattkyss
klem klemme klemmende fastklemt klemt bamseklem papirklemme beklemt inneklemt beklemmende tidsklemme
forsiktig forsiktighet uforsiktig uforsiktighet forsiktighetsregel
oppmerksom oppmerksomhet uoppmerksom uoppmerksomhet
merke merkelig merkelapp frimerke bemerke merkbar bemerkning umerkelig bokmerke varemerke bemerkelsesverdig merket merkverdig kjennemerke merkedag umerket merking merkevare minnesmerke merkepenn blåmerke firmamerke landemerke
modig motløs overmot overmodig mismodig frimodig livsmot modighet hovmodig motløshet sørgmodig tålmodig utålmodig tålmodighet utålmodighet hovmod mismot vemodig
tålmodig tåle tålelig utålelig tålmodighet utålmodig utålmodighet tålsom tålegrense
streng strenghet
snill snillhet snillisme dumsnill
slem slemming storeslem
klok klokskap uklok klokhet uklokskap
dum dumhet dumme dumsnill dumrian dumdristig dumming fordumme kjempedum stokkdum dumskap
flink flinkhet flinkis kjempeflink
lat lathet latmannsliv latsabb latskap
fart fartsgrense sjøfart romfart fartøy luftfart skipsfart fartsmåler fartsbot toppfart lynfart fartsfylt utfart fartsdump himmelfart fartskontroll overfart
ferge bilferge romferge fergeleie fergestrekning fergemann danskeferge fergekø fergeforbindelse fergekai passasjerferge fergebillett
last lastebil laste lastebåt lasteskip nedlasting belaste belastning lastebilsjåfør lastebiltransport nedlaste overbelaste lasterom overbelastning opplasting lasteplan tømmerlast belastende
vogn barnevogn hestevogn togvogn vogntog campingvogn sovevogn jernbanevogn spisevogn handlevogn vognkort trillevogn vognmann rustvogn dukkevogn kampvogn likvogn godsvogn
hjul hjulspor bakhjul framhjul reservehjul forhjul hjulkapsel vannhjul pariserhjul hjulbent hjuldamper tannhjul hjulskift
bro hengebro brostein brobygger landgangsbro gangbro jernbanebro trebro brohode brokar brolegge klaffebro steinbro broforbindelse
torg torghandel torgdag torgbod fisketorg torgplass torgselger torgpris stortorg
stasjon stasjonær jernbanestasjon politistasjon bensinstasjon stasjonsmester togstasjon busstasjon stasjonsby stasjonere romstasjon radiostasjon værstasjon t-banestasjon brannstasjon helsestasjon stasjonsbygning endestasjon
park parkere parkering parkeringsplass nasjonalpark dyrepark parkeringsbot bypark lekepark parkeringshus fornøyelsespark parkbenk parkvakt parkeringsforbud slottspark vannpark skulpturpark parkeringsautomat feilparkering feilparkert
strand strandtur badestrand sandstrand strande strandet strandkant strandlinje strandliv strandpromenade strandhogg strandhytte strandstol steinstrand
sand sandstrand sandslott sandkasse sandpapir sandbunn sandkake sandete sandjord sandstein sandstorm sandkorn sandsekk sandgul
øy halvøy øyboer øygruppe øyrike øyhopping øysamfunn småøy øyrekke
foss fosse fossefall fossekall fossekraft fossestryk
damp dampe dampbåt dampmaskin damplokomotiv dampskip fordampe vanndamp dampende fordampning dampveivals dampkoke dampkoker
giftig rottegift forgifte forgiftning matforgiftning giftslange motgift giftfri giftstoff
lydig ulydig adlyde ulydighet lovlydig
opp oppe oppover
ned nede nedover nedenfor
fram framover framtid framgang
frem fremover fremtid fremgang
minutt minuttviser
fersk ferskvann ferskhet
perfekt perfeksjon perfeksjonere perfeksjonist
`;
window.LANGS.nb.lemmas = `
være: er var vært
ha: har hadde hatt
jeg: meg
du: deg
han: ham
hun: henne
vi: oss
de: dem
gå: går gikk gått
komme: kommer kom kommet
ta: tar tok tatt
se: ser sett
gi: gir gav ga gitt
få: får fikk fått
si: sier sa sagt
gjøre: gjør gjorde gjort
kunne: kan
ville: vil
skulle: skal
måtte: må
barn: barna barnet
liten: lite lille små
god: godt gode
`;
