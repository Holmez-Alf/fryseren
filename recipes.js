'use strict';

/* ------------------------------------------------------------------
   Innebygd oppskriftssamling. Alle oppskrifter er for ca. 4 porsjoner.
   uses: hvilke typer fra fryseren retten bruker (se CATEGORIES i app.js)
   img:  søkeord for bilde av retten på Wikipedia (engelsk)
------------------------------------------------------------------- */

const RECIPES = [
  // ---------- Kjøttdeig ----------
  {
    id: 'bolognese', name: 'Spaghetti bolognese', emoji: '🍝', time: '40 min', uses: ['kjottdeig', 'gronnsaker'],
    desc: 'Klassisk kjøttsaus med tomat, gulrot og urter over spaghetti.', img: 'Spaghetti bolognese',
    ingredients: ['400 g kjøttdeig', '1 løk', '2 fedd hvitløk', '1 gulrot', '1 boks hakkede tomater', '2 ss tomatpuré', '1 ts oregano', '400 g spaghetti', 'Salt, pepper og revet parmesan'],
    steps: ['Finhakk løk, hvitløk og gulrot.', 'Brun kjøttdeigen i en varm gryte, tilsett grønnsakene og stek et par minutter.', 'Rør inn tomatpuré, hakkede tomater og oregano. La småkoke i 20 minutter.', 'Kok spaghetti etter anvisning på pakken.', 'Smak til sausen med salt og pepper, og server med parmesan.'],
  },
  {
    id: 'lasagne', name: 'Lasagne', emoji: '🧀', time: '1 t 15 min', uses: ['kjottdeig'],
    desc: 'Lag på lag med kjøttsaus, hvit saus og ost – gratinert i ovnen.', img: 'Lasagna',
    ingredients: ['500 g kjøttdeig', '1 løk', '1 boks hakkede tomater', '2 ss tomatpuré', '9 lasagneplater', '50 g smør', '4 ss hvetemel', '6 dl melk', '2 dl revet ost', 'Salt, pepper og muskat'],
    steps: ['Brun kjøttdeig og hakket løk. Tilsett tomater og tomatpuré, og la småkoke i 15 minutter.', 'Smelt smør, rør inn mel og spe med melk til en jevn hvit saus. Smak til med salt, pepper og muskat.', 'Legg kjøttsaus, plater og hvit saus lagvis i en ildfast form. Avslutt med hvit saus.', 'Strø over ost og stek midt i ovnen på 200 °C i ca. 40 minutter.', 'La lasagnen hvile i 10 minutter før servering.'],
  },
  {
    id: 'taco', name: 'Fredagstaco', emoji: '🌮', time: '25 min', uses: ['kjottdeig', 'kylling'],
    desc: 'Krydret kjøttdeig med tortillalefser og friskt tilbehør.', img: 'Taco',
    ingredients: ['400 g kjøttdeig (eller kylling)', '1 pose tacokrydder', '8 tortillalefser', '1 isbergsalat', '2 tomater', '1 agurk', '1 boks mais', 'Revet ost, rømme og salsa'],
    steps: ['Brun kjøttet i en panne.', 'Tilsett tacokrydder og vann etter anvisning, og la det småkoke i 5 minutter.', 'Kutt salat, tomat og agurk i små biter.', 'Varm lefsene og sett alt på bordet, så kan alle bygge sin egen taco.'],
  },
  {
    id: 'kjottkaker', name: 'Kjøttkaker i brun saus', emoji: '🥔', time: '50 min', uses: ['kjottdeig'],
    desc: 'Hjemmelagde kjøttkaker med brun saus, poteter og ertestuing.', img: 'Kjøttkaker',
    ingredients: ['500 g kjøttdeig', '1 ts salt', '1 egg', '2 ss potetmel', '2 dl melk', '½ ts pepper og litt muskat', '40 g smør', '3 ss hvetemel', '5 dl kraft', 'Poteter og erter til servering'],
    steps: ['Bland kjøttdeig og salt til farsen blir seig. Rør inn egg, potetmel, krydder og melk litt etter litt.', 'Form kakene og brun dem i smør i en panne. Legg dem i en gryte.', 'Lag brun saus: brun mel i smør, spe med kraft og kok til den tykner.', 'Hell sausen over kjøttkakene og la dem trekke i 15 minutter.', 'Server med kokte poteter og ertestuing.'],
  },
  {
    id: 'chili', name: 'Chili con carne', emoji: '🌶️', time: '45 min', uses: ['kjottdeig', 'storfe'],
    desc: 'Krydret gryte med kjøtt, bønner og tomat – god dagen derpå også.', img: 'Chili con carne',
    ingredients: ['500 g kjøttdeig', '1 løk', '2 fedd hvitløk', '1 rød paprika', '1 boks hakkede tomater', '1 boks kidneybønner', '2 ts chilipulver', '2 ts spisskummen', 'Ris og rømme til servering'],
    steps: ['Brun kjøttdeigen sammen med hakket løk, hvitløk og paprika.', 'Tilsett krydderne og stek i ett minutt.', 'Hell i tomater og skylte bønner. La småkoke i 25 minutter.', 'Smak til med salt og server med ris og rømme.'],
  },
  {
    id: 'hamburger', name: 'Hjemmelagde burgere', emoji: '🍔', time: '30 min', uses: ['kjottdeig', 'brod'],
    desc: 'Saftige burgere med ost, løk og dressing i brød.', img: 'Hamburger',
    ingredients: ['600 g kjøttdeig', 'Salt og pepper', '4 hamburgerbrød', '4 skiver cheddar', '1 rødløk', 'Salat og tomat', 'Dressing etter smak'],
    steps: ['Del kjøttdeigen i fire og form flate burgere. Krydre godt med salt og pepper.', 'Stek burgerne i en varm panne i 3–4 minutter per side. Legg på ost det siste minuttet.', 'Rist brødene lett.', 'Bygg burgerne med salat, tomat, løk og dressing.'],
  },
  {
    id: 'kjottdeigform', name: 'Kjøttdeigform med potetmos', emoji: '🥧', time: '50 min', uses: ['kjottdeig', 'gronnsaker'],
    desc: 'Kjøttsaus med grønnsaker under et lokk av gratinert potetmos.', img: 'Shepherd\'s pie',
    ingredients: ['500 g kjøttdeig', '1 løk', '2 gulrøtter', '2 dl frosne erter', '2 ss tomatpuré', '2 dl kraft', '1 kg poteter', '1 dl melk', '30 g smør', 'Revet ost'],
    steps: ['Kok potetene møre og mos dem med melk og smør. Smak til med salt.', 'Brun kjøttdeig med hakket løk og gulrot. Rør inn tomatpuré, kraft og erter, og la det koke i 10 minutter.', 'Ha kjøttsausen i en ildfast form og fordel potetmosen over.', 'Strø over ost og gratiner på 220 °C i 20 minutter.'],
  },

  // ---------- Storfe ----------
  {
    id: 'biff', name: 'Biff med stekte poteter', emoji: '🥩', time: '35 min', uses: ['storfe'],
    desc: 'Stekt biff med bearnaise, ovnspoteter og grønnsaker.', img: 'Steak',
    ingredients: ['4 biffer (ca. 600 g)', '1 kg småpoteter', '2 ss olivenolje', 'Salt og pepper', 'Smør til steking', 'Bearnaisesaus', 'Brokkoli eller aspargesbønner'],
    steps: ['Ta biffene ut av kjøleskapet en halvtime før steking.', 'Del potetene, vend dem i olje og salt, og bak dem på 220 °C i 25–30 minutter.', 'Stek biffene i smør i en godt varm panne, 2–3 minutter per side. Krydre med salt og pepper.', 'La kjøttet hvile i 5 minutter før servering med poteter, grønnsaker og bearnaise.'],
  },
  {
    id: 'lapskaus', name: 'Lapskaus', emoji: '🍲', time: '1 t 30 min', uses: ['storfe', 'svin', 'polser', 'rester'],
    desc: 'Tradisjonell, mettende gryte med kjøtt, poteter og rotgrønnsaker.', img: 'Labskaus',
    ingredients: ['600 g storfekjøtt (eller restekjøtt)', '1 løk', '1 kg poteter', '3 gulrøtter', '¼ kålrot', '1 liter vann eller kraft', '2 laurbærblad', 'Salt og pepper', 'Flatbrød til servering'],
    steps: ['Skjær kjøttet i terninger og brun det i en gryte.', 'Tilsett vann, løk og laurbærblad, og la det koke i ca. 45 minutter.', 'Skrell og skjær poteter og grønnsaker i terninger og ha dem i gryta.', 'Kok videre i 30 minutter til potetene begynner å gå i oppløsning.', 'Smak til med salt og pepper og server med flatbrød.'],
  },
  {
    id: 'stroganoff', name: 'Biffstroganoff', emoji: '🍛', time: '30 min', uses: ['storfe', 'polser'],
    desc: 'Strimlet biff i kremet paprikasaus med sopp, servert med ris.', img: 'Beef Stroganoff',
    ingredients: ['500 g storfekjøtt i strimler', '1 løk', '250 g sjampinjong', '1 ss paprikapulver', '2 dl matfløte', '1 dl rømme', '1 ss tomatpuré', 'Ris til servering'],
    steps: ['Brun kjøttstrimlene raskt i en varm panne og ta dem ut.', 'Stek løk og sopp i samme panne.', 'Rør inn paprika og tomatpuré, og tilsett fløte og rømme.', 'Ha kjøttet tilbake, varm opp uten å koke og smak til med salt og pepper.', 'Server med ris.'],
  },
  {
    id: 'biffwok', name: 'Wok med biff og grønnsaker', emoji: '🥢', time: '20 min', uses: ['storfe', 'gronnsaker'],
    desc: 'Rask wok med biffstrimler, sprø grønnsaker og soyasaus.', img: 'Stir frying',
    ingredients: ['400 g storfekjøtt i tynne strimler', '1 pose wokgrønnsaker', '2 fedd hvitløk', '1 bit ingefær', '3 ss soyasaus', '1 ss østerssaus', 'Nudler eller ris'],
    steps: ['Kok nudler eller ris.', 'Stek kjøttet raskt i en godt varm wok og ta det ut.', 'Stek grønnsakene med hvitløk og ingefær i 3–4 minutter.', 'Ha kjøttet tilbake, tilsett sausene og vend alt sammen. Server straks.'],
  },

  // ---------- Svin ----------
  {
    id: 'svinefilet', name: 'Svinefilet med fløtesaus', emoji: '🐖', time: '40 min', uses: ['svin'],
    desc: 'Mør svinefilet med soppsaus, poteter og grønt.', img: 'Pork tenderloin',
    ingredients: ['600 g svinefilet', 'Salt og pepper', 'Smør', '200 g sopp', '3 dl matfløte', '1 ts soya', 'Poteter og grønnsaker'],
    steps: ['Brun svinefileten på alle sider i smør. Krydre med salt og pepper.', 'Stek videre i ovnen på 160 °C til kjernetemperaturen er 65 °C, ca. 20 minutter.', 'Stek soppen i pannen, tilsett fløte og soya, og la sausen koke litt inn.', 'Skjær kjøttet i skiver og server med saus, poteter og grønnsaker.'],
  },
  {
    id: 'koteletter', name: 'Svinekoteletter med eplesaus', emoji: '🍎', time: '30 min', uses: ['svin'],
    desc: 'Stekte koteletter med søtlig, varm eplesaus.', img: 'Pork chop',
    ingredients: ['4 svinekoteletter', 'Salt og pepper', '2 epler', '1 løk', '1 dl eplemost eller vann', '1 dl fløte', 'Poteter til servering'],
    steps: ['Krydre kotelettene og stek dem i 3–4 minutter per side. Hold dem varme.', 'Stek eplebåter og løk i samme panne til de er myke.', 'Tilsett eplemost og fløte, og la sausen koke litt inn.', 'Server kotelettene med eplesausen og kokte poteter.'],
  },
  {
    id: 'pulledpork', name: 'Pulled pork i brød', emoji: '🥪', time: '4 t (mest i ovnen)', uses: ['svin', 'brod'],
    desc: 'Langtidsstekt svinenakke som trekkes fra hverandre, med coleslaw.', img: 'Pulled pork',
    ingredients: ['1,5 kg svinenakke', '2 ss paprikapulver', '1 ss brunt sukker', '1 ts salt', '2 dl barbecuesaus', 'Hamburgerbrød', 'Coleslaw'],
    steps: ['Gni inn kjøttet med paprika, sukker og salt.', 'Legg det i en form med lokk og stek på 140 °C i ca. 4 timer, til det er helt mørt.', 'Riv kjøttet fra hverandre med to gafler og bland inn barbecuesaus.', 'Server i brød med coleslaw.'],
  },

  // ---------- Lam ----------
  {
    id: 'farikal', name: 'Fårikål', emoji: '🥬', time: '2 t', uses: ['lam'],
    desc: 'Nasjonalretten: lam og kål kokt mørt med hel pepper.', img: 'Fårikål',
    ingredients: ['1,5 kg fårikålkjøtt av lam', '1,5 kg hodekål', '2 ts salt', '1 ss hel sort pepper', '3 dl vann', 'Poteter til servering'],
    steps: ['Del kålen i båter.', 'Legg kjøtt og kål lagvis i en gryte, med salt og pepper mellom lagene.', 'Hell på vann og kok under lokk på svak varme i ca. 1,5–2 timer, til kjøttet er mørt.', 'Server med kokte poteter.'],
  },
  {
    id: 'lammegryte', name: 'Lammegryte med rotgrønnsaker', emoji: '🍖', time: '1 t 30 min', uses: ['lam', 'gronnsaker'],
    desc: 'Varmende gryte med lam, rosmarin og rotgrønnsaker.', img: 'Lamb stew',
    ingredients: ['800 g lammekjøtt i terninger', '1 løk', '3 gulrøtter', '½ sellerirot', '2 fedd hvitløk', '1 ss tomatpuré', '5 dl kraft', 'Rosmarin, salt og pepper'],
    steps: ['Brun kjøttet i omganger og legg det i en gryte.', 'Stek løk og hvitløk, rør inn tomatpuré og tilsett kraft og rosmarin.', 'La det småkoke under lokk i 45 minutter.', 'Tilsett grønnsakene i terninger og kok videre i 30 minutter. Smak til.'],
  },
  {
    id: 'lammekoteletter', name: 'Lammekoteletter med hvitløk', emoji: '🧄', time: '25 min', uses: ['lam'],
    desc: 'Raske koteletter med hvitløk og rosmarin, servert med potetsalat.', img: 'Lamb and mutton',
    ingredients: ['8 lammekoteletter', '2 fedd hvitløk', 'Fersk rosmarin', 'Olivenolje', 'Salt og pepper', 'Potetsalat eller ovnspoteter'],
    steps: ['Mariner kotelettene i olje, knust hvitløk og rosmarin i 15 minutter.', 'Stek i en varm panne i 2–3 minutter per side.', 'Krydre med salt og pepper og la dem hvile litt.', 'Server med potetsalat eller ovnspoteter.'],
  },

  // ---------- Kylling ----------
  {
    id: 'tikka', name: 'Kylling tikka masala', emoji: '🍛', time: '40 min', uses: ['kylling'],
    desc: 'Mild indisk kyllinggryte i kremet tomatsaus med ris.', img: 'Chicken tikka masala',
    ingredients: ['600 g kyllingfilet', '1 løk', '2 fedd hvitløk', '1 bit ingefær', '2 ss tikka masala-krydder', '1 boks hakkede tomater', '2 dl matfløte', 'Ris og naanbrød'],
    steps: ['Skjær kyllingen i biter og brun den i en panne.', 'Tilsett hakket løk, hvitløk og ingefær, og stek videre.', 'Rør inn krydder, tomater og fløte. La det småkoke i 15 minutter.', 'Server med ris og naanbrød.'],
  },
  {
    id: 'ovnskylling', name: 'Ovnsbakt kylling med grønnsaker', emoji: '🍗', time: '50 min', uses: ['kylling', 'gronnsaker'],
    desc: 'Alt i én form: kylling, poteter og grønnsaker med urter.', img: 'Roast chicken',
    ingredients: ['8 kyllinglår eller 4 kyllingfileter', '800 g poteter', '2 gulrøtter', '1 rødløk', '1 squash', '3 ss olivenolje', 'Timian, salt og pepper'],
    steps: ['Kutt poteter og grønnsaker i biter og legg dem i en langpanne.', 'Legg kyllingen oppå, drypp med olje og krydre godt.', 'Stek på 200 °C i 40–45 minutter, til kyllingen er gjennomstekt.', 'Server rett fra formen.'],
  },
  {
    id: 'kyllingwok', name: 'Kyllingwok med cashewnøtter', emoji: '🥢', time: '20 min', uses: ['kylling', 'gronnsaker'],
    desc: 'Sprø grønnsaker, kylling og nøtter i søt-salt saus.', img: 'Cashew chicken',
    ingredients: ['500 g kyllingfilet', '1 pose wokgrønnsaker', '1 dl cashewnøtter', '3 ss soyasaus', '1 ss søt chilisaus', '1 ts maizena', 'Ris eller nudler'],
    steps: ['Skjær kyllingen i strimler og stek den i en varm wok.', 'Tilsett grønnsakene og stek i 3–4 minutter.', 'Rør maizena ut i soya, chilisaus og litt vann, og hell det over.', 'Vend inn cashewnøttene og server med ris.'],
  },
  {
    id: 'kyllingsuppe', name: 'Kyllingsuppe', emoji: '🥣', time: '40 min', uses: ['kylling', 'gronnsaker'],
    desc: 'God, varmende suppe med kylling, grønnsaker og pasta.', img: 'Chicken soup',
    ingredients: ['400 g kylling', '1 løk', '2 gulrøtter', '2 stangselleri', '1,5 liter kyllingkraft', '1 dl småpasta', 'Persille, salt og pepper'],
    steps: ['Kok opp kraften med kyllingen i og la den trekke i 15 minutter. Ta ut og riv kjøttet i biter.', 'Ha grønnsakene i terninger i kraften og kok i 10 minutter.', 'Tilsett pastaen og kok til den er mør.', 'Ha kyllingen tilbake og smak til med salt, pepper og persille.'],
  },
  {
    id: 'fajitas', name: 'Kyllingfajitas', emoji: '🫑', time: '25 min', uses: ['kylling', 'gronnsaker'],
    desc: 'Krydrede kyllingstrimler med paprika og løk i varme lefser.', img: 'Fajita',
    ingredients: ['500 g kyllingfilet', '2 paprika', '1 rødløk', '1 pose fajitakrydder', '8 tortillalefser', 'Rømme, guacamole og salsa'],
    steps: ['Skjær kylling, paprika og løk i strimler.', 'Stek kyllingen i en varm panne, tilsett grønnsakene og krydderet.', 'Stek til kyllingen er gjennomstekt og grønnsakene møre.', 'Server i varme lefser med rømme, guacamole og salsa.'],
  },
  {
    id: 'kyllingpasta', name: 'Kremet kyllingpasta', emoji: '🍝', time: '25 min', uses: ['kylling', 'gronnsaker'],
    desc: 'Pasta med kylling, spinat og soltørket tomat i fløtesaus.', img: 'Penne alla vodka',
    ingredients: ['400 g kyllingfilet', '400 g pasta', '2 fedd hvitløk', '3 dl matfløte', '1 dl revet parmesan', '2 never spinat', '6 soltørkede tomater'],
    steps: ['Kok pastaen.', 'Stek kyllingbiter gyldne, tilsett hvitløk og hakkede soltørkede tomater.', 'Hell i fløten og la det koke opp. Rør inn parmesan og spinat.', 'Vend pastaen inn i sausen og server.'],
  },

  // ---------- Vilt ----------
  {
    id: 'viltgryte', name: 'Viltgryte', emoji: '🦌', time: '1 t 30 min', uses: ['vilt'],
    desc: 'Mørkokt viltkjøtt i fyldig saus med einebær og sopp, servert med tyttebær.', img: 'Game stew',
    ingredients: ['800 g viltkjøtt i terninger', '200 g sopp', '1 løk', '6 knuste einebær', '2 dl fløte', '3 dl viltkraft', '1 skive brunost', 'Tyttebær og poteter'],
    steps: ['Brun kjøttet i omganger og legg det i en gryte.', 'Stek løk og sopp, og ha dem i gryta sammen med kraft og einebær.', 'La det småkoke under lokk i ca. 1 time, til kjøttet er mørt.', 'Rør inn fløte og brunost, og smak til.', 'Server med poteter og tyttebær.'],
  },
  {
    id: 'viltkarbonader', name: 'Viltkarbonader med løk', emoji: '🧅', time: '30 min', uses: ['vilt', 'kjottdeig'],
    desc: 'Karbonader av viltdeig med stekt løk og brun saus.', img: 'Salisbury steak',
    ingredients: ['500 g viltdeig eller kjøttdeig', '1 ts salt', '½ ts pepper', '2 løk', 'Smør', '3 dl brun saus', 'Poteter og tyttebær'],
    steps: ['Bland deigen med salt og pepper, og form fire karbonader.', 'Stek løken i smør til den er myk og gyllen. Ta den ut.', 'Stek karbonadene i 3–4 minutter per side.', 'Server med stekt løk, brun saus, poteter og tyttebær.'],
  },
  {
    id: 'finnbiff', name: 'Finnbiff', emoji: '🫐', time: '30 min', uses: ['vilt'],
    desc: 'Tynt skåret reinsdyrkjøtt i kremet saus med sopp og tyttebær.', img: 'Sautéed reindeer',
    ingredients: ['500 g finnbiff (frossen)', '200 g sopp', '1 løk', '3 dl fløte', '1 skive brunost', '6 einebær', 'Potetmos og tyttebær'],
    steps: ['Stek det frosne kjøttet i smør til det er brunt.', 'Tilsett løk og sopp og stek videre.', 'Hell i fløte, einebær og brunost, og la det småkoke i 10 minutter.', 'Server med potetmos og tyttebær.'],
  },

  // ---------- Pølser og bacon ----------
  {
    id: 'polsegryte', name: 'Pølsegryte', emoji: '🌭', time: '25 min', uses: ['polser', 'gronnsaker'],
    desc: 'Rask hverdagsgryte med pølser, paprika og tomat.', img: 'Sausage casserole',
    ingredients: ['600 g pølser', '1 løk', '1 paprika', '1 boks hakkede tomater', '1 dl matfløte', '1 ts paprikapulver', 'Ris eller poteter'],
    steps: ['Skjær pølsene i skiver og brun dem i en panne.', 'Tilsett hakket løk og paprika, og stek et par minutter.', 'Hell i tomater, fløte og krydder. La det småkoke i 10 minutter.', 'Server med ris eller poteter.'],
  },
  {
    id: 'carbonara', name: 'Pasta carbonara', emoji: '🥓', time: '20 min', uses: ['polser'],
    desc: 'Spaghetti med sprøstekt bacon, egg og parmesan.', img: 'Carbonara',
    ingredients: ['400 g spaghetti', '200 g bacon', '3 eggeplommer og 1 helt egg', '1 dl revet parmesan', 'Grovmalt pepper'],
    steps: ['Kok spaghetti og ta vare på en kopp av kokevannet.', 'Stek bacon i biter sprøtt.', 'Visp egg og parmesan sammen.', 'Vend den varme pastaen med bacon og eggblandingen utenfor platen. Spe med litt kokevann til sausen blir kremet.', 'Server med rikelig pepper.'],
  },

  // ---------- Hvit fisk ----------
  {
    id: 'fiskegrateng', name: 'Fiskegrateng', emoji: '🐟', time: '1 t', uses: ['mager-fisk'],
    desc: 'Gammeldags grateng med fisk, makaroni og hvit saus.', img: 'Fish gratin',
    ingredients: ['500 g torsk eller sei', '150 g makaroni', '50 g smør', '5 ss hvetemel', '6 dl melk', '2 egg', 'Muskat, salt og pepper', 'Strøkavring og revet ost'],
    steps: ['Kok makaronien og skjær fisken i biter.', 'Lag hvit saus av smør, mel og melk. Avkjøl litt og rør inn eggene. Smak til.', 'Bland fisk, makaroni og saus i en smurt ildfast form.', 'Strø over strøkavring og ost, og stek på 200 °C i ca. 40 minutter.'],
  },
  {
    id: 'torskbacon', name: 'Ovnsbakt torsk med bacon', emoji: '🥓', time: '30 min', uses: ['mager-fisk', 'polser'],
    desc: 'Torsk med sprø bacon, ertepuré og smørdampede poteter.', img: 'Baked cod',
    ingredients: ['600 g torskefilet', '100 g bacon', '4 dl frosne erter', '1 dl fløte', 'Poteter', 'Smør, salt og pepper'],
    steps: ['Legg fisken i en smurt form og krydre med salt og pepper.', 'Bak på 200 °C i 12–15 minutter.', 'Stek baconet sprøtt.', 'Kok ertene, mos dem med fløte og smak til.', 'Server fisken med bacon, ertepuré og poteter.'],
  },
  {
    id: 'fiskesuppe', name: 'Bergensk fiskesuppe', emoji: '🥣', time: '40 min', uses: ['mager-fisk', 'fet-fisk', 'skalldyr', 'gronnsaker'],
    desc: 'Kremet suppe med fisk, rotgrønnsaker og gjerne reker.', img: 'Fish soup bouillabaisse',
    ingredients: ['400 g hvit fisk (gjerne litt laks)', '200 g reker (valgfritt)', '1 purre', '2 gulrøtter', '¼ sellerirot', '1 liter fiskekraft', '3 dl fløte', 'Litt eddik og sukker', 'Gressløk'],
    steps: ['Skjær grønnsakene i fine strimler.', 'Kok opp kraften med grønnsakene i og kok i 5 minutter.', 'Tilsett fløte og smak til med salt, eddik og sukker.', 'Legg i fiskebiter og la dem trekke i 5 minutter uten å koke.', 'Tilsett reker til slutt og pynt med gressløk.'],
  },
  {
    id: 'fisketaco', name: 'Fisketaco', emoji: '🌮', time: '25 min', uses: ['mager-fisk'],
    desc: 'Sprø fisk i små lefser med kålsalat og limedressing.', img: 'Fish taco',
    ingredients: ['500 g torsk eller sei', '1 dl hvetemel', '1 ts paprika', '8 små tortillalefser', '¼ rødkål', '1 lime', '1 dl rømme', 'Koriander'],
    steps: ['Skjær fisken i biter, vend dem i mel med paprika og salt.', 'Stek fisken gyllen i olje.', 'Strimle kålen og vend med limesaft og salt.', 'Rør rømme med lime. Server alt i varme lefser med koriander.'],
  },
  {
    id: 'plukkfisk', name: 'Plukkfisk', emoji: '🥔', time: '35 min', uses: ['mager-fisk'],
    desc: 'Kremet stuing av fisk og poteter – husmannskost på sitt beste.', img: 'Fish pie',
    ingredients: ['500 g torsk eller sei', '600 g poteter', '50 g smør', '3 ss hvetemel', '5 dl melk', 'Salt, pepper og gressløk', 'Sprøstekt bacon og flatbrød'],
    steps: ['Kok potetene og fisken hver for seg, og skjær dem i biter.', 'Lag en hvit saus av smør, mel og melk.', 'Vend fisk og poteter forsiktig inn i sausen. Smak til.', 'Server med bacon, gressløk og flatbrød.'],
  },
  {
    id: 'fiskekaker', name: 'Fiskekaker med løk og grønnsaker', emoji: '🐠', time: '25 min', uses: ['mager-fisk'],
    desc: 'Stekte fiskekaker med løk, gulrøtter og poteter.', img: 'Fishcake',
    ingredients: ['8 fiskekaker eller fiskeburgere', '2 løk', '3 gulrøtter', 'Poteter', 'Smør', 'Remulade eller hvit saus'],
    steps: ['Kok poteter og gulrøtter.', 'Skjær løken i ringer og stek den myk i smør.', 'Stek fiskekakene gylne på begge sider.', 'Server med løk, grønnsaker, poteter og remulade.'],
  },

  // ---------- Laks og fet fisk ----------
  {
    id: 'ovnslaks', name: 'Ovnsbakt laks med grønnsaker', emoji: '🍣', time: '30 min', uses: ['fet-fisk', 'gronnsaker'],
    desc: 'Laks og grønnsaker i langpanne med sitron og dill.', img: false,
    ingredients: ['600 g laksefilet', '600 g småpoteter', '1 brokkoli', '1 rødløk', '1 sitron', 'Olivenolje', 'Dill, salt og pepper'],
    steps: ['Del potetene, vend i olje og salt, og bak på 220 °C i 15 minutter.', 'Legg laks, brokkoli og løk i formen. Drypp med olje og krydre.', 'Bak i 12–15 minutter til laksen er akkurat gjennomstekt.', 'Server med sitronbåter og dill.'],
  },
  {
    id: 'teriyakilaks', name: 'Teriyakilaks med ris', emoji: '🍚', time: '25 min', uses: ['fet-fisk', 'gronnsaker'],
    desc: 'Laks glasert i søt soyasaus, med ris og sprø grønnsaker.', img: 'Teriyaki',
    ingredients: ['600 g laksefilet', '1 dl teriyakisaus', '1 ss sesamfrø', '3 dl ris', '1 pose sukkererter eller brokkoli', '2 vårløk'],
    steps: ['Kok risen.', 'Stek laksen i 2–3 minutter på hver side.', 'Hell teriyakisausen over og la den glasere laksen.', 'Damp grønnsakene og server alt med sesamfrø og vårløk.'],
  },
  {
    id: 'laksepasta', name: 'Pasta med laks og spinat', emoji: '🍝', time: '20 min', uses: ['fet-fisk'],
    desc: 'Rask pasta med laksebiter i sitron- og fløtesaus.', img: 'Pasta al salmone',
    ingredients: ['400 g laks', '400 g pasta', '3 dl matfløte', '1 sitron (skall og saft)', '2 never spinat', 'Salt og pepper'],
    steps: ['Kok pastaen.', 'Kok opp fløten med sitronskall og smak til.', 'Legg i laksebiter og la dem trekke i 4–5 minutter.', 'Vend inn spinat, sitronsaft og pasta. Server straks.'],
  },
  {
    id: 'makrell', name: 'Stekt makrell med rømme og poteter', emoji: '🐟', time: '25 min', uses: ['fet-fisk'],
    desc: 'Sprøstekt makrell med agurksalat, rømme og nypoteter.', img: 'Mackerel as food',
    ingredients: ['4 makrellfileter', 'Hvetemel, salt og pepper', 'Smør', '1 agurk', '1 dl eddik og sukker', 'Rømme', 'Poteter'],
    steps: ['Lag agurksalat: skjær agurken tynt og legg den i eddik, sukker og vann.', 'Vend fiskefiletene i krydret mel.', 'Stek makrellen i smør, 2–3 minutter på hver side.', 'Server med poteter, rømme og agurksalat.'],
  },

  // ---------- Skalldyr ----------
  {
    id: 'rekepasta', name: 'Rekepasta med hvitløk og chili', emoji: '🦐', time: '20 min', uses: ['skalldyr'],
    desc: 'Pasta med reker, hvitløk, chili og frisk persille.', img: 'Spaghetti with shrimp',
    ingredients: ['400 g reker eller scampi', '400 g spaghetti', '3 fedd hvitløk', '1 rød chili', '1 dl olivenolje', '1 sitron', 'Persille'],
    steps: ['Kok pastaen.', 'Varm olje med finhakket hvitløk og chili på middels varme.', 'Tilsett rekene og varm dem raskt.', 'Vend inn pasta, sitronsaft og persille. Server straks.'],
  },
  {
    id: 'scampi', name: 'Scampi i hvitløksmør', emoji: '🍤', time: '15 min', uses: ['skalldyr', 'brod'],
    desc: 'Scampi stekt i hvitløksmør, servert med godt brød.', img: 'Gambas al ajillo',
    ingredients: ['400 g scampi', '75 g smør', '4 fedd hvitløk', 'Chiliflak', 'Persille', 'Godt brød eller baguette'],
    steps: ['Smelt smøret med finhakket hvitløk og litt chili.', 'Tilsett scampien og stek i 2–3 minutter, til den er rosa.', 'Dryss over persille.', 'Server rett fra pannen med brød til å dyppe i smøret.'],
  },

  // ---------- Grønnsaker ----------
  {
    id: 'gronnsakssuppe', name: 'Grønnsakssuppe', emoji: '🥕', time: '35 min', uses: ['gronnsaker'],
    desc: 'Glatt, varmende suppe av grønnsaker du har i fryseren.', img: 'Vegetable soup',
    ingredients: ['800 g frosne eller ferske grønnsaker', '1 løk', '2 poteter', '1 liter grønnsakskraft', '1 dl fløte', 'Salt og pepper'],
    steps: ['Stek løken myk i en gryte.', 'Tilsett grønnsaker, poteter i terninger og kraft.', 'Kok i 20 minutter, til alt er mørt.', 'Kjør suppen glatt med en stavmikser, rør inn fløte og smak til.'],
  },
  {
    id: 'gronnsakswok', name: 'Vegetarwok med nudler', emoji: '🥦', time: '15 min', uses: ['gronnsaker'],
    desc: 'Superrask wok med grønnsaker, egg og nudler.', img: 'Lo mein',
    ingredients: ['1 pose wokgrønnsaker', '250 g nudler', '2 egg', '3 ss soyasaus', '1 ss sesamolje', 'Vårløk'],
    steps: ['Kok nudlene.', 'Stek grønnsakene i en varm wok i 3–4 minutter.', 'Skyv dem til siden og rør eggene raskt.', 'Vend inn nudler, soya og sesamolje. Pynt med vårløk.'],
  },

  // ---------- Bær og frukt ----------
  {
    id: 'smuldrepai', name: 'Bærpai med smuldredeig', emoji: '🥧', time: '40 min', uses: ['baer'],
    desc: 'Varme bær under sprø smuldredeig – perfekt med vaniljeis.', img: 'Crumble dessert',
    ingredients: ['500 g bær (frosne går fint)', '2 ss sukker', '1 ss potetmel', '100 g smør', '1,5 dl hvetemel', '1 dl havregryn', '1 dl sukker'],
    steps: ['Bland bærene med sukker og potetmel i en ildfast form.', 'Smuldre smør, mel, havregryn og sukker sammen.', 'Fordel smuldret over bærene.', 'Stek på 200 °C i ca. 25 minutter. Server lunken med is eller vaniljesaus.'],
  },
  {
    id: 'blabaerpannekaker', name: 'Pannekaker med blåbær', emoji: '🥞', time: '30 min', uses: ['baer'],
    desc: 'Tykke, luftige pannekaker med blåbær i røren.', img: 'Pancake',
    ingredients: ['3 dl hvetemel', '2 ts bakepulver', '1 ss sukker', '3 dl melk', '2 egg', '2 ss smeltet smør', '2 dl blåbær'],
    steps: ['Bland de tørre ingrediensene.', 'Visp inn melk, egg og smør til en tykk røre.', 'Vend forsiktig inn blåbærene.', 'Stek små pannekaker på middels varme til de er gylne på begge sider.'],
  },
  {
    id: 'smoothie', name: 'Bærsmoothie', emoji: '🥤', time: '5 min', uses: ['baer'],
    desc: 'Frisk smoothie av frosne bær, banan og yoghurt.', img: 'Smoothie',
    ingredients: ['3 dl frosne bær', '1 banan', '2 dl yoghurt naturell', '1 dl melk eller juice', 'Litt honning'],
    steps: ['Ha alt i en blender.', 'Kjør til smoothien er jevn.', 'Smak til med honning og server straks.'],
  },
  {
    id: 'isbaer', name: 'Is med varm bærsaus', emoji: '🍨', time: '10 min', uses: ['is', 'baer'],
    desc: 'Vaniljeis med rykende varm bærsaus – enkel dessert.', img: 'Sundae',
    ingredients: ['Vaniljeis', '3 dl bær', '2 ss sukker', '1 ts vaniljesukker', 'Litt sitronsaft'],
    steps: ['Kok opp bær, sukker og vaniljesukker i en kjele.', 'La det småkoke i 5 minutter og smak til med sitron.', 'Hell den varme sausen over is og server straks.'],
  },

  // ---------- Brød, bakst og rester ----------
  {
    id: 'armeriddere', name: 'Arme riddere', emoji: '🍞', time: '15 min', uses: ['brod', 'baer'],
    desc: 'Brødskiver stekt i eggedosis, med bær og sukker.', img: 'French toast',
    ingredients: ['8 skiver brød (gjerne litt tørt)', '2 egg', '2 dl melk', '1 ts kanel', 'Smør', 'Bær og sukker'],
    steps: ['Visp egg, melk og kanel.', 'Dypp brødskivene i blandingen.', 'Stek dem gylne i smør.', 'Server med bær og et dryss sukker.'],
  },
  {
    id: 'pizzatoast', name: 'Pizzatoast i ovnen', emoji: '🍕', time: '15 min', uses: ['brod', 'polser'],
    desc: 'Brødskiver med tomatsaus, skinke eller pølse og ost.', img: 'Pizza bread',
    ingredients: ['8 brødskiver', '1 dl tomatsaus', 'Skinke, pølse eller bacon', 'Revet ost', 'Oregano'],
    steps: ['Legg brødskivene på et brett med bakepapir.', 'Smør på tomatsaus og legg på pålegg og ost.', 'Strø over oregano.', 'Stek på 225 °C i 8–10 minutter.'],
  },
  {
    id: 'restewrap', name: 'Wraps med middagsrester', emoji: '🌯', time: '15 min', uses: ['rester', 'kylling', 'storfe'],
    desc: 'Gi restene nytt liv i lefser med salat og dressing.', img: 'Wrap (food)',
    ingredients: ['Middagsrester (kjøtt, kylling eller gryte)', '4 store tortillalefser', 'Salat og grønnsaker', 'Revet ost', 'Dressing eller rømme'],
    steps: ['Varm restene godt opp.', 'Fordel på lefsene sammen med salat, ost og dressing.', 'Rull stramt og stek gjerne kort i en tørr panne.', 'Del i to og server.'],
  },
];
