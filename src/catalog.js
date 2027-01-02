// Exercise catalogue: base movements with options (equipment, grip, width, position, bench angle, side, own variants).
// A chosen combination gives a name, a unit and the main / helping muscles. The same choice always gives the same
// name, so it shares its history. Combinations that match an exercise of the basic plan return that exercise's
// own name (ALIASES), so picking it keeps the old history.
// Muscle effects of options follow EMG / training studies, e.g.: incline bench → more front delts (Rodríguez-Ridao 2020),
// close grip → more triceps (Lehman 2005), underhand pulldown → more biceps (Lusk 2010), seated calf raise → soleus
// (Signorile 2002), overhead triceps → long head (Maeo 2022), seated leg curl → hamstrings in stretch (Maeo 2021).

/** option axes; values: [Polish label, English label] */
export const AXES = {
  eq: { pl: 'Sprzęt', en: 'Equipment', v: {
    bb: ['sztanga', 'barbell'], db: ['hantle', 'dumbbells'], ez: ['gryf łamany', 'EZ bar'], sm: ['Smith', 'Smith machine'],
    mc: ['maszyna', 'machine'], cb: ['wyciąg', 'cable'], kb: ['kettlebell', 'kettlebell'], bw: ['masa ciała', 'bodyweight'],
    bd: ['guma', 'band'], tb: ['T-gryf', 'T-bar'], hx: ['gryf heksagonalny', 'trap bar'], pl: ['talerz', 'plate'], as: ['maszyna ze wspomaganiem', 'assisted machine'] } },
  angle: { pl: 'Ławka', en: 'Bench', v: { flat: ['płasko', 'flat'], incline: ['skos dodatni', 'incline'], decline: ['skos ujemny', 'decline'] } },
  grip: { pl: 'Chwyt', en: 'Grip', v: { over: ['nachwyt', 'overhand'], under: ['podchwyt', 'underhand'], neutral: ['neutralny', 'neutral'], mixed: ['mieszany', 'mixed'], hook: ['hakowy', 'hook'] } },
  width: { pl: 'Rozstaw rąk', en: 'Grip width', v: { normal: ['normalnie', 'normal width'], wide: ['szeroko', 'wide'], close: ['wąsko', 'close'] } },
  stance: { pl: 'Rozstaw nóg', en: 'Stance', v: { normal: ['stopy normalnie', 'normal stance'], wide: ['stopy szeroko (sumo)', 'wide stance (sumo)'], narrow: ['stopy wąsko', 'narrow stance'] } },
  pos: { pl: 'Pozycja', en: 'Position', v: {
    stand: ['stojąc', 'standing'], seat: ['siedząc', 'seated'], lying: ['leżąc', 'lying'], kneel: ['klęcząc', 'kneeling'],
    bent: ['w opadzie', 'bent-over'], bench: ['z podparciem na ławce', 'bench-supported'], chest: ['z podparciem klatki', 'chest-supported'],
    incline: ['na ławce skośnej', 'on an incline bench'], preacher: ['na modlitewniku', 'preacher'], conc: ['łokieć na udzie', 'concentration'],
    hang: ['w zwisie', 'hanging'], captain: ['w podporze na poręczach', "captain's chair"], legpress: ['na suwnicy', 'on the leg press'],
    behind: ['za plecami (bayesian)', 'behind the body (Bayesian)'], ball: ['na piłce', 'on a stability ball'], overhead: ['ramiona w górze', 'arms overhead'], donkey: ['w opadzie (osioł)', 'donkey'], deg45: ['ławka 45°', '45° bench'], roman: ['bokiem na ławce rzymskiej', 'sideways on a Roman chair'], floor: ['siedząc na podłodze (Z-press)', 'seated on the floor (Z-press)'], sidelying: ['leżąc bokiem', 'side-lying'], deg90: ['ławka rzymska', 'Roman chair'] } },
  side: { pl: 'Strona', en: 'Side', v: { both: ['obustronnie', 'both sides'], one: ['jednostronnie', 'one side'] } },
}
export const GROUPS = [
  { k: 'chest', pl: 'Klatka', en: 'Chest' }, { k: 'back', pl: 'Plecy', en: 'Back' }, { k: 'shoulders', pl: 'Barki', en: 'Shoulders' },
  { k: 'biceps', pl: 'Biceps', en: 'Biceps' }, { k: 'triceps', pl: 'Triceps', en: 'Triceps' }, { k: 'forearms', pl: 'Przedramiona', en: 'Forearms' },
  { k: 'quads', pl: 'Uda – przód', en: 'Quads' }, { k: 'post', pl: 'Tył uda i pośladki', en: 'Hamstrings & glutes' },
  { k: 'calves', pl: 'Łydki', en: 'Calves' }, { k: 'core', pl: 'Brzuch', en: 'Core' }, { k: 'full', pl: 'Całe ciało', en: 'Full body' },
]

// base fields: id, g = group, pl / en = name, u = unit ('kg' | 'reps' | 's'), uq = unit per equipment,
// m / h = main / helping muscles, r = suggested rep range, o = options per axis (first = default),
// v = own variants [key, pl, en, effect?], x = effects 'axis:value' → { m: add main, h: add helping, d: main → helping },
// when = axis shown only for some equipment, how = [Polish, English] one-line technique cue,
// hw = cue for one option ('axis:value' or 'v:key' → [pl, en]); the first that matches the choice wins, else how
/** @type {any[]} */
export const BASES = [
  // ---------- chest ----------
  { id: 'bench-press', akaEn: 'bench, flat bench, BP, close-grip bench (CGBP)', aka: 'ławka, klata, wyciskanie leżąc', g: 'chest', pl: 'Wyciskanie na ławce', en: 'Bench press', m: ['chest'], h: ['upperchest', 'shoulders', 'triceps'], r: [6, 8],
    o: { eq: ['bb', 'db', 'sm'], angle: ['flat', 'incline', 'decline'], width: ['normal', 'wide', 'close'], grip: ['over', 'neutral', 'under'] }, when: { grip: ['bb', 'db'] },
    x: { 'width:close': { m: ['triceps'] }, 'grip:under': { m: ['upperchest'], h: ['biceps'] }, 'angle:incline': { m: ['upperchest'] } }, k: 'klata wąskim chwytem close grip triceps płaska skośna',
    hw: { 'width:close': ['Wąski chwyt (na szerokość barków), łokcie blisko tułowia, opuszczaj do dolnej części klatki.', 'Shoulder-width grip, elbows close to the body, lower to the lower chest.'], 'angle:incline': ['Łopatki ściągnięte, stopy na ziemi, opuszczaj do górnej części klatki.', 'Shoulder blades pinched, feet down, lower to the upper chest.'], 'angle:decline': ['Nogi zablokowane, łopatki ściągnięte, opuszczaj do dolnej krawędzi klatki.', 'Legs hooked, shoulder blades pinched, lower to the bottom of the chest.'] },
    how: ['Łopatki ściągnięte, stopy na ziemi, opuszczaj do dolnej części klatki.', 'Shoulder blades pinched, feet down, lower to the lower chest.'] },
  { id: 'chest-press', only: { 'eq:cb': { angle: ['flat', 'incline'] } }, akaEn: 'chest press machine, Hammer Strength press', aka: 'maszyna na klatę, hammer, wyciskanie na wyciągu', g: 'chest', pl: 'Wyciskanie przed siebie (chest press)', en: 'Chest press', m: ['chest'], h: ['upperchest', 'shoulders', 'triceps'], r: [8, 12], x: { 'angle:incline': { m: ['upperchest'] } },
    o: { eq: ['mc', 'cb'], angle: ['flat', 'incline', 'decline'], grip: ['over', 'neutral'], side: ['both', 'one'] }, k: 'hammer strength',
    how: ['Uchwyty na wysokości środka klatki, łokcie lekko pod kątem.', 'Handles at mid-chest, elbows slightly tucked.'] },
  { id: 'fly', akaEn: 'flyes, pec deck, cable crossover, butterfly', aka: 'brama, krzyżowanie linek, butterfly, motylek, pec deck', g: 'chest', pl: 'Rozpiętki', en: 'Fly', m: ['chest'], h: ['upperchest', 'shoulders'], r: [10, 15], x: { 'angle:incline': { m: ['upperchest'] } },
    o: { eq: ['db', 'cb', 'mc'], angle: ['flat', 'incline', 'decline'] }, when: { angle: ['db'] },
    v: [['mid', 'poziomo', 'straight across'], ['lowhigh', 'z dołu do góry', 'low to high', { m: ['upperchest'], d: ['chest'] }], ['highlow', 'z góry na dół', 'high to low']], vwhen: ['cb'], k: 'brama krzyżowanie linek butterfly pec deck crossover',
    hw: { 'v:lowhigh': ["Linki z dołu, prowadź ręce łukiem w górę do wysokości twarzy.", "Cables from low, arc the hands up to face height."], 'v:highlow': ["Linki z góry, prowadź ręce łukiem w dół przed biodra.", "Cables from high, arc the hands down in front of the hips."] },
    how: ['Łokcie lekko zgięte i nieruchome, ruch łukiem jak przy obejmowaniu.', 'Soft, fixed elbows; move in an arc like a hug.'] },
  { id: 'push-up', akaEn: 'press-ups, push-ups, diamond push-ups', aka: 'pompy, diamentowe (wąsko)', g: 'chest', pl: 'Pompki', en: 'Push-up', u: 'reps', m: ['chest'], h: ['upperchest', 'triceps', 'shoulders', 'abs'], r: [8, 20],
    o: { eq: ['bw', 'pl', 'bd'], width: ['normal', 'wide', 'close'] }, uq: { pl: 'kg' },
    v: [['floor', 'na podłodze', 'on the floor'], ['feetup', 'stopy wyżej', 'feet elevated', { m: ['upperchest'] }], ['handsup', 'ręce wyżej', 'hands elevated'], ['knees', 'na kolanach', 'from the knees'], ['archer', 'łucznicze', 'archer']],
    x: { 'width:close': { m: ['triceps'] } },
    hw: { 'v:archer': ['Szeroko, jedna ręka prosta w bok, opuszczaj się nad drugą dłoń.', 'Wide hands, one arm straight to the side, lower over the other hand.'], 'v:knees': ['Na kolanach, ciało prosto od kolan do głowy, klatka do podłogi.', 'On the knees, straight line from knees to head, chest to the floor.'], 'width:close': ['Dłonie pod klatką, łokcie blisko tułowia, ciało w jednej linii.', 'Hands under the chest, elbows close to the body, body in one line.'] },
    how: ['Ciało w jednej linii, klatka do podłogi, łokcie ok. 45° od tułowia.', 'Body in one line, chest to the floor, elbows about 45° out.'] },
  { id: 'dip', akaEn: 'dips, chest dips, parallel bar dips', aka: 'dipy, dipsy, poręcze', g: 'chest', pl: 'Pompki na poręczach', en: 'Dips', u: 'reps', m: ['chest', 'triceps'], h: ['shoulders'], r: [6, 12],
    o: { eq: ['bw', 'pl', 'as'] }, uq: { pl: 'kg', as: 'kg' }, assisted: ['as'],
    v: [['lean', 'pochylony (klatka)', 'leaning forward (chest)'], ['upright', 'wyprostowany (triceps)', 'upright (triceps)', { d: ['chest'] }]],
    hw: { 'v:upright': ['Tułów pionowo, łokcie do tyłu, zejdź do ok. 90° w łokciu.', 'Upright torso, elbows back, lower to about 90° at the elbow.'], 'v:lean': ['Tułów pochylony w przód, łokcie lekko na boki, zejdź do ok. 90° w łokciu.', 'Lean forward, elbows slightly out, lower to about 90° at the elbow.'] },
    how: ['Zejdź do ok. 90° w łokciu, barki z dala od uszu.', 'Lower to about 90° at the elbow, shoulders away from the ears.'] },
  { id: 'pullover', akaEn: 'DB pullover', aka: 'przenoszenie hantla za głowę', g: 'chest', pl: 'Przenoszenie ciężaru za głowę (pullover)', en: 'Pullover', m: ['chest', 'lats'], h: ['triceps'], r: [10, 12],
    o: { eq: ['db', 'cb', 'mc'] }, how: ['Ramiona prawie proste, opuszczaj ciężar za głowę do rozciągnięcia.', 'Arms almost straight, lower behind the head to a stretch.'] },
  { id: 'landmine-press', only: { 'side:both': { pos: ['stand'] } }, akaEn: 'landmine, angled press', aka: 'mina', g: 'chest', pl: 'Wyciskanie landmine', en: 'Landmine press', m: ['upperchest', 'shoulders'], h: ['chest', 'triceps', 'abs'], r: [8, 12],
    o: { eq: ['bb'], pos: ['stand', 'kneel'], side: ['one', 'both'] }, how: ['Koniec sztangi w rogu, wypychaj w górę i w przód.', 'Bar end in a corner, press up and forward.'] },
  { id: 'floor-press', akaEn: 'floor press', aka: 'wyciskanie z podłogi', g: 'chest', pl: 'Wyciskanie leżąc na podłodze', en: 'Floor press', m: ['chest', 'triceps'], h: ['shoulders'], r: [6, 10],
    o: { eq: ['bb', 'db', 'kb'] }, how: ['Łokcie dotykają podłogi, pauza i wypchnij.', 'Elbows touch the floor, pause, press.'] },

  // ---------- back ----------
  { id: 'pull-up', akaEn: 'pull-ups, chin-ups (underhand), weighted pull-ups', aka: 'drążek, chin-up (podchwytem)', g: 'back', pl: 'Podciąganie na drążku', en: 'Pull-up', u: 'reps', m: ['lats'], h: ['biceps', 'brachialis', 'upperback', 'forearms'], r: [5, 10],
    o: { eq: ['bw', 'pl', 'as', 'bd'], grip: ['over', 'under', 'neutral'], width: ['normal', 'wide', 'close'] }, uq: { pl: 'kg', as: 'kg' }, assisted: ['as'], k: 'chin-up podchwyt wspomaganie nauka podciągania negatywy',
    v: [['full', 'pełne', 'full'], ['neg', 'negatywy (powolne opuszczanie)', 'negatives (slow lowering)'], ['jump', 'z podskoku', 'jumping'], ['archer', 'łucznicze', 'archer'], ['ctb', 'klatka do drążka (chest-to-bar)', 'chest-to-bar', { h: ['reardelts'] }]], vwhen: ['bw', 'pl'],
    x: { 'grip:under': { m: ['biceps'] }, 'grip:neutral': { h: ['brachiorad'] } }, hw: { 'v:neg': ['Wskocz albo wejdź na podest, broda nad drążkiem – opuszczaj się powoli 3–5 s do prostych rąk. Etap nauki podciągania.', 'Jump or step up, chin over the bar – lower yourself slowly over 3–5 s to straight arms. A pull-up progression step.'], 'v:jump': ['Lekki podskok pomaga na dole, dalej podciągnij się sam i opuść powoli.', 'A small jump helps at the bottom, pull the rest yourself and lower slowly.'], 'v:archer': ['Szeroki chwyt, podciągaj się do jednej ręki, druga prawie prosta w bok.', 'Wide grip, pull towards one hand, the other arm almost straight to the side.'], 'v:ctb': ['Ciągnij wyżej niż broda – klatka dotyka drążka, łokcie mocno w dół.', 'Pull higher than the chin – chest touches the bar, elbows hard down.'], 'grip:under': ['Podchwyt na szerokość barków, z pełnego zwisu broda nad drążek.', 'Underhand at shoulder width, from a dead hang chin over the bar.'], 'eq:as': ['Kolana na podnóżku, z pełnego zwisu klatka do drążka. Mniej kg wspomagania = trudniej.', 'Knees on the pad, from a dead hang chest to the bar. Less assistance = harder.'], 'eq:bd': ['Guma pod stopą albo kolanem, z pełnego zwisu klatka do drążka.', 'Band under the foot or knee, from a dead hang chest to the bar.'] },
    how: ['Z pełnego zwisu, klatka do drążka, bez bujania.', 'From a dead hang, chest to the bar, no swinging.'] },
  { id: 'lat-pulldown', akaEn: 'lat pulldown, pulldowns, lats, kneeling pulldown', aka: 'wyciąg górny, ściąganie do klatki, ściąganie klęcząc', g: 'back', pl: 'Ściąganie drążka', en: 'Lat pulldown', m: ['lats'], h: ['biceps', 'brachialis', 'upperback', 'reardelts'], r: [8, 12],
    o: { eq: ['cb', 'mc'], grip: ['over', 'under', 'neutral'], width: ['wide', 'normal', 'close'], side: ['both', 'one'], pos: ['seat', 'kneel'] }, when: { pos: ['cb'] },
    x: { 'grip:under': { m: ['biceps'] }, 'grip:neutral': { h: ['brachiorad'] } }, hw: { 'side:one': ['Uchwyt jednorącz, łokieć w dół do boku, tułów bez skrętu.', 'One handle, elbow down to the side, no twisting.'], 'grip:under': ['Podchwyt na szerokość barków, drążek do górnej części klatki, łokcie w dół.', 'Underhand at shoulder width, bar to the upper chest, elbows down.'] },
    how: ['Drążek do górnej części klatki, łokcie w dół i do tułowia.', 'Bar to the upper chest, elbows down and in.'] },
  { id: 'bb-row', akaEn: 'barbell row, BB row, Pendlay row, Yates row', aka: 'wiosło, wiosłowanie sztangą', g: 'back', pl: 'Wiosłowanie sztangą w opadzie', en: 'Bent-over barbell row', m: ['upperback', 'lats'], h: ['biceps', 'brachialis', 'reardelts', 'lowerback', 'forearms'], r: [6, 10],
    o: { eq: ['bb', 'sm', 'ez'], grip: ['over', 'under'], width: ['normal', 'wide'] }, x: { 'width:wide': { m: ['reardelts'] } }, k: 'pendlay yates',
    v: [['bent', 'klasycznie', 'classic'], ['pendlay', 'z podłogi (Pendlay)', 'Pendlay'], ['yates', 'tułów wyżej (Yates)', 'Yates']],
    hw: { 'v:pendlay': ['Tułów prawie poziomo, każde powtórzenie startuje z podłogi, szarpnij do brzucha.', 'Torso nearly flat, every rep starts from the floor, row hard to the belly.'], 'v:yates': ['Tułów wyżej (ok. 70°), sztanga do pępka, łokcie blisko tułowia.', 'Torso higher (about 70°), bar to the navel, elbows close.'] },
    how: ['Tułów pochylony ok. 45°, plecy proste, sztanga do brzucha.', 'Torso at about 45°, flat back, bar to the belly.'] },
  { id: 'db-row', only: { 'pos:bench': { side: ['one'] } }, akaEn: 'one-arm row, DB row, Kroc row', aka: 'wiosło hantlem, kroc row', g: 'back', pl: 'Wiosłowanie hantlem', en: 'Dumbbell row', m: ['lats', 'upperback'], h: ['biceps', 'brachialis', 'reardelts'], r: [8, 12],
    o: { eq: ['db'], pos: ['bench', 'bent', 'chest'], side: ['one', 'both'] },
    hw: { 'pos:chest': ['Klatka na ławce skośnej, ciągnij łokcie do bioder.', 'Chest on an incline bench, drive the elbows to the hips.'], 'pos:bent': ['W opadzie, plecy proste, łokcie do bioder, na dole pełne rozciągnięcie.', 'Bent over, flat back, elbows to the hips, full stretch at the bottom.'] },
    how: ['Łokieć prowadź do biodra, na dole pełne rozciągnięcie.', 'Drive the elbow to the hip, full stretch at the bottom.'] },
  { id: 'cable-row', akaEn: 'seated row, low row, cable row', aka: 'linka do brzucha, wioślarz, wyciąg dolny', g: 'back', pl: 'Wiosłowanie na wyciągu dolnym', en: 'Seated cable row', m: ['upperback', 'lats'], h: ['biceps', 'brachialis', 'reardelts'], r: [8, 12],
    o: { eq: ['cb'], grip: ['neutral', 'over', 'under'], width: ['close', 'wide'], side: ['both', 'one'] },
    x: { 'width:wide': { m: ['reardelts'], d: ['lats'] }, 'width:close': { d: ['upperback'] }, 'grip:neutral': { h: ['brachiorad'] } },
    how: ['Tułów nieruchomy, ściągnij łopatki, uchwyt do brzucha.', 'Still torso, squeeze the shoulder blades, handle to the belly.'] },
  { id: 'tbar-row', akaEn: 'T-bar, chest-supported T-bar', aka: 'T-bar, wiosło T', g: 'back', pl: 'Wiosłowanie T-gryfem', en: 'T-bar row', m: ['upperback', 'lats'], h: ['biceps', 'brachialis', 'reardelts', 'lowerback'], r: [8, 12], x: { 'grip:neutral': { h: ['brachiorad'] } },
    o: { eq: ['tb'], pos: ['bent', 'chest'], grip: ['neutral', 'over'], width: ['close', 'wide'] },
    hw: { 'pos:chest': ['Klatka na poduszce, ciągnij uchwyty do brzucha, łopatki razem.', 'Chest on the pad, pull the handles to the belly, squeeze the shoulder blades.'] },
    how: ['Klatka nad sztangą, plecy proste, ciągnij do brzucha.', 'Chest over the bar, flat back, pull to the belly.'] },
  { id: 'machine-row', akaEn: 'Hammer Strength row, iso-lateral row, high row', aka: 'wioślarz na maszynie, T-bar na maszynie, hammer', g: 'back', pl: 'Wiosłowanie na maszynie', en: 'Machine row', m: ['upperback', 'lats'], h: ['biceps', 'brachialis', 'reardelts'], r: [8, 12], x: { 'grip:neutral': { h: ['brachiorad'] } },
    o: { eq: ['mc'], grip: ['neutral', 'over'], side: ['both', 'one'] }, v: [['mid', 'do brzucha', 'to the belly'], ['high', 'z góry (high row)', 'high row', { m: ['lats'], d: ['upperback'] }]],
    hw: { 'v:high': ['Ciągnij z góry w dół i do tyłu, łokcie do boków.', 'Pull down and back from above, elbows to the sides.'] },
    how: ['Klatka na oparciu, ciągnij łokcie do tyłu.', 'Chest on the pad, drive the elbows back.'] },
  { id: 'seal-row', akaEn: 'seal row, bench row', aka: 'seal row, wiosło leżąc', g: 'back', pl: 'Wiosłowanie leżąc na ławce (seal row)', en: 'Seal row', m: ['upperback', 'lats'], h: ['biceps', 'brachialis', 'reardelts'], r: [8, 10],
    o: { eq: ['bb', 'db'] }, how: ['Leżąc przodem na wysokiej ławce, ciągnij do ławki bez odrywania klatki.', 'Lying face down on a high bench, pull to the bench without lifting the chest.'] },
  { id: 'inverted-row', akaEn: 'Australian pull-ups, bodyweight row', aka: 'australijskie, wiosłowanie pod drążkiem', g: 'back', pl: 'Wiosłowanie australijskie', en: 'Inverted row', u: 'reps', m: ['upperback', 'lats'], h: ['biceps', 'brachialis', 'reardelts'], r: [8, 15], x: { 'grip:neutral': { h: ['brachiorad'] } },
    o: { eq: ['bw'], grip: ['over', 'under', 'neutral'] }, v: [['bar', 'pod drążkiem', 'under a bar'], ['rings', 'na kółkach lub taśmach (TRX)', 'on rings or straps (TRX)'], ['feetup', 'stopy wyżej', 'feet elevated']], k: 'trx kółka',
    hw: { 'v:rings': ['Kółka lub taśmy TRX, ciało proste, klatka do dłoni, na górze obróć kciuki na zewnątrz.', 'Rings or TRX straps, straight body, chest to the hands, turn the thumbs out at the top.'], 'v:feetup': ['Stopy na ławce, ciało w jednej linii, klatka do drążka – trudniej.', 'Feet on a bench, body in one line, chest to the bar – harder.'] }, how: ['Ciało proste pod drążkiem, klatka do drążka.', 'Straight body under the bar, chest to the bar.'] },
  { id: 'straight-arm', akaEn: 'lat prayer, straight-arm pushdown', aka: 'pullover na wyciągu', g: 'back', pl: 'Ściąganie prostymi rękami', en: 'Straight-arm pulldown', m: ['lats'], h: ['triceps'], r: [10, 15],
    o: { eq: ['cb'] }, v: [['bar', 'drążek', 'bar'], ['rope', 'lina', 'rope']],
    how: ['Ręce prawie proste, ściągaj łukiem do ud.', 'Arms almost straight, pull in an arc to the thighs.'] },
  { id: 'shrug', akaEn: 'shrugs, traps', aka: 'szrugsy, kaptury', g: 'back', pl: 'Unoszenie barków (szrugsy)', en: 'Shrug', m: ['traps'], h: ['neck', 'forearms'], r: [10, 15],
    o: { eq: ['bb', 'db', 'mc', 'sm', 'cb', 'hx'] }, how: ['Barki prosto w górę do uszu, pauza, bez kręcenia.', 'Shoulders straight up to the ears, pause, no rolling.'] },
  { id: 'face-pull', only: { 'eq:bd': { pos: ['stand', 'seat'] } }, akaEn: 'face pulls', aka: 'face pulle, lina do twarzy', g: 'back', pl: 'Przyciąganie liny do twarzy (face pull)', en: 'Face pull', m: ['reardelts'], h: ['rotator', 'upperback', 'traps'], r: [12, 15],
    o: { eq: ['cb', 'bd'], pos: ['stand', 'seat', 'kneel'] }, how: ['Lina do czoła, łokcie wysoko, na końcu kciuki do tyłu.', 'Rope to the forehead, elbows high, thumbs back at the end.'] },
  { id: 'reverse-fly', akaEn: 'reverse pec deck, rear delt fly', aka: 'odwrotny butterfly, tył barków', g: 'back', pl: 'Odwrotne rozpiętki', en: 'Reverse fly', m: ['reardelts'], h: ['upperback'], r: [12, 15],
    o: { eq: ['mc', 'db', 'cb'], pos: ['seat', 'bent', 'chest'] }, when: { pos: ['db', 'cb'] },
    how: ['Ręce prawie proste na wysokości barków, rozkładaj je szeroko do tyłu.', 'Arms almost straight at shoulder height, open them wide and back.'] },
  { id: 'back-extension', akaEn: 'hyperextensions, hypers, 45° back extension', aka: 'hiperekstensje, ławka rzymska, prostowniki', g: 'back', pl: 'Wyprosty tułowia (hiperekstensje)', en: 'Back extension', u: 'reps', m: ['lowerback', 'glutes'], h: ['hamstrings'], r: [10, 15],
    o: { eq: ['bw', 'pl', 'mc'], pos: ['deg45', 'deg90'] }, uq: { pl: 'kg', mc: 'kg' }, when: { pos: ['bw', 'pl'] },
    hw: { 'pos:deg90': ["Na ławce poziomej, zginaj w biodrach w dół i wracaj do linii prostej, bez przeprostu.", "On a flat (90°) bench, hinge down and come back to a straight line, no overextension."] },
    how: ['Zginaj w biodrach, wracaj do linii prostej, bez przeprostu.', 'Hinge at the hips, come back to a straight line, no overextension.'] },
  { id: 'good-morning', akaEn: 'good mornings', aka: 'dzień dobry', g: 'back', pl: 'Skłony ze sztangą na karku (good morning)', en: 'Good morning', m: ['hamstrings', 'lowerback'], h: ['glutes'], r: [8, 12],
    o: { eq: ['bb', 'sm'] }, how: ['Sztanga na plecach, kolana lekko ugięte, pochylaj w biodrach.', 'Bar on the back, soft knees, hinge at the hips.'] },
  { id: 'dead-hang', akaEn: 'hangs, bar hang', aka: 'wiszenie, zwis, nauka podciągania', g: 'back', pl: 'Zwis na drążku', en: 'Dead hang', u: 's', m: ['forearms'], h: ['lats', 'shoulders'], r: [20, 60],
    o: { eq: ['bw'], grip: ['over', 'under', 'neutral'] }, k: 'wiszenie nauka podciągania',
    v: [['two', 'oburącz', 'two hands'], ['one', 'jednorącz', 'one arm', { h: ['obliques'] }], ['active', 'aktywny (barki ściągnięte)', 'active (shoulders down)', { h: ['upperback'] }], ['towel', 'na ręcznikach', 'on towels']],
    hw: { 'v:one': ['Jedna ręka na drążku, druga luźno, barki aktywne – trzymaj bez obracania.', 'One hand on the bar, the other loose, active shoulder – hold without spinning.'], 'v:active': ['Ręce proste, łopatki ściągnięte w dół, ciało lekko uniesione – trzymaj.', 'Straight arms, shoulder blades pulled down, body slightly lifted – hold.'], 'v:towel': ['Dwa ręczniki przewieszone przez drążek, trzymaj je w dłoniach – mocny chwyt.', 'Two towels over the bar, hang holding them – hard grip.'] }, how: ['Pełny zwis, barki aktywne, oddychaj spokojnie.', 'Full hang, active shoulders, breathe calmly.'] },

  // ---------- shoulders ----------
  { id: 'ohp', only: { 'eq:mc': { pos: ['seat'] }, 'eq:bb': { side: ['both'] }, 'eq:sm': { pos: ['seat', 'stand'], side: ['both'] } }, akaEn: 'OHP, military press, shoulder press, strict press, Z-press', aka: 'żołnierskie, wyciskanie żołnierskie, military press, OHP, Z-press', g: 'shoulders', pl: 'Wyciskanie nad głowę', en: 'Overhead press', m: ['shoulders'], h: ['sidedelts', 'triceps', 'traps'], r: [6, 10],
    o: { eq: ['bb', 'db', 'sm', 'mc', 'kb'], pos: ['stand', 'seat', 'floor'], side: ['both', 'one'] }, x: { 'pos:stand': { h: ['abs'] } },
    hw: { 'pos:floor': ['Siedząc na podłodze z prostymi nogami, wyciskaj nad głowę bez odchylania.', 'Sitting on the floor with straight legs, press overhead without leaning back.'], 'eq:mc': ['Plecy przy oparciu, wyciskaj uchwyty nad głowę, bez blokowania łokci na siłę.', 'Back on the pad, press the handles overhead.'], 'eq:db': ['Brzuch napięty, hantle z wysokości barków prosto nad głowę.', 'Brace, dumbbells from shoulder height straight overhead.'], 'eq:kb': ['Brzuch napięty, kettlebell z barku prosto nad głowę, nadgarstek prosto.', 'Brace, kettlebell from the shoulder straight overhead, wrist straight.'] },
    how: ['Brzuch napięty, sztanga po linii twarzy, na górze głowa pod ciężarem.', 'Brace, bar past the face, head through at the top.'] },
  { id: 'arnold', akaEn: 'Arnolds', aka: 'arnoldki', g: 'shoulders', pl: 'Wyciskanie Arnolda (arnoldki)', en: 'Arnold press', m: ['shoulders'], h: ['sidedelts', 'triceps'], r: [8, 12],
    o: { eq: ['db'], pos: ['seat', 'stand'] }, how: ['Zaczynasz dłońmi do siebie, w trakcie obracasz na zewnątrz.', 'Start palms facing you, rotate out as you press.'] },
  { id: 'lateral-raise', only: { 'eq:mc': { pos: ['seat'] }, 'eq:cb': { pos: ['stand', 'seat'] }, 'eq:bd': { pos: ['stand'] } }, akaEn: 'laterals, side raises, side delt raise', aka: 'wznosy bokiem, boki barków', g: 'shoulders', pl: 'Unoszenie ramion bokiem', en: 'Lateral raise', m: ['sidedelts'], h: ['shoulders', 'traps'], r: [10, 15],
    o: { eq: ['db', 'cb', 'mc', 'bd'], pos: ['stand', 'seat', 'incline', 'lying'], side: ['both', 'one'] }, k: 'boki barków wznosy',
    hw: { 'eq:mc': ['Ramiona na poduszkach, unoś łokciami do wysokości barków.', 'Arms on the pads, raise with the elbows to shoulder height.'], 'pos:lying': ["Leżąc bokiem na ławce, unoś górną rękę z hantlem od biodra do pionu.", "Lying on your side on a bench, raise the top arm from the hip to vertical."], 'pos:incline': ["Oparty o ławkę skośną, unoś ramiona bokiem do wysokości barków, łokieć prowadzi.", "Leaning on an incline bench, raise the arms to the sides to shoulder height, elbow leads."] },
    how: ['Unoś do wysokości barków, łokieć prowadzi, bez machania.', 'Raise to shoulder height, elbow leads, no swinging.'] },
  { id: 'front-raise', only: { 'eq:bb': { side: ['both'] }, 'eq:pl': { side: ['both'] } }, akaEn: 'front raises, front delt raise', aka: 'wznosy w przód', g: 'shoulders', pl: 'Unoszenie ramion w przód', en: 'Front raise', m: ['shoulders'], h: ['upperchest', 'sidedelts'], r: [10, 15],
    o: { eq: ['db', 'bb', 'cb', 'pl'], side: ['both', 'one'] }, how: ['Do wysokości barków, ramię prawie proste, bez bujania tułowiem.', 'Up to shoulder height, arm almost straight, no swinging.'] },
  { id: 'upright-row', akaEn: 'upright rows', aka: 'wiosłowanie stojąc, sztanga pod brodę', g: 'shoulders', pl: 'Podciąganie wzdłuż tułowia', en: 'Upright row', m: ['sidedelts'], r: [10, 12],
    o: { eq: ['bb', 'ez', 'db', 'cb', 'sm'], width: ['wide', 'close'] }, x: { 'width:close': { m: ['traps'] } }, h: ['shoulders', 'traps', 'biceps'],
    hw: { 'width:close': ['Wąski chwyt, łokcie prowadzą, unoś do wysokości barków, nie wyżej.', 'Close grip, elbows lead, up to shoulder height, not higher.'] },
    how: ['Szeroki chwyt, łokcie do wysokości barków, nie wyżej.', 'Wide grip, elbows to shoulder height, not higher.'] },
  { id: 'pike-push-up', akaEn: 'pike push-ups, HSPU', aka: 'pompki pike, pompki w staniu na rękach', g: 'shoulders', pl: 'Pompki z biodrami w górze', en: 'Pike push-up', u: 'reps', m: ['shoulders'], h: ['sidedelts', 'triceps'], r: [6, 12],
    o: { eq: ['bw'] }, v: [['pike', 'pike', 'pike'], ['hspu', 'w staniu na rękach', 'handstand']],
    hw: { 'v:hspu': ["W staniu na rękach przy ścianie, głowa w dół do podłogi i wypchnij.", "Handstand against a wall, lower the head to the floor and press."] },
    how: ['Biodra wysoko, głowa schodzi przed dłonie.', 'Hips high, head goes down in front of the hands.'] },

  // ---------- biceps ----------
  { id: 'curl', only: { 'eq:bb': { pos: ['stand', 'preacher', 'chest'], side: ['both'], v: ['normal', 'drag'] }, 'eq:ez': { pos: ['stand', 'preacher', 'chest'], side: ['both'], v: ['normal', 'drag'] }, 'eq:db': { pos: ['stand', 'seat', 'incline', 'preacher', 'conc', 'chest'] }, 'eq:cb': { pos: ['stand', 'seat', 'preacher', 'behind', 'overhead'], v: ['normal', 'cross'] }, 'eq:mc': { pos: ['preacher', 'seat'] }, 'eq:kb': { pos: ['stand', 'seat', 'conc'] }, 'eq:bd': { pos: ['stand', 'seat'] } }, akaEn: 'curls, bicep curls, hammer curls, preacher curls, spider curls, Bayesian curls, Zottman', aka: 'biceps, młotki, modlitewnik, uginanie ze sztangą łamaną', g: 'biceps', pl: 'Uginanie ramion', en: 'Biceps curl', m: ['biceps'], h: ['brachialis', 'brachiorad'], r: [8, 12],
    o: { eq: ['db', 'bb', 'ez', 'cb', 'mc', 'kb', 'bd'], pos: ['stand', 'seat', 'incline', 'preacher', 'conc', 'behind', 'chest', 'overhead'], grip: ['under', 'neutral', 'over'], side: ['both', 'one'] },
    k: 'młotkowe hammer modlitewnik spider bayesian odwrotne reverse drag zottman',
    v: [['normal', 'klasycznie', 'classic'], ['drag', 'wzdłuż tułowia (drag)', 'drag curl'], ['zottman', 'Zottmana', 'Zottman', { m: ['brachiorad'], h: ['forearmext'] }], ['cross', 'w poprzek tułowia', 'cross-body']], vwhen: { eq: ['db', 'bb', 'ez', 'cb'], pos: ['stand', 'seat'] },
    x: { 'grip:neutral': { m: ['brachialis', 'brachiorad'] }, 'grip:over': { m: ['brachiorad', 'brachialis'], h: ['forearmext'], d: ['biceps'] } },
    hw: { 'pos:preacher': ['Ramiona płasko na modlitewniku, opuszczaj prawie do wyprostu, powoli.', 'Upper arms flat on the pad, lower almost straight, slowly.'], 'pos:conc': ['Łokieć oparty o wnętrze uda, uginaj do barku, powoli w dół.', 'Elbow against the inner thigh, curl to the shoulder, lower slowly.'], 'pos:incline': ['Leżąc na ławce skośnej, ręce zwisają w dół, łokcie nieruchomo.', 'On an incline bench, arms hang down, elbows still.'], 'pos:overhead': ['Ramiona w górze na wysokości barków, uginaj w stronę głowy.', 'Upper arms up at shoulder height, curl towards the head.'], 'pos:behind': ['Tyłem do wyciągu, łokieć lekko za tułowiem, uginaj bez wysuwania łokcia.', 'Back to the cable, elbow slightly behind the body, curl without moving it forward.'], 'pos:chest': ['Klatka na ławce skośnej, ramiona zwisają pionowo, uginaj bez bujania.', 'Chest on an incline bench, arms hang straight down, curl without swinging.'], 'v:drag': ['Sztanga sunie po tułowiu w górę, łokcie idą do tyłu.', 'Bar slides up the body, elbows go back.'], 'v:zottman': ['W górę podchwytem, na górze obróć dłonie w dół i opuszczaj nachwytem.', 'Up palms up, turn palms down at the top, lower overhand.'], 'v:cross': ['Hantel w poprzek tułowia do przeciwnego barku, łokieć przy boku.', 'Dumbbell across the body to the other shoulder, elbow at the side.'], 'grip:neutral': ['Chwyt młotkowy (kciuki w górę), łokcie przy tułowiu, pełny zakres.', 'Hammer grip (thumbs up), elbows at the sides, full range.'], 'grip:over': ['Nachwyt (dłonie w dół), łokcie przy tułowiu, ruch spokojny.', 'Overhand (palms down), elbows at the sides, controlled.'] },
    how: ['Łokcie przy tułowiu, pełny zakres, powoli w dół.', 'Elbows at the sides, full range, slow on the way down.'] },
  // ---------- triceps ----------
  { id: 'pushdown', akaEn: 'pushdowns, rope pushdown, tricep pressdown', aka: 'triceps na wyciągu, prostowanie na wyciągu, ściąganie linki w dół', g: 'triceps', pl: 'Prostowanie ramion w dół (pushdown)', en: 'Triceps pushdown', m: ['triceps'], r: [10, 12],
    o: { eq: ['cb', 'bd'], grip: ['over', 'under'], side: ['both', 'one'] }, v: [['rope', 'lina', 'rope'], ['bar', 'drążek', 'bar'], ['vbar', 'V-uchwyt', 'V-bar']], vwhen: ['cb'],
    hw: { 'grip:under': ["Podchwyt (dłonie w górę), łokcie przy bokach, prostuj do końca.", "Underhand (palms up), elbows at the sides, lock out fully."] },
    how: ['Łokcie przyklejone do boków, prostuj do końca.', 'Elbows pinned to the sides, lock out fully.'] },
  { id: 'overhead-ext', only: { 'eq:mc': { pos: ['seat'] }, 'eq:ez': { side: ['both'] } }, akaEn: 'overhead extension, French press, katana extension', aka: 'francuz nad głową', g: 'triceps', pl: 'Prostowanie ramion nad głową', en: 'Overhead triceps extension', m: ['triceps'], r: [10, 12],
    o: { eq: ['cb', 'db', 'ez', 'mc'], pos: ['stand', 'seat'], side: ['both', 'one'] }, v: [['rope', 'lina', 'rope'], ['bar', 'drążek', 'bar'], ['katana', 'w poprzek ciała (katana)', 'cross-body (katana)']], vwhen: ['cb'],
    hw: { 'v:katana': ["Bokiem do wyciągu, ręka w poprzek za głową, prostuj łokieć w bok i w górę.", "Side to the cable, arm across behind the head, extend the elbow up and out."] },
    how: ['Łokcie przy głowie, opuszczaj głęboko za głowę.', 'Elbows by the head, lower deep behind the head.'] },
  { id: 'skull-crusher', akaEn: 'skull crushers, lying triceps extension, LTE', aka: 'francuz, francuskie', g: 'triceps', pl: 'Wyciskanie francuskie', en: 'Skull crusher', m: ['triceps'], r: [8, 10],
    o: { eq: ['ez', 'bb', 'db', 'cb'], angle: ['flat', 'incline', 'decline'] }, how: ['Ramiona nieruchome, ciężar za głowę, wypchnij.', 'Upper arms still, weight behind the head, extend.'] },
  { id: 'kickback', akaEn: 'kickbacks', aka: 'kickback', g: 'triceps', pl: 'Prostowanie ramienia w opadzie tułowia (kickback)', en: 'Triceps kickback', m: ['triceps'], r: [10, 15],
    o: { eq: ['db', 'cb'], side: ['one', 'both'] }, how: ['Ramię równolegle do podłogi, prostuj tylko łokieć.', 'Upper arm parallel to the floor, extend only the elbow.'] },
  { id: 'dip-machine', akaEn: 'seated dip machine', aka: 'dipy na maszynie', g: 'triceps', pl: 'Prostowanie ramion na maszynie do dipów', en: 'Machine dip', m: ['triceps'], h: ['chest'], r: [8, 12],
    o: { eq: ['mc'] }, how: ['Siedząc, wypychaj uchwyty w dół do wyprostu.', 'Seated, press the handles down to lockout.'] },
  { id: 'jm-press', akaEn: 'JM press', aka: 'JM press', g: 'triceps', pl: 'Wyciskanie JM (JM press)', en: 'JM press', m: ['triceps'], h: ['chest'], r: [6, 10],
    o: { eq: ['bb', 'sm', 'ez'] }, how: ['Wąsko, sztanga schodzi w stronę brody, łokcie w przód.', 'Close grip, bar travels toward the chin, elbows forward.'] },

  // ---------- forearms ----------
  { id: 'wrist-curl', akaEn: 'wrist curls, reverse wrist curls', aka: 'nadgarstki', g: 'forearms', pl: 'Uginanie nadgarstków', en: 'Wrist curl', m: ['forearms'], r: [12, 20], x: { 'grip:over': { m: ['forearmext'], d: ['forearms'] } },
    o: { eq: ['bb', 'db', 'cb'], grip: ['under', 'over'] }, how: ['Przedramiona na ławce, ruch tylko w nadgarstku.', 'Forearms on a bench, move only the wrist.'] },
  { id: 'farmer', only: { 'eq:hx': { side: ['both'] } }, akaEn: "farmer's carry, farmer carries, suitcase carry", aka: 'farmerski, spacer farmera, suitcase carry (jednorącz)', g: 'forearms', pl: 'Spacer farmera', en: "Farmer's walk", m: ['forearms', 'traps'], h: ['abs', 'obliques', 'glutes'], r: [20, 40],
    o: { eq: ['db', 'kb', 'hx'], side: ['both', 'one'] }, x: { 'side:one': { m: ['obliques'] } }, k: 'overhead carry rack carry noszenie',
    v: [['side', 'ciężar przy bokach', 'at the sides'], ['overhead', 'nad głową', 'overhead', { m: ['shoulders'], h: ['triceps'] }], ['rack', 'przy klatce (front rack)', 'front rack', { h: ['upperback', 'biceps'] }]], vwhen: ['db', 'kb'],
    hw: { 'v:overhead': ['Ciężar na prostych rękach nad głową, brzuch napięty, żebra w dół, krótkie kroki.', 'Weight on straight arms overhead, brace, ribs down, short steps.'], 'v:rack': ['Ciężar przy barkach z przodu, łokcie przy tułowiu, wyprostowany, krótkie kroki.', 'Weight at the front of the shoulders, elbows in, tall, short steps.'] },
    how: ['Wyprostowany, krótkie kroki, barki w dół.', 'Tall posture, short steps, shoulders down.'] },

  // ---------- quads ----------
  { id: 'squat', only: { 'eq:sm': { v: ['back', 'front', 'box'] } }, akaEn: 'squats, back squat, front squat, ATG, box squat', aka: 'przysiady, przysiad ze sztangą, front squat', g: 'quads', pl: 'Przysiad', en: 'Squat', m: ['quads', 'glutes'], h: ['adductors', 'lowerback'], r: [6, 10],
    o: { eq: ['bb', 'sm'], stance: ['normal', 'wide', 'narrow'] },
    v: [['back', 'sztanga z tyłu', 'back squat'], ['front', 'przedni', 'front squat', { h: ['abs'] }], ['zercher', 'Zerchera', 'Zercher', { h: ['abs', 'biceps', 'upperback'] }], ['box', 'do skrzyni', 'box squat'], ['overhead', 'nad głową (overhead squat)', 'overhead squat', { h: ['shoulders', 'upperback', 'abs'] }]],
    x: { 'stance:wide': { m: ['adductors'] } },
    hw: { 'v:front': ['Sztanga z przodu na barkach, łokcie wysoko, tułów pionowo.', 'Bar on the front of the shoulders, elbows high, torso upright.'], 'v:zercher': ['Sztanga w zgięciach łokci przy brzuchu, tułów pionowo, schodź głęboko.', 'Bar in the crook of the elbows, torso upright, go deep.'], 'v:box': ['Usiądź na skrzyni z kontrolą, krótka pauza, wstań bez bujania.', 'Sit back onto the box, brief pause, stand without rocking.'], 'v:overhead': ['Sztanga nad głową na prostych rękach, szeroki chwyt, tułów pionowo.', 'Bar overhead on straight arms, wide grip, torso upright.'], 'stance:wide': ['Stopy szeroko, palce na zewnątrz, kolana w linii stóp, tułów wyżej.', 'Wide stance, toes out, knees over the toes, torso more upright.'] },
    how: ['Kolana w linii stóp, plecy proste, schodź co najmniej do równoległej.', 'Knees in line with the feet, flat back, go at least to parallel.'] },
  { id: 'hack-squat', only: { 'eq:bb': { stance: ['normal'] } }, akaEn: 'hack squat', aka: 'hack, hacken', g: 'quads', pl: 'Przysiad hack', en: 'Hack squat', m: ['quads'], h: ['glutes', 'adductors'], r: [8, 12],
    o: { eq: ['mc', 'bb'], stance: ['normal', 'narrow', 'wide'] }, hw: { 'eq:bb': ['Sztanga za nogami w dłoniach, plecy proste, wstań pchając nogami.', 'Bar behind the legs in the hands, flat back, stand by pushing with the legs.'] },
    how: ['Plecy na oparciu, głęboko w dół, kolana do przodu.', 'Back on the pad, deep, knees travel forward.'] },
  { id: 'pendulum', akaEn: 'pendulum', aka: 'wahadło', g: 'quads', pl: 'Przysiad na maszynie wahadłowej', en: 'Pendulum squat', m: ['quads'], h: ['glutes'], r: [8, 12],
    o: { eq: ['mc'] }, how: ['Pełny zakres, kolana daleko w przód.', 'Full range, knees far forward.'] },
  { id: 'leg-press', akaEn: 'leg press, 45° leg press', aka: 'suwnica, wypychanie nóg', g: 'quads', pl: 'Wypychanie nóg na suwnicy', en: 'Leg press', m: ['quads', 'glutes'], h: ['adductors', 'hamstrings'], r: [8, 12],
    o: { eq: ['mc'], stance: ['normal', 'wide', 'narrow'], side: ['both', 'one'] },
    v: [['mid', 'stopy na środku', 'feet in the middle'], ['high', 'stopy wysoko', 'feet high'], ['low', 'stopy nisko', 'feet low']],
    hw: { 'v:high': ["Stopy wysoko na platformie – więcej pośladków i tyłu ud. Nie blokuj kolan.", "Feet high on the platform – more glutes and hamstrings. Do not lock the knees."], 'v:low': ["Stopy nisko na platformie – więcej czworogłowych, pięty na platformie.", "Feet low on the platform – more quads, heels down."] },
    how: ['Dolna część pleców przy oparciu, nie blokuj kolan na górze.', 'Lower back on the pad, do not lock the knees at the top.'] },
  { id: 'lunge', only: { 'eq:sm': { v: ['fwd', 'rev'] } }, akaEn: 'lunges, walking lunges, reverse lunges', aka: 'wykroki, zakroki (w tył)', g: 'quads', pl: 'Wykroki', en: 'Lunge', m: ['quads', 'glutes'], h: ['abductors', 'adductors', 'hamstrings'], r: [8, 12],
    o: { eq: ['db', 'bb', 'sm', 'kb', 'bw'] }, uq: { bw: 'reps' },
    v: [['fwd', 'w przód', 'forward'], ['rev', 'w tył', 'reverse'], ['walk', 'chodzone', 'walking'], ['side', 'w bok', 'lateral', { m: ['adductors'] }]],
    hw: { 'v:side': ['Krok w bok, zegnij nogę kroczną, druga prosta, biodra do tyłu.', 'Step to the side, bend the stepping leg, the other straight, hips back.'], 'v:rev': ['Krok w tył, tylne kolano prawie do ziemi, tułów prosto.', 'Step back, back knee near the floor, upright torso.'] },
    how: ['Długi krok, tylne kolano prawie do ziemi, tułów prosto.', 'Long step, back knee near the floor, upright torso.'] },
  { id: 'split-squat', akaEn: 'Bulgarians, BSS, Bulgarian split squat', aka: 'bułgary, przysiad bułgarski', g: 'quads', pl: 'Przysiad wykroczny (split squat)', en: 'Split squat', m: ['quads', 'glutes'], h: ['abductors', 'adductors'], r: [8, 12],
    o: { eq: ['db', 'bb', 'sm', 'kb', 'bw'] }, uq: { bw: 'reps' }, v: [['bulgarian', 'bułgarski (tylna noga na ławce)', 'Bulgarian (rear foot elevated)'], ['floor', 'obie stopy na podłodze', 'both feet on the floor'], ['front', 'przednia stopa wyżej', 'front foot elevated']], hw: { 'v:bulgarian': ["Tylna stopa na ławce, tułów prosto, schodź pionowo w dół, przednie kolano nad stopą.", "Rear foot on the bench, upright torso, straight down, front knee over the foot."], 'v:front': ["Przednia stopa na podwyższeniu, schodź głęboko pionowo w dół.", "Front foot raised, go deep straight down."] },
    how: ['Tułów prosto, schodź pionowo w dół, przednie kolano nad stopą.', 'Upright torso, go straight down, front knee over the foot.'] },
  { id: 'step-up', akaEn: 'step-ups, box step-ups', aka: 'step-upy, wchodzenie na skrzynię', g: 'quads', pl: 'Wejścia na skrzynię', en: 'Step-up', m: ['quads', 'glutes'], h: ['abductors', 'hamstrings', 'adductors'], r: [8, 12],
    o: { eq: ['db', 'bb', 'kb', 'bw'] }, uq: { bw: 'reps' }, k: 'step-down zejścia',
    v: [['up', 'klasycznie', 'classic'], ['lateral', 'bokiem do skrzyni', 'side-on to the box', { h: ['glutes'] }], ['down', 'zejścia (step-down)', 'step-down']],
    hw: { 'v:lateral': ['Bokiem do skrzyni, bliższa stopa na górze – wstań siłą tej nogi, kolano nad stopą.', 'Side-on to the box, near foot on top – stand up with that leg, knee over the foot.'], 'v:down': ['Stojąc na skrzyni, powoli opuszczaj drugą nogę piętą do podłogi i wróć, kolano nad stopą.', 'Standing on the box, slowly lower the other heel to the floor and come back, knee over the foot.'] }, how: ['Cała stopa na skrzyni, wstań siłą tej nogi, nie odbijaj się dolną.', 'Whole foot on the box, stand up with that leg, no push from the bottom one.'] },
  { id: 'leg-extension', akaEn: 'leg extensions, quad extensions', aka: 'prostowanie nóg, czwórki na maszynie', g: 'quads', pl: 'Prostowanie nóg na maszynie', en: 'Leg extension', m: ['quads'], r: [10, 15],
    o: { eq: ['mc'], side: ['both', 'one'] }, how: ['Wyprost do końca, pauza, powoli w dół.', 'Full lockout, pause, slow on the way down.'] },
  { id: 'sissy-squat', akaEn: 'sissy squat', aka: 'sissy', g: 'quads', pl: 'Przysiad sissy', en: 'Sissy squat', u: 'reps', m: ['quads'], r: [8, 15],
    o: { eq: ['bw', 'mc', 'pl'] }, uq: { mc: 'kg', pl: 'kg' }, how: ['Kolana daleko w przód, biodra wyprostowane.', 'Knees far forward, hips extended.'] },

  // ---------- hamstrings + glutes ----------
  { id: 'deadlift', only: { 'eq:db': { stance: ['normal', 'wide'] } }, akaEn: 'deadlift, DL, deads, sumo, trap bar deadlift, rack pull', aka: 'martwy, MC, sumo, rack pull', g: 'post', pl: 'Martwy ciąg', en: 'Deadlift', m: ['glutes', 'hamstrings', 'lowerback'], h: ['quads', 'upperback', 'traps', 'forearms'], r: [3, 6],
    o: { eq: ['bb', 'hx', 'db', 'kb'], stance: ['normal', 'wide'], grip: ['over', 'mixed', 'hook'] }, when: { grip: ['bb'] }, x: { 'stance:wide': { m: ['quads', 'adductors'] }, 'eq:hx': { m: ['quads'] } }, k: 'sumo trap bar rack pull deficyt',
    v: [['floor', 'z podłogi', 'from the floor'], ['deficit', 'z podwyższenia (deficyt)', 'deficit'], ['rack', 'z podpórek (rack pull)', 'rack pull', { m: ['upperback', 'traps'], d: ['hamstrings'] }]], vwhen: ['bb', 'hx'],
    hw: { 'stance:wide': ['Stopy szeroko, chwyt między nogami, biodra niżej, tułów wyżej, pchaj kolana na boki.', 'Wide stance, hands inside the legs, hips lower, torso higher, knees out.'], 'v:rack': ['Sztanga ze stojaka na wysokości kolan, plecy proste, wyprost bioder.', 'Bar from the rack at knee height, flat back, lock out the hips.'], 'eq:hx': ['Stań w środku gryfu, uchwyty po bokach, pchaj podłogę nogami.', 'Stand inside the bar, handles at the sides, push the floor away.'] },
    how: ['Ciężar blisko nóg, plecy proste, pchaj podłogę nogami.', 'Weight close to the legs, flat back, push the floor away.'] },
  { id: 'rdl', only: { 'eq:sm': { v: ['rdl', 'sldl'] } }, akaEn: 'RDL, SLDL, stiff-legged deadlift, single-leg RDL', aka: 'rumuński, RDL, martwy na prostych nogach', g: 'post', pl: 'Martwy ciąg rumuński', en: 'Romanian deadlift', m: ['hamstrings', 'glutes'], h: ['lowerback', 'forearms'], r: [8, 10],
    o: { eq: ['bb', 'db', 'sm', 'kb'] }, v: [['rdl', 'kolana lekko ugięte', 'soft knees'], ['sldl', 'na sztywnych nogach', 'stiff-legged'], ['single', 'na jednej nodze', 'single-leg', { h: ['abductors'] }]],
    hw: { 'v:single': ['Na jednej nodze, druga prosta w tył, biodra równo, ciężar blisko nogi.', 'On one leg, the other straight back, hips square, weight close to the leg.'], 'v:sldl': ['Kolana prawie proste, biodra do tyłu, schodź do rozciągnięcia tyłu ud.', 'Knees almost straight, hips back, lower to a hamstring stretch.'] },
    how: ['Biodra do tyłu, ciężar blisko nóg, schodź do rozciągnięcia.', 'Hips back, weight close to the legs, lower to a stretch.'] },
  { id: 'leg-curl', only: { 'eq:db': { pos: ['lying'], side: ['both'] }, 'eq:cb': { pos: ['stand', 'lying'], side: ['one'] } }, akaEn: 'hamstring curl, lying/seated leg curl', aka: 'dwójki na maszynie, uginanie nóg', g: 'post', pl: 'Uginanie nóg (leg curl)', en: 'Leg curl', m: ['hamstrings'], h: ['calves'], r: [10, 12],
    o: { eq: ['mc', 'cb', 'db'], pos: ['seat', 'lying', 'stand'], side: ['both', 'one'] },
    hw: { 'pos:lying': ['Leżąc przodem, biodra dociśnięte do ławki, uginaj do końca, powoli wracaj.', 'Lying face down, hips pressed into the bench, curl fully, return slowly.'], 'pos:stand': ['Stojąc, kolano nieruchomo, uginaj jedną nogę do końca, powoli wracaj.', 'Standing, knee still, curl one leg fully, return slowly.'] },
    how: ['Biodra dociśnięte, uginaj do końca, powoli wracaj. Siedząc dwugłowe są bardziej rozciągnięte i lepiej rosną.', 'Hips pressed down, curl fully, return slowly. Seated puts the hamstrings in more stretch – better growth.'] },
  { id: 'nordic', akaEn: 'Nordics, Nordic hamstring curl', aka: 'nordyki, nordic curl', g: 'post', pl: 'Uginanie nordyckie', en: 'Nordic curl', u: 'reps', m: ['hamstrings'], r: [3, 8],
    o: { eq: ['bw', 'bd'] }, how: ['Kolana na macie, opadaj jak najwolniej w przód.', 'Knees on a mat, fall forward as slowly as you can.'] },
  { id: 'hip-thrust', akaEn: 'hip thrusts, glute thrust', aka: 'hip thrusty, mostki ze sztangą', g: 'post', pl: 'Wypychanie bioder (hip thrust)', en: 'Hip thrust', m: ['glutes'], h: ['hamstrings', 'quads'], r: [8, 12], x: { 'eq:bd': { h: ['abductors'] } },
    o: { eq: ['bb', 'sm', 'mc', 'db', 'bd'], side: ['both', 'one'] }, how: ['Łopatki na ławce, broda w dół, wypchnij biodra do linii prostej.', 'Shoulder blades on a bench, chin down, drive the hips to a straight line.'] },
  { id: 'glute-bridge', only: { 'eq:bb': { v: ['classic'] } }, akaEn: 'glute bridges, frog pumps', aka: 'mostki, unoszenie bioder', g: 'post', pl: 'Mostek biodrowy', en: 'Glute bridge', u: 'reps', m: ['glutes'], h: ['hamstrings'], r: [10, 20], x: { 'eq:bd': { h: ['abductors'] } },
    o: { eq: ['bw', 'bb', 'db', 'bd'], side: ['both', 'one'] }, v: [['classic', 'klasycznie', 'classic'], ['frog', 'żabka (frog pump)', 'frog pump']], uq: { bb: 'kg', db: 'kg' }, hw: { 'v:frog': ['Stopy złączone podeszwami, kolana na boki, unoś biodra.', 'Soles together, knees out, lift the hips.'] },
    how: ['Leżąc, pięty blisko, unoś biodra, pauza na górze.', 'Lying, heels close, lift the hips, pause at the top.'] },
  { id: 'glute-kickback', akaEn: 'cable kickbacks, donkey kicks', aka: 'kopnięcia w tył, kickback pośladka', g: 'post', pl: 'Wymachy nogi w tył (kickback)', en: 'Glute kickback', m: ['glutes'], h: ['hamstrings'], r: [10, 15],
    o: { eq: ['cb', 'mc', 'bd'] }, how: ['Biodra nieruchome, noga w tył bez wyginania pleców.', 'Still hips, leg back without arching the back.'] },
  { id: 'hip-abduction', only: { 'eq:mc': { pos: ['seat'] }, 'eq:cb': { pos: ['stand'] }, 'eq:bw': { pos: ['sidelying', 'kneel'] }, 'pos:seat': { v: ['straight'] }, 'pos:stand': { v: ['straight'] }, 'pos:kneel': { v: ['straight'] } }, akaEn: 'abductor machine, clamshells, fire hydrants', aka: 'odwodziciele, muszelki, fire hydrant (w klęku)', g: 'post', pl: 'Odwodzenie nóg', en: 'Hip abduction', m: ['abductors'], h: ['glutes'], r: [12, 20],
    o: { eq: ['mc', 'cb', 'bd', 'bw'], pos: ['seat', 'stand', 'sidelying', 'kneel'] }, uq: { bw: 'reps' }, v: [['straight', 'prosta noga', 'straight leg'], ['clam', 'muszelki (kolana zgięte)', 'clamshell']], vwhen: ['bw', 'bd'], hw: { 'v:clam': ["Leżąc bokiem, kolana zgięte, otwieraj górne kolano jak muszelkę, stopy razem.", "Lying on the side, knees bent, open the top knee like a clam, feet together."] },
    how: ['Pracuje pośladek średni; pauza przy pełnym rozwarciu.', 'Works the glute medius; pause when fully open.'] },
  { id: 'hip-adduction', akaEn: 'adductor machine', aka: 'przywodziciele', g: 'post', pl: 'Przywodzenie nóg', en: 'Hip adduction', m: ['adductors'], r: [12, 20],
    o: { eq: ['mc', 'cb'] }, how: ['Kontrolowane zamknięcie, bez odbijania.', 'Controlled squeeze, no bouncing.'] },
  { id: 'kb-swing', akaEn: 'KB swings, Russian swing', aka: 'swingi, wymachy', g: 'post', pl: 'Wymachy kettlebell (swing)', en: 'Kettlebell swing', m: ['glutes', 'hamstrings'], h: ['lowerback', 'shoulders', 'forearms'], r: [12, 20],
    o: { eq: ['kb', 'db'] }, how: ['Ruch z bioder, nie z ramion; mocny wyprost na górze.', 'Hinge from the hips, not the arms; snap to lockout.'] },
  { id: 'pull-through', akaEn: 'pull-throughs', aka: 'pull-through', g: 'post', pl: 'Przeciąganie liny między nogami (pull-through)', en: 'Pull-through', m: ['glutes', 'hamstrings'], h: ['lowerback'], r: [12, 15],
    o: { eq: ['cb', 'bd'] }, how: ['Tyłem do wyciągu, biodra do tyłu, wypchnij w przód.', 'Back to the cable, hips back, drive forward.'] },

  // ---------- calves ----------
  { id: 'calf-raise', only: { 'eq:sm': { pos: ['stand', 'seat'] }, 'eq:bb': { pos: ['stand', 'seat'] }, 'eq:db': { pos: ['stand', 'seat'] }, 'eq:bw': { pos: ['stand'] } }, akaEn: 'calf raises, calves, donkey calf raise', aka: 'łydki, wspięcia', g: 'calves', pl: 'Wspięcia na palce', en: 'Calf raise', m: ['calves'], h: ['soleus'], r: [12, 15], x: { 'pos:seat': { m: ['soleus'], d: ['calves'] } },
    o: { eq: ['mc', 'sm', 'bb', 'db', 'bw'], pos: ['stand', 'seat', 'legpress', 'donkey'], side: ['both', 'one'] }, uq: { bw: 'reps' }, k: 'łydki calves',
    hw: { 'pos:seat': ["Siedząc, kolana pod poduszką, pełny zakres z pauzą w rozciągnięciu. Pracuje głównie płaszczkowaty.", "Seated, knees under the pad, full range with a pause in the stretch. Mostly the soleus."], 'pos:legpress': ["Na suwnicy tylko palce na platformie, pchaj palcami, kolana proste.", "On the leg press only the toes on the platform, push with the toes, knees straight."], 'pos:donkey': ["W opadzie, biodra nad stopami, pełny zakres z pauzą w rozciągnięciu.", "Bent over, hips above the feet, full range with a pause in the stretch."] },
    how: ['Kolana proste, pełny zakres z pauzą w rozciągnięciu na dole.', 'Straight knees, full range with a pause in the stretch at the bottom.'] },

  // ---------- core ----------
  { id: 'crunch', only: { 'eq:bw': { pos: ['lying', 'incline', 'ball'] }, 'eq:pl': { pos: ['lying', 'incline', 'ball'] }, 'eq:cb': { pos: ['kneel', 'stand', 'seat'] }, 'eq:mc': { pos: ['seat'] } }, akaEn: 'crunches, cable crunch, kneeling cable crunch', aka: 'brzuszki, allahy (na wyciągu klęcząc), sięganie do stóp', g: 'core', pl: 'Spięcia brzucha', en: 'Crunch', u: 'reps', m: ['abs'], h: ['obliques'], r: [10, 20],
    o: { eq: ['bw', 'cb', 'mc', 'pl'], pos: ['lying', 'kneel', 'seat', 'incline', 'stand', 'ball'] }, uq: { cb: 'kg', mc: 'kg', pl: 'kg' }, k: 'allahy brzuszki toe touch',
    v: [['classic', 'klasycznie', 'classic'], ['legsup', 'nogi w górze (sięganie do stóp)', 'legs up (toe touches)']], vwhen: { eq: ['bw', 'pl'], pos: ['lying'] },
    hw: { 'v:legsup': ["Nogi w pionie, sięgaj dłońmi do stóp, unosząc łopatki.", "Legs vertical, reach the hands to the feet, lifting the shoulder blades."], 'pos:kneel': ["Klęcząc tyłem do wyciągu, lina przy głowie, zwijaj tułów łokciami do ud.", "Kneeling, rope by the head, curl the torso, elbows to the thighs."] },
    how: ['Zwijaj tułów kręg po kręgu, wydech na górze.', 'Curl the spine one vertebra at a time, exhale at the top.'] },
  { id: 'leg-raise', only: { 'pos:captain': { v: ['bent', 'straight', 'oblique'] }, 'pos:lying': { v: ['bent', 'straight'] }, 'pos:incline': { v: ['bent', 'straight'] } }, akaEn: "hanging leg raise, captain's chair, knee raise, toes to bar, T2B", aka: 'unoszenie nóg na poręczach, kapitańskie krzesło, T2B, palce do drążka', g: 'core', pl: 'Unoszenie nóg', en: 'Leg raise', u: 'reps', m: ['abs'], h: ['hipflex', 'obliques'], r: [10, 15],
    o: { eq: ['bw', 'db'], pos: ['captain', 'hang', 'lying', 'incline'] }, uq: { db: 'kg' }, v: [['bent', 'kolana zgięte', 'bent knees'], ['straight', 'nogi proste', 'straight legs'], ['oblique', 'skośnie na boki', 'to the sides', { m: ['obliques'] }], ['t2b', 'stopy do drążka (toes to bar)', 'toes to bar', { h: ['lats', 'forearms'] }]],
    hw: { 'v:t2b': ['W zwisie podnieś stopy do drążka, bez bujania.', 'Hanging, bring the toes to the bar, no swinging.'], 'v:oblique': ['Unoś kolana skośnie do jednego boku, na zmianę.', 'Raise the knees diagonally to one side, alternate.'], 'pos:lying': ["Leżąc, lędźwia przy podłodze, unoś nogi do pionu i powoli opuszczaj.", "Lying, lower back down, raise the legs to vertical and lower slowly."], 'pos:incline': ["Na ławce skośnej głową w górę, trzymaj ławkę, unoś nogi i podwiń miednicę.", "Head up on an incline bench, hold the bench, raise the legs and curl the pelvis."] },
    how: ['Podwiń miednicę na górze, bez bujania.', 'Tuck the pelvis at the top, no swinging.'] },
  { id: 'plank', akaEn: 'plank, front plank, side plank, RKC plank', aka: 'deska, plank', g: 'core', pl: 'Deska (plank)', en: 'Plank', u: 's', m: ['abs'], h: ['obliques', 'shoulders'], r: [30, 60],
    o: { eq: ['bw', 'pl'] }, v: [['front', 'przodem', 'front'], ['side', 'bokiem', 'side', { m: ['obliques'], h: ['abductors'] }], ['updown', 'z przejściem na dłonie', 'up-downs', { h: ['triceps'] }], ['taps', 'z dotykaniem barków', 'shoulder taps', { m: ['obliques'] }], ['rkc', 'z maksymalnym napięciem (RKC)', 'RKC'], ['sideknee', 'bokiem z kolan', 'side, from the knees', { m: ['obliques'], h: ['abductors'] }]],
    hw: { 'v:sideknee': ['Bokiem na przedramieniu, kolana ugięte i oparte o podłogę, biodra w górze w linii z tułowiem.', 'On the side on one forearm, knees bent on the floor, hips up in line with the torso.'], 'v:side': ['Bokiem na przedramieniu, ciało w linii, biodra wysoko.', 'On the side on one forearm, body in line, hips high.'], 'v:updown': ['Z deski na przedramionach na dłonie i z powrotem, biodra bez kołysania.', 'From a forearm plank to the hands and back, hips steady.'], 'v:taps': ['Deska na prostych rękach, dotykaj dłonią przeciwnego barku, biodra nieruchomo.', 'High plank, tap the opposite shoulder, hips still.'], 'v:rkc': ['Deska z maksymalnym napięciem: łokcie do stóp, pośladki i uda mocno spięte.', 'Plank at full tension: pull elbows to toes, squeeze glutes and thighs hard.'] },
    how: ['Ciało w linii, pośladki i brzuch napięte.', 'Body in a line, glutes and abs tight.'] },
  { id: 'ab-wheel', only: { 'eq:bb': { v: ['knees', 'standing'] } }, akaEn: 'ab wheel, rollouts', aka: 'kółko, roller', g: 'core', pl: 'Rolowanie kółkiem do brzucha', en: 'Ab wheel rollout', u: 'reps', m: ['abs'], h: ['lats', 'obliques'], r: [6, 12],
    o: { eq: ['bw', 'bb'] }, v: [['knees', 'z kolan', 'from the knees'], ['standing', 'ze stania', 'standing'], ['ball', 'na piłce', 'on a stability ball']],
    hw: { 'v:standing': ["Ze stania, rolki daleko przed siebie, plecy zaokrąglone, bez zapadania w lędźwiach.", "From standing, roll far out, back rounded, no sag in the lower back."], 'v:ball': ["Przedramiona na piłce, odtaczaj ją w przód, plecy zaokrąglone.", "Forearms on the ball, roll it forward, back rounded."] },
    how: ['Plecy zaokrąglone, nie zapadaj się w lędźwiach.', 'Rounded back, do not sag in the lower back.'] },
  { id: 'pallof', akaEn: 'Pallof, anti-rotation press', aka: 'antyrotacja, Pallof', g: 'core', pl: 'Wyciskanie Pallofa (Pallof press)', en: 'Pallof press', m: ['obliques', 'abs'], r: [10, 12],
    o: { eq: ['cb', 'bd'], pos: ['stand', 'kneel'] }, how: ['Bokiem do wyciągu, wypchnij przed siebie, pauza 2 s, nie daj się obrócić.', 'Side-on to the cable, press out, hold 2 s, do not rotate.'] },
  { id: 'woodchop', akaEn: 'woodchoppers, cable chop', aka: 'drwal, woodchop', g: 'core', pl: 'Drwal (woodchop)', en: 'Woodchop', m: ['obliques'], h: ['abs'], r: [10, 15],
    o: { eq: ['cb', 'bd'] }, v: [['highlow', 'z góry na dół', 'high to low'], ['lowhigh', 'z dołu do góry', 'low to high']],
    hw: { 'v:lowhigh': ["Od biodra w górę po skosie nad przeciwny bark, obrót z tułowia, ręce prawie proste.", "From the hip diagonally up over the other shoulder, rotate the torso, arms almost straight."], 'v:highlow': ["Z góry po skosie w dół do przeciwnego biodra, obrót z tułowia, ręce prawie proste.", "From high diagonally down to the other hip, rotate the torso, arms almost straight."] },
    how: ['Obrót z tułowia, ręce prawie proste.', 'Rotate from the torso, arms almost straight.'] },
  { id: 'russian-twist', akaEn: 'Russian twists', aka: 'skręty rosyjskie', g: 'core', pl: 'Rosyjskie skręty', en: 'Russian twist', u: 'reps', m: ['obliques'], h: ['abs'], r: [10, 20],
    o: { eq: ['bw', 'pl', 'db'] }, uq: { pl: 'kg', db: 'kg' }, how: ['Siedząc, stopy w górze, skręcaj tułów na boki.', 'Seated, feet up, rotate the torso side to side.'] },
  { id: 'side-bend', akaEn: 'side bends', aka: 'skłony w bok', g: 'core', pl: 'Skłony boczne', en: 'Side bend', m: ['obliques'], r: [12, 15],
    o: { eq: ['db', 'cb', 'kb'] }, how: ['Ciężar w jednej ręce, skłon w bok i powrót.', 'Weight in one hand, bend to the side and back.'] },
  // ---------- fourth round ----------
  { id: 'cuban-press', akaEn: 'Cuban rotation', aka: 'kubańskie', g: 'shoulders', pl: 'Wyciskanie kubańskie (Cuban press)', en: 'Cuban press', m: ['rotator', 'shoulders'], h: ['sidedelts', 'reardelts', 'traps', 'upperback'], r: [8, 12],
    o: { eq: ['db', 'bb', 'ez'] }, how: ['Podciągnij łokcie do barków, obróć przedramiona w górę i wyciśnij nad głowę. Lekko.', 'Raise the elbows to shoulder height, rotate the forearms up, press overhead. Light weight.'] },
  { id: 'wall-sit', akaEn: 'wall sit, static squat', aka: 'krzesełko, siad przy ścianie', g: 'quads', pl: 'Krzesełko przy ścianie (wall sit)', en: 'Wall sit', u: 's', m: ['quads'], h: ['glutes'], r: [30, 90],
    o: { eq: ['bw', 'pl', 'db'] }, how: ['Plecy przy ścianie, uda poziomo, trzymaj.', 'Back against the wall, thighs level, hold.'] },
  { id: 'jumps', akaEn: 'box jumps, jump squats, broad jumps, plyos', aka: 'skoki na skrzynię, wyskoki, box jump', g: 'full', pl: 'Skoki (plyometria)', en: 'Jumps (plyometrics)', u: 'reps', m: ['quads', 'glutes'], h: ['calves', 'hamstrings'], r: [5, 10],
    o: { eq: ['bw', 'db'] }, v: [['box', 'na skrzynię', 'box jump'], ['squat', 'z przysiadu', 'jump squat'], ['broad', 'w dal', 'broad jump'], ['lunge', 'wykroczne', 'jumping lunge']],
    hw: { 'v:broad': ['Zamach rękami, wybij się daleko w przód, wyląduj miękko na ugiętych nogach.', 'Swing the arms, jump far forward, land softly on bent legs.'], 'v:lunge': ['Z wykroku wyskocz i zmień nogi w powietrzu, miękko wyląduj.', 'From a lunge jump and switch legs in the air, land softly.'], 'v:box': ["Zamach rękami, wskocz na skrzynię, wyląduj miękko w półprzysiadzie, zejdź krokiem.", "Swing the arms, jump onto the box, land softly in a half squat, step down."] },
    how: ['Wybuchowo w górę, miękkie lądowanie na ugiętych nogach.', 'Explode up, land softly on bent legs.'] },
  { id: 'forearm-rotation', akaEn: 'pronation/supination, wrist rotations', aka: 'rotacje nadgarstka, pronacja, supinacja', g: 'forearms', pl: 'Obroty przedramienia (pronacja i supinacja)', en: 'Forearm rotation', m: ['forearms', 'forearmext'], h: ['brachiorad'], r: [12, 20],
    o: { eq: ['db', 'bd'] }, v: [['both', 'w obie strony', 'both ways'], ['pron', 'do środka (pronacja)', 'pronation', { d: ['forearmext'] }], ['sup', 'na zewnątrz (supinacja)', 'supination', { h: ['biceps'], d: ['forearms'] }]],
    hw: { 'v:pron': ["Przedramię oparte, obracaj dłoń do środka (w dół), powoli wracaj.", "Forearm resting, turn the palm in (down), return slowly."], 'v:sup': ["Przedramię oparte, obracaj dłoń na zewnątrz (w górę), powoli wracaj.", "Forearm resting, turn the palm out (up), return slowly."] },
    how: ['Przedramię oparte, trzymaj hantel z jednej strony i obracaj nadgarstek.', 'Forearm supported, hold a dumbbell by one end and rotate the wrist.'] },
  { id: 'gripper', akaEn: 'grippers, hand grip, CoC', aka: 'ściskacz, gripper', g: 'forearms', pl: 'Zaciskanie ściskacza (gripper)', en: 'Hand gripper', u: 'reps', m: ['forearms'], r: [10, 20],
    o: { eq: ['bw'] }, how: ['Zamknij ściskacz do końca, pauza, powoli puść.', 'Close the gripper fully, pause, release slowly.'] },
  { id: 'tibialis-raise', akaEn: 'tib raises, tib bar', aka: 'piszczele, tib raise', g: 'calves', pl: 'Unoszenie palców stóp (tibialis raise)', en: 'Tibialis raise', u: 'reps', m: ['shins'], r: [15, 25],
    o: { eq: ['bw', 'pl', 'mc', 'bd'] }, uq: { pl: 'kg', mc: 'kg' }, how: ['Plecy przy ścianie, pięty na ziemi, unoś palce stóp jak najwyżej.', 'Back against the wall, heels down, lift the toes as high as you can.'] },
  // ---------- core, third round ----------
  { id: 'knee-tuck', akaEn: 'knee tucks, jackknife on ball, TRX pike', g: 'core', aka: 'przyciąganie kolan do klatki, podciąganie kolan', pl: 'Przyciąganie kolan do klatki', en: 'Knee tuck', u: 'reps', m: ['abs'], h: ['hipflex', 'obliques'], r: [10, 20],
    o: { eq: ['bw', 'db'] }, uq: { db: 'kg' },
    v: [['bench', 'siedząc na ławce', 'seated on a bench'], ['ball', 'w podporze na piłce', 'on a stability ball'], ['trx', 'w podporze na taśmach', 'on suspension straps'], ['pike', 'pike (proste nogi)', 'pike']],
    hw: { 'v:bench': ["Siedząc na krawędzi ławki, odchyl tułów i przyciągaj kolana do klatki.", "Sitting on the edge of a bench, lean back and pull the knees to the chest."], 'v:pike': ["W podporze stopy na piłce/taśmach, proste nogi, unoś biodra wysoko w górę.", "Feet on the ball/straps in a plank, legs straight, lift the hips high."] },
    how: ['Podwiń miednicę, kolana do klatki, powoli wracaj.', 'Curl the pelvis, knees to the chest, return slowly.'] },
  { id: 'flutter', akaEn: 'flutter kicks, scissor kicks', g: 'core', aka: 'nożyce, scissors, flutter kicks', pl: 'Nożyce', en: 'Flutter kicks', u: 'reps', m: ['abs'], h: ['hipflex'], r: [20, 40],
    o: { eq: ['bw'] }, v: [['vert', 'pionowe', 'vertical'], ['horiz', 'poziome', 'horizontal (scissors)']],
    hw: { 'v:horiz': ["Leżąc, lędźwia przy podłodze, krzyżuj proste nogi w poziomie (nożyce).", "Lying, lower back down, cross the straight legs side to side (scissors)."] },
    how: ['Leżąc, lędźwia przy podłodze, naprzemienne ruchy prostych nóg nisko nad ziemią.', 'Lying, lower back down, alternate straight legs low above the floor.'] },
  { id: 'wipers', only: { 'eq:db': { pos: ['lying'] } }, akaEn: 'windshield wipers', g: 'core', aka: 'wycieraczki, windshield wipers', pl: 'Wycieraczki', en: 'Windshield wipers', u: 'reps', m: ['obliques'], h: ['abs'], r: [8, 16],
    o: { eq: ['bw', 'db'], pos: ['lying', 'hang'] }, uq: { db: 'kg' }, v: [['bent', 'kolana zgięte', 'bent knees'], ['straight', 'nogi proste', 'straight legs']],
    hw: { 'pos:hang': ["W zwisie nogi w górze, opuszczaj je na boki kontrolując skręt.", "Hanging with the legs up, lower them side to side under control."] },
    how: ['Nogi w górze, opuszczaj je na boki bez odrywania łopatek.', 'Legs up, lower them side to side without lifting the shoulder blades.'] },
  { id: 'dragon-flag', akaEn: 'dragon flags', g: 'core', aka: 'flaga, Bruce Lee', pl: 'Flaga smoka (dragon flag)', en: 'Dragon flag', u: 'reps', m: ['abs'], h: ['hipflex', 'obliques', 'lats'], r: [3, 8],
    o: { eq: ['bw'] }, v: [['full', 'pełna', 'full'], ['tuck', 'z ugiętymi nogami', 'tucked']],
    hw: { 'v:tuck': ["Trzymając ławkę za głową, opuszczaj ciało z ugiętymi kolanami, oparte tylko na łopatkach.", "Holding the bench behind the head, lower the body with bent knees, resting on the shoulder blades."] },
    how: ['Trzymając ławkę za głową, opuszczaj sztywne ciało oparte tylko na łopatkach.', 'Holding the bench behind your head, lower a rigid body resting only on the shoulder blades.'] },
  { id: 'l-sit', akaEn: 'L-sit', g: 'core', aka: 'L-sit, siad prosty w podporze', pl: 'Siad w podporze (L-sit)', en: 'L-sit', u: 's', m: ['abs', 'hipflex'], h: ['triceps', 'shoulders', 'quads'], r: [10, 30],
    o: { eq: ['bw'] }, v: [['floor', 'na podłodze', 'on the floor'], ['bars', 'na poręczach', 'on parallel bars'], ['hang', 'w zwisie', 'hanging']],
    how: ['Proste nogi w poziomie, barki w dół, trzymaj.', 'Straight legs level, shoulders down, hold.'] },
  { id: 'mountain-climber', akaEn: 'climbers', g: 'core', aka: 'wspinaczka, mountain climbers', pl: 'Wspinaczka (mountain climbers)', en: 'Mountain climbers', u: 'reps', m: ['abs'], h: ['hipflex', 'obliques', 'shoulders', 'quads'], r: [20, 40],
    o: { eq: ['bw'] }, v: [['straight', 'prosto', 'straight'], ['cross', 'kolano do przeciwnego łokcia', 'cross-body', { m: ['obliques'] }]],
    how: ['W podporze jak do pompki szybko przyciągaj kolana na zmianę.', 'In a push-up position drive the knees in, alternating fast.'] },
  { id: 'heel-touch', akaEn: 'heel taps, alternating heel touches', g: 'core', aka: 'dotykanie pięt, heel taps', pl: 'Dotykanie pięt', en: 'Heel touches', u: 'reps', m: ['obliques'], h: ['abs'], r: [20, 40],
    o: { eq: ['bw'] }, how: ['Łopatki lekko w górze, sięgaj dłonią na zmianę do pięt.', 'Shoulder blades slightly up, reach to each heel in turn.'] },
  { id: 'torso-rotation', akaEn: 'rotary torso, ab twist machine', g: 'core', aka: 'maszyna do skrętów, rotary torso', pl: 'Skręty tułowia na maszynie', en: 'Rotary torso machine', m: ['obliques'], h: ['abs'], r: [10, 15],
    o: { eq: ['mc'] }, how: ['Biodra nieruchome, obracaj tułów powoli w obie strony.', 'Still hips, rotate the torso slowly both ways.'] },
  { id: 'stir-pot', akaEn: 'stir the pot', g: 'core', aka: 'stir the pot', pl: 'Mieszanie w garnku (stir the pot)', en: 'Stir the pot', u: 'reps', m: ['abs', 'obliques'], h: ['shoulders'], r: [6, 12],
    o: { eq: ['bw'] }, how: ['Deska z łokciami na piłce, zataczaj nimi małe kółka.', 'Plank with the elbows on a ball, draw small circles.'] },
  { id: 'copenhagen', akaEn: 'Copenhagen, Copenhagen adduction', g: 'core', aka: 'kopenhaska', pl: 'Deska kopenhaska (Copenhagen plank)', en: 'Copenhagen plank', u: 's', m: ['adductors', 'obliques'], h: ['abs'], r: [15, 40],
    o: { eq: ['bw'] }, v: [['knee', 'kolano na ławce', 'knee on the bench'], ['foot', 'stopa na ławce', 'foot on the bench']],
    hw: { 'v:knee': ["Deska bokiem, górne kolano na ławce (łatwiej), dolna noga w powietrzu.", "Side plank, top knee on the bench (easier), bottom leg in the air."] },
    how: ['Deska bokiem, górna noga na ławce, dolna w powietrzu.', 'Side plank, top leg on a bench, bottom leg in the air.'] },
  { id: 'curl-up', akaEn: 'McGill curl-up, modified curl-up', g: 'core', aka: 'curl-up, spięcie McGilla', pl: 'Małe spięcie brzucha (curl-up)', en: 'McGill curl-up', u: 'reps', m: ['abs'], h: ['obliques'], r: [6, 12],
    o: { eq: ['bw'] }, how: ['Jedna noga ugięta, dłonie pod lędźwiami. Unieś tylko głowę i łopatki, 5 s napięcia, lędźwie nieruchomo.', 'One knee bent, hands under the lower back. Lift only the head and shoulder blades, hold 5 s, lower back still.'] },
  { id: 'bird-dog', akaEn: 'bird dogs', g: 'core', aka: 'bird dog, pies myśliwski', pl: 'Wyprost ręki i nogi w klęku (bird dog)', en: 'Bird dog', u: 'reps', m: ['lowerback'], h: ['glutes', 'abs'], r: [8, 15],
    o: { eq: ['bw', 'bd'] }, how: ['W klęku podpartym prostuj przeciwną rękę i nogę, plecy nieruchome.', 'On all fours extend the opposite arm and leg, back still.'] },
  { id: 'superman', akaEn: 'supermans, back raises on the floor', g: 'core', aka: 'superman, łódka na brzuchu', pl: 'Unoszenie rąk i nóg leżąc przodem (superman)', en: 'Superman', u: 'reps', m: ['lowerback'], h: ['glutes', 'upperback'], r: [10, 20],
    o: { eq: ['bw'] }, how: ['Leżąc przodem, unieś ręce i nogi, pauza na górze.', 'Lying face down, lift the arms and legs, pause at the top.'] },
  { id: 'bear-crawl', akaEn: 'bear crawls, bear plank', g: 'core', aka: 'niedźwiedź, bear crawl', pl: 'Chód niedźwiedzia (bear crawl)', en: 'Bear crawl', u: 's', m: ['abs', 'shoulders'], h: ['quads', 'triceps'], r: [20, 45],
    o: { eq: ['bw'] }, v: [['crawl', 'chód', 'crawl'], ['hold', 'trzymanie kolan nad ziemią', 'hold']],
    hw: { 'v:hold': ["W podporze na dłoniach i palcach stóp, kolana 2–3 cm nad ziemią, trzymaj.", "On hands and toes, knees an inch off the floor, hold."] },
    how: ['W podporze, kolana tuż nad ziemią, idź małymi krokami.', 'On all fours, knees just off the floor, move in small steps.'] },
  { id: 'ball-slam', akaEn: 'med ball slams, slams', g: 'full', aka: 'slam, rzut piłką', pl: 'Rzuty piłką o ziemię (slam)', en: 'Medicine ball slam', m: ['abs', 'lats', 'shoulders'], h: ['triceps', 'glutes'], r: [8, 15],
    o: { eq: ['pl'] }, how: ['Piłka nad głową, rzuć ją mocno w ziemię zginając tułów.', 'Ball overhead, slam it down hard by flexing the trunk.'] },
  { id: 'wall-ball', akaEn: 'wall balls, wall ball shots', g: 'full', aka: 'wall ball', pl: 'Przysiad z wyrzutem piłki (wall ball)', en: 'Wall ball', m: ['quads', 'shoulders', 'glutes'], h: ['triceps', 'abs'], r: [10, 20],
    o: { eq: ['pl'] }, how: ['Przysiad z piłką przy klatce i wyrzut do celu na ścianie.', 'Squat with the ball at the chest and throw it to the wall target.'] },
  // ---------- more (second research round) ----------
  { id: 'svend-press', akaEn: 'plate squeeze press', aka: 'Svend', g: 'chest', pl: 'Wyciskanie talerza ściśniętego (Svend press)', en: 'Svend press', m: ['chest'], h: ['upperchest', 'shoulders'], r: [10, 15],
    o: { eq: ['pl', 'db'] }, how: ['Ściskaj talerz dłońmi przed klatką i wypychaj go prosto przed siebie.', 'Squeeze the plate between the palms and press it straight out.'] },
  { id: 'muscle-up', akaEn: 'muscle-ups, MU', aka: 'wyjście siłowe', g: 'back', pl: 'Wyjście siłowe (muscle-up)', en: 'Muscle-up', u: 'reps', m: ['lats', 'triceps'], h: ['chest', 'biceps', 'shoulders', 'abs'], r: [1, 6],
    o: { eq: ['bw', 'pl'] }, uq: { pl: 'kg' }, v: [['bar', 'na drążku', 'bar'], ['rings', 'na kółkach', 'rings']],
    hw: { 'v:rings': ["Chwyt fałszywy na kółkach, podciągnij do klatki, przejdź łokciami nad kółka i wypchnij.", "False grip on the rings, pull to the chest, turn the elbows over and press out."] },
    how: ['Mocne podciągnięcie do pasa, przerzuć łokcie nad drążek i wypchnij się do góry.', 'Explosive pull to the waist, turn the elbows over the bar, press to lockout.'] },
  { id: 'landmine-row', akaEn: 'landmine row, Meadows row', aka: 'wiosłowanie Meadowsa, wiosło z miną', g: 'back', pl: 'Wiosłowanie Meadowsa (landmine)', en: 'Meadows row', m: ['lats', 'upperback'], h: ['biceps', 'brachialis', 'reardelts', 'forearms'], r: [8, 12],
    o: { eq: ['bb'], side: ['one', 'both'] }, how: ['Bokiem do końca sztangi, chwyt za końcówkę, ciągnij łokieć wysoko do tyłu.', 'Side-on to the bar end, grip the sleeve, drive the elbow up and back.'] },
  { id: 'renegade-row', akaEn: 'renegade rows', aka: 'renegade', g: 'back', pl: 'Wiosłowanie w podporze (renegade row)', en: 'Renegade row', m: ['lats', 'upperback'], h: ['abs', 'obliques', 'triceps'], r: [6, 12],
    o: { eq: ['db', 'kb'] }, how: ['W podporze na hantlach, przyciągnij jedną do biodra bez obracania bioder.', 'Plank on the dumbbells, row one to the hip without twisting.'] },
  { id: 'scap-pull-up', akaEn: 'scap pulls', aka: 'łopatki na drążku', g: 'back', pl: 'Podciąganie łopatek w zwisie', en: 'Scapular pull-up', u: 'reps', m: ['traps', 'upperback'], h: ['lats'], r: [8, 15],
    o: { eq: ['bw'] }, how: ['Ręce proste, unoś ciało tylko ściągając łopatki w dół.', 'Arms straight, lift the body only by pulling the shoulder blades down.'] },
  { id: 'rear-delt-row', only: { 'eq:cb': { pos: ['stand', 'seat'] }, 'eq:db': { pos: ['chest'] }, 'eq:mc': { pos: ['seat'] } }, akaEn: 'rear delt row, face-away row', aka: 'wiosło na tył barków', g: 'back', pl: 'Wiosłowanie na tył barków', en: 'Rear delt row', m: ['reardelts'], h: ['upperback', 'biceps'], r: [10, 15],
    o: { eq: ['cb', 'db', 'mc'], pos: ['stand', 'seat', 'chest'] }, how: ['Łokcie szeroko na wysokości barków, ciągnij do tyłu.', 'Elbows wide at shoulder height, pull back.'] },
  { id: 'push-press', akaEn: 'push press', aka: 'push press, wybicie', g: 'shoulders', pl: 'Wyciskanie z wybicia (push press)', en: 'Push press', m: ['shoulders'], h: ['sidedelts', 'triceps', 'quads', 'glutes', 'traps'], r: [3, 6],
    o: { eq: ['bb', 'db', 'kb'], side: ['both', 'one'] }, how: ['Krótkie ugięcie kolan i mocne wybicie, ręce kończą ruch nad głową.', 'Short dip of the knees, drive up, arms finish overhead.'] },
  { id: 'y-raise', only: { 'eq:cb': { pos: ['stand'] }, 'eq:bd': { pos: ['stand'] } }, akaEn: 'Y-raise, trap raise', aka: 'Y-raise', g: 'shoulders', pl: 'Unoszenie ramion w Y', en: 'Y-raise', m: ['sidedelts', 'traps'], h: ['shoulders', 'reardelts', 'upperback'], r: [10, 15],
    o: { eq: ['db', 'cb', 'pl', 'bd'], pos: ['chest', 'stand'] }, how: ['Ramiona w kształt litery Y, kciuki w górę, unoś do linii uszu.', 'Arms in a Y, thumbs up, raise to ear level.'] },
  { id: 'ext-rotation', only: { 'eq:cb': { pos: ['stand'] }, 'eq:bd': { pos: ['stand'] }, 'eq:db': { pos: ['lying'] } }, akaEn: 'rotator cuff, ER, cable external rotation', aka: 'rotatory, rotacja zewnętrzna', g: 'shoulders', pl: 'Rotacja zewnętrzna ramienia', en: 'External rotation', m: ['rotator'], h: ['reardelts'], r: [12, 20],
    o: { eq: ['cb', 'db', 'bd'], pos: ['stand', 'lying'], side: ['one', 'both'] }, k: 'stożek rotatorów rotator cuff',
    how: ['Łokieć przy boku zgięty 90°, obracaj przedramię na zewnątrz, lekki ciężar.', 'Elbow at the side bent 90°, rotate the forearm out, light weight.'] },
  { id: 'bench-dip', akaEn: 'bench dips, chair dips', aka: 'dipy na ławce, pompki tyłem', g: 'triceps', pl: 'Pompki w podporze tyłem', en: 'Bench dip', u: 'reps', m: ['triceps'], h: ['chest', 'shoulders'], r: [8, 15],
    o: { eq: ['bw', 'pl'] }, uq: { pl: 'kg' }, how: ['Dłonie na ławce za plecami, zejdź do 90° w łokciu.', 'Hands on a bench behind you, lower to 90° at the elbow.'] },
  { id: 'tate-press', akaEn: 'Tate press, elbows-out extension', aka: 'Tate', g: 'triceps', pl: 'Wyciskanie Tate', en: 'Tate press', m: ['triceps'], r: [10, 12],
    o: { eq: ['db'], angle: ['flat', 'incline'] }, how: ['Hantle nad klatką, łokcie na boki, opuszczaj główki hantli do klatki.', 'Dumbbells over the chest, elbows out, lower the heads to the chest.'] },
  { id: 'wrist-roller', akaEn: 'wrist roller', aka: 'zwijanie ciężarka, wałek do nadgarstków', g: 'forearms', pl: 'Zwijanie linki z ciężarem', en: 'Wrist roller', m: ['forearms', 'forearmext'], h: ['brachiorad'], r: [2, 5],
    o: { eq: ['pl'] }, how: ['Ręce wyprostowane przed sobą, nawijaj linkę obracając nadgarstki.', 'Arms straight in front, wind the rope by turning the wrists.'] },
  { id: 'plate-pinch', akaEn: 'pinch grip, plate pinches', aka: 'szczypanie talerzy', g: 'forearms', pl: 'Trzymanie talerzy w palcach', en: 'Plate pinch', u: 's', m: ['forearms'], r: [20, 45],
    o: { eq: ['pl'] }, how: ['Ściśnij dwa talerze gładką stroną na zewnątrz i trzymaj.', 'Pinch two plates smooth side out and hold.'] },
  { id: 'goblet-squat', akaEn: 'goblet squat, DB squat, KB squat', aka: 'goblet, przysiad z kettlebell, sumo z hantlą', g: 'quads', pl: 'Przysiad z hantlami lub kettlebell', en: 'Dumbbell or kettlebell squat', m: ['quads', 'glutes'], h: ['adductors', 'abs'], r: [8, 15],
    o: { eq: ['db', 'kb'], stance: ['normal', 'wide'] }, x: { 'stance:wide': { m: ['adductors'] } }, v: [['goblet', 'goblet (ciężar przy klatce)', 'goblet'], ['sides', 'hantle po bokach', 'dumbbells at the sides']],
    hw: { 'v:sides': ['Ciężary wzdłuż boków, plecy proste, schodź głęboko.', 'Weights at the sides, flat back, go deep.'] },
    how: ['Ciężar przy klatce, łokcie między kolanami na dole.', 'Weight at the chest, elbows between the knees at the bottom.'] },
  { id: 'belt-squat', akaEn: 'belt squat', aka: 'belt squat, przysiad z pasem', g: 'quads', pl: 'Przysiad z pasem (belt squat)', en: 'Belt squat', m: ['quads', 'glutes'], h: ['adductors'], r: [8, 12],
    o: { eq: ['mc', 'pl'] }, how: ['Ciężar na pasie przy biodrach – plecy nie są obciążone.', 'Load on a hip belt – the spine is not loaded.'] },
  { id: 'pistol', akaEn: 'pistols, single-leg squat', aka: 'pistolet', g: 'quads', pl: 'Przysiad na jednej nodze (pistolet)', en: 'Pistol squat', u: 'reps', m: ['quads', 'glutes'], h: ['abductors', 'abs'], r: [3, 10],
    o: { eq: ['bw', 'db', 'kb'] }, uq: { db: 'kg', kb: 'kg' }, v: [['free', 'swobodnie', 'free'], ['box', 'na ławkę', 'to a box']],
    hw: { 'v:box': ["Na jednej nodze usiądź na ławce, druga prosto przed sobą, wstań bez odbicia.", "On one leg sit down onto a bench, other leg straight ahead, stand up without bouncing."] },
    how: ['Druga noga prosto przed sobą, zejdź jak najniżej z kontrolą.', 'Other leg straight in front, lower as deep as you control.'] },
  { id: 'cossack', akaEn: 'Cossacks, side squat', aka: 'kozacki', g: 'quads', pl: 'Przysiad kozacki', en: 'Cossack squat', u: 'reps', m: ['quads', 'adductors'], h: ['glutes'], r: [6, 12],
    o: { eq: ['bw', 'db', 'kb'] }, uq: { db: 'kg', kb: 'kg' }, how: ['Szeroki rozkrok, schodź na jedną nogę, druga prosta z palcami w górę.', 'Wide stance, sit onto one leg, the other straight with toes up.'] },
  { id: 'reverse-nordic', akaEn: 'reverse Nordics', aka: 'odwrotne nordyki', g: 'quads', pl: 'Odwrotne uginanie nordyckie', en: 'Reverse Nordic', u: 'reps', m: ['quads'], r: [6, 12],
    o: { eq: ['bw', 'pl', 'bd'] }, uq: { pl: 'kg' }, how: ['Klęcząc, odchylaj prosty tułów do tyłu i wróć siłą ud.', 'Kneeling, lean the straight torso back and return with the thighs.'] },
  { id: 'glute-ham', akaEn: 'GHR, GHD raise', aka: 'GHR, GHD', g: 'post', pl: 'Uginanie na GHD (glute-ham raise)', en: 'Glute-ham raise', u: 'reps', m: ['hamstrings'], h: ['glutes', 'calves'], r: [5, 10],
    o: { eq: ['bw', 'pl'] }, uq: { pl: 'kg' }, how: ['Na maszynie GHD: z poziomu podnieś tułów uginając kolana.', 'On a GHD: from horizontal, raise the torso by bending the knees.'] },
  { id: 'reverse-hyper', akaEn: 'reverse hypers', aka: 'reverse hyper', g: 'post', pl: 'Odwrotne wyprosty (reverse hyper)', en: 'Reverse hyperextension', m: ['glutes', 'hamstrings'], h: ['lowerback'], r: [10, 15],
    o: { eq: ['mc', 'bw', 'bd'] }, uq: { bw: 'reps' }, how: ['Leżąc przodem na ławce, unoś proste nogi do linii tułowia.', 'Lying face down on a bench, raise straight legs to body line.'] },
  { id: 'sit-up', akaEn: 'sit-ups, decline sit-ups', aka: 'brzuszki pełne, siady', g: 'core', pl: 'Brzuszki', en: 'Sit-up', u: 'reps', m: ['abs'], h: ['hipflex', 'obliques'], r: [10, 20],
    o: { eq: ['bw', 'pl', 'db'], pos: ['lying', 'incline'] }, uq: { pl: 'kg', db: 'kg' }, how: ['Unoś cały tułów do siadu, stopy zablokowane.', 'Raise the whole torso to sitting, feet anchored.'] },
  { id: 'reverse-crunch', only: { 'eq:cb': { pos: ['lying'] } }, akaEn: 'reverse crunches, butt-ups', aka: 'rewersy, odwrotne brzuszki, świeca', g: 'core', pl: 'Odwrotne spięcia brzucha', en: 'Reverse crunch', u: 'reps', m: ['abs'], h: ['obliques'], r: [10, 20],
    o: { eq: ['bw', 'cb'], pos: ['lying', 'incline'] }, uq: { cb: 'kg' }, v: [['classic', 'klasycznie', 'classic'], ['vertical', 'świeca (biodra w górę)', 'vertical hip raise']], hw: { 'v:vertical': ["Nogi w pionie, unoś biodra prosto w górę (świeca), powoli opuszczaj.", "Legs vertical, lift the hips straight up (candle), lower slowly."] },
    how: ['Leżąc, podwijaj miednicę i kolana do klatki.', 'Lying, roll the pelvis and knees towards the chest.'] },
  { id: 'v-up', akaEn: 'V-ups, jackknives', aka: 'scyzoryk, scyzoryki', g: 'core', pl: 'Scyzoryki (V-up)', en: 'V-up', u: 'reps', m: ['abs'], h: ['hipflex'], r: [8, 15],
    o: { eq: ['bw', 'db', 'pl'] }, uq: { db: 'kg', pl: 'kg' }, how: ['Jednocześnie unieś proste nogi i tułów, dłonie do stóp.', 'Lift straight legs and torso together, hands to feet.'] },
  { id: 'bicycle', akaEn: 'bicycles, bicycle crunches', aka: 'rowerek', g: 'core', pl: 'Rowerek', en: 'Bicycle crunch', u: 'reps', m: ['obliques', 'abs'], h: ['hipflex'], r: [10, 20],
    o: { eq: ['bw'] }, how: ['Łokieć do przeciwnego kolana, druga noga prostuje się.', 'Elbow to the opposite knee, the other leg straightens.'] },
  { id: 'dead-bug', akaEn: 'dead bugs', aka: 'robak', g: 'core', pl: 'Martwy robak (dead bug)', en: 'Dead bug', u: 'reps', m: ['abs'], h: ['obliques'], r: [8, 15],
    o: { eq: ['bw', 'db', 'bd'] }, how: ['Lędźwia przy podłodze, prostuj przeciwną rękę i nogę.', 'Lower back on the floor, extend the opposite arm and leg.'] },
  { id: 'hollow', akaEn: 'hollow body, hollow hold, hollow rocks', aka: 'łódka, hollow', g: 'core', pl: 'Łódka (hollow hold)', en: 'Hollow hold', u: 's', m: ['abs'], h: ['hipflex'], r: [20, 45],
    o: { eq: ['bw', 'pl'] }, v: [['hold', 'trzymanie', 'hold'], ['rock', 'kołysanie (hollow rock)', 'hollow rock']], hw: { 'v:rock': ["W pozycji hollow kołysz się jak kołyska, lędźwia dalej przy podłodze.", "In the hollow position rock like a cradle, lower back stays down."] },
    how: ['Lędźwia przy podłodze, nogi i ramiona nisko nad ziemią.', 'Lower back down, legs and arms low above the floor.'] },
  { id: 'landmine-rot', akaEn: 'landmine 180s, landmine twist', aka: 'obroty miny, landmine 180', g: 'core', pl: 'Obroty landmine', en: 'Landmine rotation', m: ['obliques'], h: ['abs', 'shoulders'], r: [8, 12],
    o: { eq: ['bb'] }, how: ['Ręce proste nad głową, prowadź koniec sztangi łukiem od biodra do biodra.', 'Arms straight, move the bar end in an arc hip to hip.'] },
  { id: 'oblique-crunch', only: { 'eq:bw': { pos: ['lying', 'sidelying', 'deg45', 'roman'] }, 'eq:cb': { pos: ['stand'] }, 'eq:db': { pos: ['roman'] }, 'eq:pl': { pos: ['roman'] } }, akaEn: 'oblique crunches, side crunches, side jackknife, Roman chair side bend', aka: 'skośne, scyzoryk bokiem (leżąc bokiem), skłony bokiem na ławce rzymskiej', g: 'core', pl: 'Spięcia skośne', en: 'Oblique crunch', u: 'reps', m: ['obliques'], h: ['abs'], r: [10, 20],
    o: { eq: ['bw', 'cb', 'db', 'pl'], pos: ['lying', 'sidelying', 'stand', 'deg45', 'roman'] }, uq: { cb: 'kg', db: 'kg', pl: 'kg' }, how: ['Leżąc, skręć tułów i zbliż łokieć do przeciwnego kolana, bez szarpania szyją.', 'Lying, twist and bring the elbow to the opposite knee, no neck pulling.'] },
  { id: 'power-clean', akaEn: 'cleans, hang clean', aka: 'zarzut', g: 'full', pl: 'Zarzut siłowy (power clean)', en: 'Power clean', m: ['glutes', 'hamstrings', 'quads', 'traps'], h: ['upperback', 'shoulders', 'lowerback', 'calves', 'forearms'], r: [2, 5],
    o: { eq: ['bb', 'db', 'kb'] }, v: [['floor', 'z podłogi', 'from the floor'], ['hang', 'ze zwisu', 'hang']],
    hw: { 'v:hang': ['Z zawieszenia nad kolanami: wybicie bioder, łokcie szybko pod sztangę, przyjmij na barki.', 'From the hang above the knees: hip drive, elbows fast under, catch on the shoulders.'] },
    how: ['Wybuchowy wyprost bioder, szybko podbij łokcie i przyjmij sztangę na barki.', 'Explosive hip extension, fast elbows, catch on the shoulders.'] },
  { id: 'snatch', akaEn: 'snatch, power snatch', aka: 'rwanie', g: 'full', pl: 'Rwanie', en: 'Snatch', m: ['glutes', 'hamstrings', 'quads', 'shoulders', 'traps'], h: ['upperback', 'lowerback', 'triceps', 'abs'], r: [1, 3],
    o: { eq: ['bb', 'db', 'kb'] }, v: [['power', 'siłowe', 'power'], ['full', 'pełne', 'full'], ['hang', 'ze zwisu', 'hang']],
    hw: { 'v:hang': ['Z zawieszenia nad kolanami: wybicie bioder i sztanga jednym ruchem nad głowę.', 'From the hang above the knees: hip drive and the bar overhead in one move.'], 'eq:db': ['Hantel z podłogi jednym ruchem nad głowę, ręka prosta.', 'Dumbbell from the floor overhead in one move, arm straight.'], 'eq:kb': ['Kettlebell z podłogi jednym ruchem nad głowę, ręka prosta.', 'Kettlebell from the floor overhead in one move, arm straight.'] },
    how: ['Jednym ruchem z podłogi nad głowę; sztanga szerokim chwytem.', 'From the floor to overhead in one move; barbell with a wide grip.'] },
  { id: 'clean-jerk', akaEn: 'C&J, clean and jerk', aka: 'podrzut', g: 'full', pl: 'Podrzut', en: 'Clean and jerk', m: ['glutes', 'quads', 'shoulders', 'hamstrings'], h: ['traps', 'triceps', 'upperback', 'abs'], r: [1, 3],
    o: { eq: ['bb', 'kb'] }, how: ['Zarzut na klatkę, potem wybicie nogami i wyrzut nad głowę.', 'Clean to the shoulders, then dip, drive and jerk overhead.'] },
  { id: 'thruster', akaEn: 'thrusters', aka: 'thrustery', g: 'full', pl: 'Przysiad z wyciśnięciem (thruster)', en: 'Thruster', m: ['quads', 'shoulders', 'glutes'], h: ['triceps', 'abs'], r: [6, 12],
    o: { eq: ['bb', 'db', 'kb'] }, how: ['Przysiad przedni i z wyjścia od razu wyciśnij nad głowę.', 'Front squat and press overhead straight out of the bottom.'] },
  { id: 'tgu', akaEn: 'TGU, get-ups', aka: 'TGU, get-up', g: 'full', pl: 'Tureckie wstawanie (Turkish get-up)', en: 'Turkish get-up', m: ['shoulders', 'abs', 'obliques'], h: ['rotator', 'glutes', 'triceps', 'quads'], r: [1, 5],
    o: { eq: ['kb', 'db'] }, how: ['Ciężar cały czas nad głową, krok po kroku z leżenia do stania i z powrotem.', 'Weight always overhead, step by step from lying to standing and back.'] },
  { id: 'sled-push', akaEn: 'sled, prowler push', aka: 'sanie, prowler', g: 'full', pl: 'Pchanie i ciągnięcie sań', en: 'Sled push and pull', u: 's', m: ['quads', 'glutes', 'calves'], h: ['hamstrings', 'shoulders', 'triceps'], r: [15, 40],
    o: { eq: ['mc'] }, v: [['push', 'pchanie', 'push'], ['pull', 'ciągnięcie tyłem', 'backward drag']], hw: { 'v:pull': ["Tyłem do sań, linka w dłoniach, krótkie kroki do tyłu na ugiętych nogach.", "Facing the sled, rope in the hands, short steps backwards on bent legs."] },
    how: ['Tułów pochylony, krótkie mocne kroki.', 'Lean forward, short powerful steps.'] },
  { id: 'burpee', akaEn: 'burpees', aka: 'burpees, padnij-powstań', g: 'full', pl: 'Padnij-powstań (burpees)', en: 'Burpee', u: 'reps', m: ['quads', 'chest'], h: ['shoulders', 'triceps', 'glutes', 'abs'], r: [10, 20],
    o: { eq: ['bw'] }, how: ['Przysiad, wyrzut nóg do podporu, pompka, powrót i wyskok.', 'Squat, kick back to a plank, push-up, back and jump.'] },
  { id: 'battle-ropes', akaEn: 'battle ropes, ropes', aka: 'liny', g: 'full', pl: 'Liny bojowe', en: 'Battle ropes', u: 's', m: ['shoulders'], h: ['forearms', 'abs', 'biceps'], r: [20, 40],
    o: { eq: ['bw'] }, how: ['Szybkie fale linami na zmianę, kolana lekko ugięte.', 'Fast alternating waves, soft knees.'] },
  { id: 'kb-snatch', akaEn: 'KB snatch', aka: 'rwanie kulą', g: 'full', pl: 'Rwanie kettlebell', en: 'Kettlebell snatch', m: ['glutes', 'hamstrings', 'shoulders'], h: ['traps', 'forearms', 'abs'], r: [5, 15],
    o: { eq: ['kb', 'db'] }, how: ['Swing jednorącz zakończony nad głową z prostą ręką.', 'One-arm swing finished overhead with a straight arm.'] },
  // ---------- added Dec 16 2026 (owner: more exercises, variants, calisthenics) ----------
  { id: 'jefferson-curl', akaEn: 'Jefferson curl, spine curl', aka: 'jefferson, zwijanie kręgosłupa', g: 'post', pl: 'Skłon Jeffersona (Jefferson curl)', en: 'Jefferson curl', m: ['lowerback', 'hamstrings'], h: ['glutes'], r: [8, 12],
    o: { eq: ['bb', 'db', 'kb', 'bw'] }, uq: { bw: 'reps' }, how: ['Lekki ciężar, na podwyższeniu zwijaj kręgosłup kręg po kręgu w dół, powoli wróć.', 'Light weight, on a box roll the spine down one vertebra at a time, come back slowly.'] },
  { id: 'landmine-squat', akaEn: 'landmine squat', aka: 'przysiad z miną, landmine', g: 'quads', pl: 'Przysiad landmine', en: 'Landmine squat', m: ['quads', 'glutes'], h: ['adductors', 'abs', 'upperback'], r: [8, 12],
    o: { eq: ['bb'] }, how: ['Koniec sztangi przy klatce, łokcie w dół, schodź głęboko z tułowiem w górze.', 'Bar end at the chest, elbows down, squat deep with the chest up.'] },
  { id: 'handstand', akaEn: 'handstand, wall handstand, handstand hold', aka: 'stanie na rękach, świeca na rękach', g: 'shoulders', pl: 'Stanie na rękach', en: 'Handstand hold', u: 's', m: ['shoulders'], h: ['sidedelts', 'triceps', 'traps', 'abs'], r: [15, 45],
    o: { eq: ['bw'] }, v: [['wall', 'przy ścianie', 'against a wall'], ['free', 'bez ściany', 'freestanding']],
    hw: { 'v:free': ['Dłonie na szerokość barków, palce mocno w podłogę, ciało w jednej linii – łap równowagę palcami.', 'Hands shoulder width, fingers pressing the floor, body in one line – balance with the fingers.'] },
    how: ['Brzuchem lub plecami do ściany, ręce proste, barki przy uszach, ciało w jednej linii.', 'Chest or back to the wall, straight arms, shoulders by the ears, body in one line.'] },
  { id: 'front-lever', akaEn: 'front lever, tuck front lever, front lever raise', aka: 'front lever, dźwignia przednia', g: 'back', pl: 'Front lever (dźwignia przednia)', en: 'Front lever', u: 's', m: ['lats', 'abs'], h: ['upperback', 'shoulders', 'triceps'], r: [5, 20],
    o: { eq: ['bw'] }, v: [['tuck', 'skulony (tuck)', 'tuck'], ['adv', 'jedna noga prosta', 'one leg straight'], ['full', 'pełny', 'full']],
    hw: { 'v:full': ['Proste ręce, całe ciało w poziomie pod drążkiem, biodra nie opadają.', 'Straight arms, the whole body level under the bar, hips do not sag.'], 'v:adv': ['Jedna noga skulona, druga prosta w linii z tułowiem, ręce proste.', 'One leg tucked, the other straight in line with the body, arms straight.'] },
    how: ['W zwisie na prostych rękach unieś tułów do poziomu, kolana przy klatce, łopatki w dół.', 'Hanging on straight arms, raise the body level, knees to the chest, shoulder blades down.'] },
  { id: 'planche-lean', akaEn: 'planche lean, pseudo planche', aka: 'planche, pochylenie planche', g: 'shoulders', pl: 'Pochylenie planche (planche lean)', en: 'Planche lean', u: 's', m: ['shoulders', 'chest'], h: ['triceps', 'abs', 'biceps'], r: [10, 30],
    o: { eq: ['bw'] }, how: ['W podporze na prostych rękach, palce do tyłu lub w bok, przesuń barki daleko przed dłonie.', 'In a straight-arm plank, fingers back or out, move the shoulders far in front of the hands.'] },
  // ---------- neck + abductors (Dec 16 2026, owner: more muscles, neck too) ----------
  { id: 'neck', only: { 'eq:pl': { v: ['flex', 'ext'] } }, akaEn: 'neck curl, neck extension, neck flexion, neck side bend, neck training', aka: 'szyja, kark, wzmacnianie szyi, neck curl', g: 'back', pl: 'Ćwiczenia szyi', en: 'Neck training', m: ['neck'], h: ['traps'], r: [12, 20],
    o: { eq: ['pl', 'bw'] }, uq: { bw: 'reps' }, v: [['flex', 'zginanie w przód (leżąc na plecach)', 'flexion (lying on the back)'], ['ext', 'prostowanie w tył (leżąc przodem)', 'extension (lying face down)', { h: ['upperback'] }], ['side', 'skłon w bok', 'side bend']],
    hw: { 'v:ext': ['Leżąc przodem, głowa poza ławką, talerz na potylicy – unoś głowę do linii ciała i powoli opuść.', 'Face down, head past the bench, plate on the back of the head – lift the head in line and lower slowly.'], 'v:side': ['Bokiem, ucho do barku i z powrotem, powoli, bez szarpania. Lekki opór dłonią.', 'Ear to the shoulder and back, slowly, no jerking. Light resistance with the hand.'] },
    how: ['Leżąc na plecach, głowa poza ławką, talerz na czole na ręczniku – brodę do klatki, powoli wróć. Lekko i spokojnie.', 'On the back, head past the bench, plate on a towel on the forehead – chin to the chest, back slowly. Light and calm.'] },
  { id: 'band-walk', akaEn: 'band walk, monster walk, lateral band walk, crab walk', aka: 'chodzenie bokiem z gumą, monster walk, spacer kraba', g: 'post', pl: 'Chodzenie bokiem z gumą (monster walk)', en: 'Band walk', u: 'reps', m: ['abductors'], h: ['glutes', 'quads'], r: [10, 20],
    o: { eq: ['bd'] }, v: [['side', 'bokiem', 'side'], ['monster', 'po skosie w przód (monster walk)', 'forward diagonal (monster walk)']],
    how: ['Guma nad kolanami lub na kostkach, półprzysiad, kroki w bok bez zbliżania stóp do siebie.', 'Band above the knees or at the ankles, half squat, step sideways without the feet meeting.'] },
]

// basic-plan exercises: the same choice returns the plan's own name, so its history continues
/** @type {Record<string, [string, Record<string, string>]>} */
export const ALIASES = {
  'Wyciskanie sztangi na ławce płaskiej': ['bench-press', { eq: 'bb', angle: 'flat', width: 'normal' }],
  'Wyciskanie hantli na ławce skośnej': ['bench-press', { eq: 'db', angle: 'incline', width: 'normal' }],
  'Wyciskanie na skosie na Smithie': ['bench-press', { eq: 'sm', angle: 'incline', width: 'normal' }],
  'Rozpiętki na bramie z dołu do góry': ['fly', { eq: 'cb', v: 'lowhigh' }],
  'Rozpiętki na maszynie (butterfly)': ['fly', { eq: 'mc' }],
  'Unoszenie hantli bokiem': ['lateral-raise', { eq: 'db', pos: 'stand', side: 'both' }],
  'Unoszenie ramienia bokiem na wyciągu': ['lateral-raise', { eq: 'cb', pos: 'stand', side: 'one' }],
  'Wyciskanie francuskie leżąc': ['skull-crusher', { eq: 'ez', angle: 'flat' }],
  'Prostowanie ramion na wyciągu nad głową': ['overhead-ext', { eq: 'cb', pos: 'stand', side: 'both', v: 'rope' }],
  'Wiosłowanie hantlem jednorącz z podparciem': ['db-row', { eq: 'db', pos: 'bench', side: 'one' }],
  'Wiosłowanie na wyciągu dolnym szerokim chwytem': ['cable-row', { eq: 'cb', grip: 'over', width: 'wide', side: 'both' }],
  'Ściąganie drążka szerokim chwytem': ['lat-pulldown', { eq: 'cb', grip: 'over', width: 'wide', side: 'both' }],
  'Face pull na wyciągu': ['face-pull', { eq: 'cb', pos: 'stand' }],
  'Uginanie ramion z hantlami na ławce skośnej': ['curl', { eq: 'db', pos: 'incline', grip: 'under', side: 'both' }],
  'Uginanie ramion z hantlami chwytem młotkowym': ['curl', { eq: 'db', pos: 'stand', grip: 'neutral', side: 'both' }],
  'Unoszenie nóg w podporze na poręczach': ['leg-raise', { eq: 'bw', pos: 'captain', v: 'bent' }],
  'Allahy – spięcia brzucha na wyciągu': ['crunch', { eq: 'cb', pos: 'kneel' }],
  'Przysiad Zerchera': ['squat', { eq: 'bb', stance: 'normal', v: 'zercher' }],
  'Martwy ciąg rumuński': ['rdl', { eq: 'bb', v: 'rdl' }],
  'Prostowanie nóg na maszynie': ['leg-extension', { eq: 'mc', side: 'both' }],
  'Uginanie nóg siedząc na maszynie': ['leg-curl', { eq: 'mc', pos: 'seat', side: 'both' }],
  'Wspięcia na palce stojąc': ['calf-raise', { eq: 'mc', pos: 'stand', side: 'both' }],
  'Wspięcia na palce siedząc': ['calf-raise', { eq: 'mc', pos: 'seat', side: 'both' }],
  'Pallof press na wyciągu': ['pallof', { eq: 'cb', pos: 'stand' }],
  'Wyciskanie sztangi siedząc z oparciem': ['ohp', { eq: 'bb', pos: 'seat', side: 'both' }],
  'Seal row – wiosłowanie leżąc na ławce': ['seal-row', { eq: 'bb' }],
  'Odwrotne rozpiętki na maszynie (reverse butterfly)': ['reverse-fly', { eq: 'mc' }],
  'Wiosłowanie sztangą T (T-bar)': ['tbar-row', { eq: 'tb', pos: 'bent', grip: 'neutral', width: 'close' }],
  'Podciąganie nachwytem (wspomagane)': ['pull-up', { eq: 'as', grip: 'over', width: 'normal' }],
}

export const byId = Object.fromEntries(BASES.map(b => [b.id, b]))
const label = (ax, k, en) => AXES[ax].v[k][en ? 1 : 0]

// cues for equipment / positions that set the exercise up differently (Dec 10 2026: the description must follow a swap
// to a machine, cable or band). Added after each base's own hw, so the base's more specific cues still win.
const HW_MORE = {
  crunch: [
    ['eq:mc', 'Siedząc na maszynie, stopy pod wałkami, chwyć uchwyty przy głowie i zwijaj tułów w dół, biodra nieruchome.', 'Seated on the machine, feet under the pads, hold the handles by your head and curl the torso down, hips still.'],
    ['eq:cb+pos:stand', 'Stojąc tyłem do górnego wyciągu, lina przy głowie – zwijaj tułów w dół, biodra nie odjeżdżają do tyłu.', 'Standing with your back to the high pulley, rope by the head – curl the torso down, hips don’t move back.'],
    ['eq:cb+pos:seat', 'Siedząc tyłem do górnego wyciągu, lina przy głowie – zwijaj tułów do ud, pośladki na ławce.', 'Seated with your back to the high pulley, rope by the head – curl the torso to the thighs, glutes on the bench.'],
    ['pos:ball', 'Lędźwia na piłce, stopy szeroko na ziemi – zwijaj tułów w górę i powoli wracaj do rozciągnięcia.', 'Lower back on the ball, feet wide on the floor – curl up and slowly return to the stretch.'],
    ['pos:incline', 'Na ławce skośnej głową w dół, stopy zablokowane – zwijaj tułów, unosząc łopatki, bez siadania do końca.', 'Head down on an incline bench, feet locked – curl up, lifting the shoulder blades, without sitting all the way up.'],
    ['eq:pl+v:classic', 'Talerz na klatce, kolana ugięte – odrywaj tylko łopatki, lędźwie nieruchomo, pauza na górze, powoli w dół.', 'Plate on the chest, knees bent – lift only the shoulder blades, lower back still, pause at the top, lower slowly.'],
    ['eq:pl', 'Talerz na klatce – zwijaj tułów kręg po kręgu, wydech na górze.', 'Plate on the chest – curl the spine one vertebra at a time, exhale at the top.']],
  'leg-raise': [
    ['eq:db+pos:hang', 'W zwisie na drążku, hantelek ściśnięty między stopami – unoś nogi i podwiń miednicę, bez bujania.', 'Hanging from the bar, a light dumbbell between the feet – raise the legs and tuck the pelvis, no swinging.'],
    ['eq:db', 'W podporze na poręczach, hantelek ściśnięty między stopami – unoś nogi i podwiń miednicę.', 'Captain’s chair, a light dumbbell between the feet – raise the legs and tuck the pelvis.'],
    ['pos:hang', 'W zwisie na drążku, barki aktywne – unoś nogi i podwiń miednicę, bez bujania.', 'Hanging from the bar, shoulders active – raise the legs and tuck the pelvis, no swinging.'],
    ['pos:captain', 'W podporze na poręczach, plecy przy oparciu – unoś nogi i podwiń miednicę na górze.', 'On the captain’s chair, back against the pad – raise the legs and tuck the pelvis at the top.']],
  plank: [['eq:pl', 'Talerz na plecach (niech ktoś go położy) – ciało w linii, pośladki i brzuch napięte.', 'Plate on your back (have someone place it) – body in a line, glutes and abs tight.']],
  'ab-wheel': [['eq:bb', 'Sztanga z okrągłymi talerzami zamiast kółka – z kolan roluj w przód, plecy zaokrąglone, nie zapadaj się w lędźwiach.', 'A barbell with round plates instead of a wheel – roll out from the knees, back rounded, don’t sag at the lower back.']],
  pallof: [['eq:bd', 'Bokiem do gumy zaczepionej na wysokości klatki – wypchnij przed siebie, pauza 2 s, nie daj się obrócić.', 'Side-on to a band anchored at chest height – press out, pause 2 s, don’t let it turn you.']],
  'russian-twist': [
    ['eq:pl', 'Siedząc, stopy w górze, talerz przed klatką – skręcaj tułów na boki, talerz prawie do podłogi.', 'Seated, feet up, plate in front of the chest – twist side to side, plate almost to the floor.'],
    ['eq:db', 'Siedząc, stopy w górze, hantel trzymany oburącz – skręcaj tułów na boki.', 'Seated, feet up, dumbbell held in both hands – twist side to side.']],
  'side-bend': [['eq:cb', 'Bokiem do dolnego wyciągu, uchwyt w bliższej ręce – przechyl się do wyciągu i wróć, spinając drugi bok.', 'Side-on to the low pulley, handle in the near hand – lean towards the pulley and come back up with the other side.']],
  'sit-up': [['eq:pl', 'Talerz na klatce, stopy zablokowane – unoś cały tułów do siadu i powoli wracaj.', 'Plate on the chest, feet locked – sit all the way up and lower slowly.'], ['eq:db', 'Hantel przy klatce, stopy zablokowane – unoś cały tułów do siadu i powoli wracaj.', 'Dumbbell at the chest, feet locked – sit all the way up and lower slowly.']],
  'reverse-crunch': [['eq:cb', 'Leżąc nogami do dolnego wyciągu, pasek na stopach – podwijaj miednicę i kolana do klatki.', 'Lying with the feet towards the low pulley, strap on the feet – curl the pelvis and knees to the chest.']],
  'v-up': [['eq:db', 'Hantel w dłoniach – jednocześnie unieś proste nogi i tułów, hantel do stóp.', 'Dumbbell in the hands – raise straight legs and torso together, dumbbell to the feet.'], ['eq:pl', 'Talerz w dłoniach – jednocześnie unieś proste nogi i tułów, talerz do stóp.', 'Plate in the hands – raise straight legs and torso together, plate to the feet.']],
  'dead-bug': [['eq:db', 'Lekkie hantle nad barkami, lędźwia przy podłodze – prostuj przeciwną rękę i nogę.', 'Light dumbbells above the shoulders, lower back down – extend the opposite arm and leg.'], ['eq:bd', 'Guma trzymana nad barkami i napięta – lędźwia przy podłodze, prostuj przeciwną rękę i nogę.', 'Hold a taut band above the shoulders – lower back down, extend the opposite arm and leg.']],
  hollow: [['eq:pl', 'Talerz w wyprostowanych rękach za głową – lędźwia przy podłodze, nogi i ramiona nisko nad ziemią.', 'Plate in straight arms behind the head – lower back down, legs and arms low above the floor.']],
  'oblique-crunch': [
    ['eq:cb', 'Stojąc bokiem do górnego wyciągu, uchwyt przy głowie – skręć i zwiń tułów w dół do przeciwnego biodra.', 'Side-on to the high pulley, handle by the head – twist and curl the torso down towards the far hip.'],
    ['eq:db', 'Bokiem na ławce rzymskiej, biodro na poduszce, hantel przy klatce – opuść tułów w dół i unieś bokiem w górę.', 'Sideways on a Roman chair, hip on the pad, dumbbell at the chest – lower the torso and raise it sideways.'],
    ['eq:pl', 'Bokiem na ławce rzymskiej, biodro na poduszce, talerz przy klatce – opuść tułów w dół i unieś bokiem w górę.', 'Sideways on a Roman chair, hip on the pad, plate at the chest – lower the torso and raise it sideways.'],
    ['pos:roman', 'Bokiem na ławce rzymskiej, biodro na poduszce, ręce przy klatce – opuść tułów w dół i unieś bokiem w górę.', 'Sideways on a Roman chair, hip on the pad, hands on the chest – lower the torso and lift it sideways.'],
    ['pos:deg45', 'Bokiem na ławce 45°, biodro na poduszce – opuść tułów w dół i unieś bokiem w górę.', 'Sideways on a 45° bench, hip on the pad – lower the torso and lift it sideways.'],
    ['pos:sidelying', 'Leżąc bokiem, ręka za głową – unoś tułów bokiem, zbliżając żebra do biodra.', 'Lying on your side, hand behind the head – lift the torso sideways, ribs towards the hip.']],
  wipers: [['eq:db', 'Leżąc, hantel w wyprostowanych rękach nad klatką, nogi w górze – opuszczaj je na boki bez odrywania łopatek.', 'Lying, dumbbell in straight arms above the chest, legs up – lower them side to side without lifting the shoulder blades.']],
  fly: [
    ['eq:mc', 'Na maszynie (butterfly): plecy przy oparciu, uchwyty na wysokości klatki, łokcie lekko zgięte – zbliżaj ręce łukiem.', 'On the machine (pec deck): back on the pad, handles at chest height, elbows slightly bent – bring the arms together in an arc.'],
    ['eq:cb', 'Między wyciągami, krok w przód, łokcie lekko zgięte – zbliżaj uchwyty łukiem przed klatką.', 'Between the pulleys, a step forward, elbows slightly bent – bring the handles together in an arc in front of the chest.']],
  pullover: [
    ['eq:cb', 'Przodem do górnego wyciągu, drążek lub lina, ręce prawie proste – ściągaj łukiem do ud.', 'Facing the high pulley, bar or rope, arms nearly straight – pull down in an arc to the thighs.'],
    ['eq:mc', 'Na maszynie, łokcie na poduszkach – prowadź je łukiem w dół do tułowia.', 'On the machine, elbows on the pads – drive them down in an arc to the torso.']],
  shrug: [
    ['eq:mc', 'Na maszynie, barki pod poduszkami – unoś barki prosto w górę, pauza, bez kręcenia.', 'On the machine, shoulders under the pads – lift straight up, pause, no rolling.'],
    ['eq:cb', 'Przy dolnym wyciągu, uchwyt lub drążek – barki prosto w górę do uszu, pauza.', 'At the low pulley, handles or bar – shoulders straight up to the ears, pause.']],
  'face-pull': [['eq:bd', 'Guma zaczepiona na wysokości twarzy – ciągnij do czoła, łokcie wysoko, na końcu kciuki do tyłu.', 'Band anchored at face height – pull to the forehead, elbows high, thumbs back at the end.']],
  'reverse-fly': [
    ['eq:db+pos:chest', 'Klatką na ławce skośnej, hantle w dół – rozkładaj ręce szeroko do tyłu, prawie proste.', 'Chest on an incline bench, dumbbells hanging – open the arms wide and back, nearly straight.'],
    ['eq:db', 'W opadzie tułowia, plecy proste – rozkładaj hantle szeroko na boki, ręce prawie proste.', 'Bent over, back straight – raise the dumbbells wide to the sides, arms nearly straight.'],
    ['eq:cb', 'Między wyciągami, linki skrzyżowane (lewa ręka – prawy wyciąg) – rozkładaj ręce szeroko do tyłu.', 'Between the pulleys, cables crossed (left hand – right pulley) – open the arms wide and back.']],
  'back-extension': [['eq:mc', 'Na maszynie, plecy przy oparciu – prostuj tułów do linii prostej, bez przeprostu.', 'On the machine, back against the pad – extend to a straight line, no hyperextension.'], ['eq:pl', 'Talerz przy klatce – zginaj w biodrach i wracaj do linii prostej, bez przeprostu.', 'Plate at the chest – bend at the hips and return to a straight line, no hyperextension.']],
  'lateral-raise': [
    ['eq:cb', 'Bokiem do dolnego wyciągu, uchwyt w dalszej ręce – unoś bokiem do wysokości barku, łokieć prowadzi.', 'Side-on to the low pulley, handle in the far hand – raise out to shoulder height, elbow leading.'],
    ['eq:bd', 'Stojąc na gumie – unoś ręce bokiem do wysokości barków, łokieć prowadzi.', 'Standing on the band – raise the arms out to shoulder height, elbow leading.']],
  'front-raise': [
    ['eq:cb', 'Tyłem do dolnego wyciągu, uchwyt między nogami – unoś przed siebie do wysokości barków, ramię prawie proste.', 'Back to the low pulley, handle between the legs – raise forward to shoulder height, arm nearly straight.'],
    ['eq:pl', 'Talerz trzymany oburącz – unoś przed siebie do wysokości barków, bez bujania.', 'Plate held in both hands – raise forward to shoulder height, no swinging.']],
  'upright-row': [['eq:cb', 'Przy dolnym wyciągu, drążek – ciągnij wzdłuż ciała, łokcie do wysokości barków, nie wyżej.', 'At the low pulley, bar – pull up along the body, elbows to shoulder height, no higher.']],
  curl: [
    ['eq:cb', 'Przodem do dolnego wyciągu, łokcie przy tułowiu – uginaj do końca i powoli opuszczaj.', 'Facing the low pulley, elbows by the sides – curl all the way up and lower slowly.'],
    ['eq:mc', 'Na maszynie, łokcie na poduszce w osi maszyny – uginaj do końca i powoli opuszczaj.', 'On the machine, elbows on the pad in line with the axis – curl all the way up and lower slowly.'],
    ['eq:bd', 'Stojąc na gumie, łokcie przy tułowiu – uginaj do końca, powoli w dół.', 'Standing on the band, elbows by the sides – curl all the way up, lower slowly.']],
  'overhead-ext': [
    ['eq:db', 'Hantel oburącz za głową, łokcie przy głowie – prostuj ręce nad głową, opuszczaj głęboko.', 'Dumbbell in both hands behind the head, elbows by the head – extend overhead, lower deep.'],
    ['eq:ez', 'Gryf łamany za głową, łokcie przy głowie – prostuj ręce nad głową, opuszczaj głęboko.', 'EZ bar behind the head, elbows by the head – extend overhead, lower deep.'],
    ['eq:mc', 'Na maszynie, łokcie na poduszce przy głowie – prostuj do końca, powoli wracaj.', 'On the machine, elbows on the pad by the head – extend fully, return slowly.']],
  'skull-crusher': [['eq:cb', 'Leżąc głową do dolnego wyciągu, drążek lub lina – ramiona nieruchome, prostuj tylko łokcie.', 'Lying with the head towards the low pulley, bar or rope – upper arms still, extend only the elbows.'], ['eq:db', 'Hantle w chwycie neutralnym, ramiona nieruchome – opuszczaj obok głowy i wypchnij.', 'Dumbbells in a neutral grip, upper arms still – lower beside the head and press up.']],
  kickback: [['eq:cb', 'W opadzie przy dolnym wyciągu, ramię wzdłuż tułowia – prostuj tylko łokieć do tyłu.', 'Bent over at the low pulley, upper arm along the torso – extend only the elbow back.']],
  'wrist-curl': [['eq:cb', 'Przedramiona na ławce przy dolnym wyciągu – ruch tylko w nadgarstku.', 'Forearms on a bench at the low pulley – move only the wrists.']],
  'hip-thrust': [
    ['eq:mc', 'Na maszynie, łopatki na oparciu, pas na biodrach – wypchnij biodra do linii prostej, pauza.', 'On the machine, shoulder blades on the pad, belt over the hips – drive the hips to a straight line, pause.'],
    ['eq:bd', 'Guma na biodrach przytrzymana dłońmi, łopatki na ławce – wypchnij biodra do linii prostej.', 'Band over the hips held down by the hands, shoulder blades on the bench – drive the hips to a straight line.'],
    ['eq:db', 'Hantel na biodrach, łopatki na ławce, broda w dół – wypchnij biodra do linii prostej.', 'Dumbbell on the hips, shoulder blades on the bench, chin down – drive the hips to a straight line.']],
  'glute-kickback': [
    ['eq:mc', 'Na maszynie, tułów na oparciu, stopa na płycie – pchaj nogą w tył, bez wyginania pleców.', 'On the machine, torso on the pad, foot on the plate – push the leg back without arching.'],
    ['eq:bd', 'W klęku podpartym, guma na stopie – noga w tył bez wyginania pleców.', 'On all fours, band around the foot – leg back without arching.']],
  'hip-abduction': [
    ['eq:cb', 'Bokiem do dolnego wyciągu, opaska na dalszej kostce – odwodź nogę w bok, tułów prosto.', 'Side-on to the low pulley, cuff on the far ankle – take the leg out to the side, torso upright.'],
    ['eq:bd+pos:seat', 'Siedząc, guma nad kolanami – rozsuwaj kolana na boki, pauza przy pełnym rozwarciu.', 'Seated, band above the knees – push the knees apart, pause wide open.'],
    ['eq:bd+pos:stand', 'Stojąc, guma na kostkach – odwodź nogę w bok, tułów prosto.', 'Standing, band around the ankles – take the leg out to the side, torso upright.'],
    ['pos:sidelying', 'Leżąc bokiem, dolna noga ugięta – unoś górną prostą nogę lekko w tył i w górę.', 'Lying on your side, bottom leg bent – lift the straight top leg slightly back and up.'],
    ['pos:kneel', 'W klęku podpartym – unoś ugiętą nogę w bok, biodra nieruchome.', 'On all fours – lift the bent leg out to the side, hips still.']],
  'hip-adduction': [['eq:cb', 'Bokiem do dolnego wyciągu, opaska na bliższej kostce – przyciągaj nogę przed drugą, kontrolowanie.', 'Side-on to the low pulley, cuff on the near ankle – pull the leg across in front of the other, controlled.']],
  'chest-press': [['eq:cb', 'Między wyciągami, uchwyty na wysokości klatki, krok w przód – wypychaj przed siebie.', 'Between the pulleys, handles at chest height, a step forward – press forward.']],
  'lat-pulldown': [['pos:kneel', 'Klęcząc przed górnym wyciągiem, tułów lekko w tył – drążek do górnej części klatki, łokcie w dół.', 'Kneeling in front of the high pulley, torso slightly back – bar to the upper chest, elbows down.'], ['eq:mc', 'Na maszynie, uda pod wałkami – ciągnij uchwyty w dół, łokcie do tułowia.', 'On the machine, thighs under the pads – pull the handles down, elbows to the torso.']],
  'rear-delt-row': [['eq:db', 'Klatką na ławce skośnej – ciągnij hantle łokciami szeroko, na wysokości barków.', 'Chest on an incline bench – row the dumbbells with the elbows wide, at shoulder height.'], ['eq:mc', 'Na maszynie, klatka przy oparciu – ciągnij łokcie szeroko do tyłu na wysokości barków.', 'On the machine, chest on the pad – pull the elbows wide and back at shoulder height.']],
  'y-raise': [['eq:cb', 'Przodem do dolnego wyciągu, linki skrzyżowane – unoś ręce w kształt litery Y, kciuki w górę.', 'Facing the low pulley, cables crossed – raise the arms into a Y, thumbs up.'], ['eq:bd', 'Stojąc na gumie – unoś ręce w kształt litery Y, kciuki w górę.', 'Standing on the band – raise the arms into a Y, thumbs up.']],
  'ext-rotation': [['eq:db', 'Leżąc bokiem, łokieć na biodrze zgięty 90° – obracaj przedramię w górę, lekki hantel.', 'Lying on your side, elbow on the hip bent 90° – rotate the forearm up, light dumbbell.'], ['eq:bd', 'Guma zaczepiona z boku, łokieć przy boku zgięty 90° – obracaj przedramię na zewnątrz.', 'Band anchored at the side, elbow at the side bent 90° – rotate the forearm outwards.']],
  'tibialis-raise': [['eq:mc', 'Na maszynie, stopy pod wałkiem – unoś palce stóp jak najwyżej, powoli w dół.', 'On the machine, feet under the pad – lift the toes as high as you can, lower slowly.'], ['eq:pl', 'Siedząc, talerz na palcach stóp – unoś palce jak najwyżej.', 'Seated, plate on the toes – lift the toes as high as you can.'], ['eq:bd', 'Siedząc, guma zaczepiona przed Tobą na grzbiecie stopy – przyciągaj palce do siebie.', 'Seated, band anchored in front around the top of the foot – pull the toes towards you.']],
  'reverse-hyper': [['eq:bd', 'Leżąc przodem na ławce, guma na kostkach – unoś proste nogi do linii tułowia.', 'Lying face down on a bench, band around the ankles – raise straight legs to the line of the torso.']],
  nordic: [['eq:bd', 'Kolana na macie, guma z przodu pod pachami pomaga – opadaj jak najwolniej w przód.', 'Knees on a mat, a band in front under the arms helps – lower forward as slowly as you can.']],
  'reverse-nordic': [['eq:pl', 'Klęcząc, talerz przy klatce – odchylaj prosty tułów do tyłu i wróć siłą ud.', 'Kneeling, plate at the chest – lean the straight torso back and return with the thighs.']],
  'sissy-squat': [['eq:mc', 'Na maszynie, łydki pod wałkiem, stopy na płycie – kolana daleko w przód, biodra wyprostowane.', 'On the machine, calves under the pad, feet on the plate – knees far forward, hips straight.']],
  'belt-squat': [['eq:pl', 'Pas biodrowy z talerzami, stojąc na dwóch podwyższeniach – przysiad, plecy bez obciążenia.', 'Dip belt with plates, standing on two boxes – squat, back unloaded.']],
  'push-up': [['eq:bd', 'Guma przez plecy pod dłońmi – ciało w jednej linii, klatka do podłogi.', 'Band across the back under the hands – body in one line, chest to the floor.'], ['eq:pl', 'Talerz na plecach (niech ktoś go położy) – ciało w jednej linii, klatka do podłogi.', 'Plate on the back (have someone place it) – body in one line, chest to the floor.']],
  'bird-dog': [['eq:bd', 'W klęku podpartym, guma między dłonią a przeciwną stopą – prostuj rękę i nogę, plecy nieruchome.', 'On all fours, band from a hand to the opposite foot – extend arm and leg, back still.']],
  'glute-bridge': [['eq:bd', 'Guma nad kolanami – unoś biodra, kolana wypychaj na boki, pauza na górze.', 'Band above the knees – lift the hips, knees pushing out, pause at the top.']],
  'calf-raise': [['eq:bw', 'Palce na stopniu, pięty w powietrzu, kolana proste – pełny zakres z pauzą na dole.', 'Toes on a step, heels off, knees straight – full range with a pause at the bottom.']]
}
for (const [id, list] of Object.entries(HW_MORE)) {
  const b = byId[id]
  if (!b) continue
  const own = b.hw || {}
  b.hw = { ...own, ...Object.fromEntries(list.filter(([k]) => !own[k]).map(([k, pl, en]) => [k, [pl, en]])) }
}

// values of an axis the rules (`only`) still allow for the choice so far; rule key 'axis:value' → { axis: [allowed] }
function allowed(b, ax, s) {
  let list = ax === 'v' ? (b.v || []).map(v => v[0]) : b.o[ax]
  for (const [k, rule] of Object.entries(b.only || {})) {
    const [rax, val] = k.split(':')
    if (rule[ax] && s[rax] === val) list = list.filter(x => rule[ax].includes(x))
  }
  return list
}
// the full choice (defaults for anything not picked, only allowed combinations) + what the picker shows
function resolve(b, sel = {}) {
  const s = {}, vals = {}, axes = []
  for (const ax of Object.keys(b.o)) {
    const list = allowed(b, ax, s)
    s[ax] = list.includes(sel[ax]) ? sel[ax] : list[0]
    if (list.length > 1 && (!b.when?.[ax] || b.when[ax].includes(s.eq))) { axes.push(ax); vals[ax] = list }
  }
  const vw = Array.isArray(b.vwhen) ? { eq: b.vwhen } : b.vwhen || {}
  const vlist = b.v && Object.entries(vw).every(([ax, l]) => l.includes(s[ax])) ? allowed(b, 'v', s) : []
  const variants = vlist.length > 1 ? b.v.filter(v => vlist.includes(v[0])) : null
  for (const ax of Object.keys(b.o)) if (b.o[ax].length > 1 && !axes.includes(ax)) delete s[ax]
  if (variants) s.v = variants.some(v => v[0] === sel.v) ? sel.v : variants[0][0]
  return { s, axes, vals, variants }
}
/** axes and values shown for a base with the current choice */
export function axesOf(b, sel = {}) { const { axes, vals, variants } = resolve(b, sel); return { axes, vals, variants } }
/** the full choice: defaults for anything not picked */
export function fullSel(b, sel = {}) { return resolve(b, sel).s }
/** the full choice plus values an option rule leaves no choice about (dumbbell leg curl = lying): fullSel drops those
 * because the picker hides a one-value axis, but a drawing needs them */
export function sceneSel(b, sel = {}) {
  const s = { ...fullSel(b, sel) }
  for (const ax of Object.keys(b.o)) if (s[ax] == null) { const list = allowed(b, ax, s); if (list.length) s[ax] = list[0] }
  return s
}

const ALIAS_BY_SEL = new Map(Object.entries(ALIASES).map(([name, [id, sel]]) => [id + '|' + JSON.stringify(fullSel(byId[id], sel)), name]))

/** name, unit, muscles of a chosen combination */
export function compose(b, sel = {}) {
  const { s, axes, variants } = resolve(b, sel)
  const key = b.id + '|' + JSON.stringify(s)
  const parts = [], partsEn = []
  if (b.o.eq.length > 1) { parts.push(label('eq', s.eq)); partsEn.push(label('eq', s.eq, true)) }
  for (const ax of axes) if (ax !== 'eq' && s[ax] !== b.o[ax][0]) { parts.push(label(ax, s[ax])); partsEn.push(label(ax, s[ax], true)) }
  const vv = variants?.find(v => v[0] === s.v)
  if (vv && vv[0] !== b.v[0][0]) { parts.push(vv[1]); partsEn.push(vv[2]) }
  const name = ALIAS_BY_SEL.get(key) || (parts.length ? `${b.pl} – ${parts.join(', ')}` : b.pl)
  const nameEn = parts.length ? `${b.en} – ${partsEn.join(', ')}` : b.en
  let main = [...b.m], help = [...(b.h || [])]
  const effects = Object.entries(s).filter(([k]) => k !== 'v').map(([k, v]) => b.x?.[k + ':' + v]).concat(vv?.[3] ? [vv[3]] : [])
  for (const e of effects) {
    if (!e) continue
    for (const m of e.d || []) if (main.includes(m)) { main = main.filter(x => x !== m); if (!help.includes(m)) help.push(m) }
    for (const m of e.m || []) { help = help.filter(x => x !== m); if (!main.includes(m)) main.push(m) }
    for (const m of e.h || []) if (!main.includes(m) && !help.includes(m)) help.push(m)
  }
  if (!main.length) main = [help.shift()]
  let unit = b.uq?.[s.eq] || b.u || 'kg'
  if (unit === 'kg' && (s.eq === 'bd' || s.eq === 'bw')) unit = 'reps' // a band or bodyweight has no kg to log
  return { id: key, name, nameEn, unit, assisted: !!b.assisted?.includes(s.eq), main, help, sel: s, range: b.r || [8, 12] }
}

/** the base + choice behind a name (plan aliases, or a composed "Base – a, b" name) */
export function byName(name) {
  if (ALIASES[name]) { const [id, sel] = ALIASES[name]; return { base: byId[id], sel: fullSel(byId[id], sel) } }
  const [head, tail] = String(name).split(' – ')
  const b = BASES.find(x => x.pl === head)
  if (!b) return null
  const sel = {}
  for (const p of (tail || '').split(', ').filter(Boolean)) {
    for (const ax of Object.keys(b.o)) { const k = b.o[ax].find(v => label(ax, v) === p); if (k) sel[ax] = k }
    const v = b.v?.find(x => x[1] === p); if (v) sel.v = v[0]
  }
  const c = compose(b, sel)
  return c.name === name ? { base: b, sel: c.sel } : null
}

/** technique cue for the chosen combination: [Polish, English] */
export function howOf(b, sel = {}) {
  const s = sceneSel(b, sel)
  // 'axis:value' or several joined with '+' (all must match); the first match wins
  for (const [k, v] of Object.entries(b.hw || {})) if (k.split('+').every(p => { const [ax, val] = p.split(':'); return s[ax] === val })) return v
  return b.how || null
}

/** Polish → English phrases of the catalogue, for the English UI */
export function catalogEN() {
  const out = {}
  for (const g of GROUPS) out[g.pl] = g.en
  for (const ax of Object.values(AXES)) { out[ax.pl] = ax.en; for (const [pl, en] of Object.values(ax.v)) out[pl] = en }
  for (const b of BASES) {
    out[b.pl] = b.en
    if (b.how) out[b.how[0]] = b.how[1]
    for (const h of Object.values(b.hw || {})) out[h[0]] = h[1]
    for (const v of b.v || []) out[v[1]] = v[2]
  }
  return out
}

/** English names of the catalogue (every option one at a time, letters only) → the Polish name: for imports from other apps */
export function enIndex() {
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '')
  const out = {}
  for (const b of BASES) {
    const add = sel => { const c = compose(b, fullSel(b, sel)); if (!out[norm(c.nameEn)]) out[norm(c.nameEn)] = c.name }
    add({})
    for (const eq of b.o.eq || []) {
      add({ eq })
      for (const ax of Object.keys(b.o)) if (ax !== 'eq') for (const v of b.o[ax]) add({ eq, [ax]: v })
      for (const v of b.v || []) add({ eq, v: v[0] })
    }
    for (const en of String(b.akaEn || '').split(',').map(x => x.trim()).filter(Boolean)) if (!out[norm(en)]) out[norm(en)] = compose(b, fullSel(b)).name
  }
  return out
}

// words people search with for an option, beyond its label ("młotkowe" = neutral-grip curl, "modlitewnik" = preacher)
const OPT_KW = {
  'curl|grip:neutral': 'młotkowe młotkowy młotek hammer', 'grip:neutral': 'neutralny neutral', 'grip:under': 'podchwyt podchwytem chin-up chinup reverse grip',
  'curl|grip:over': 'odwrotne reverse', 'grip:over': 'nachwyt nachwytem', 'grip:mixed': 'mieszany mixed', 'grip:hook': 'hakowy hook',
  'pos:preacher': 'modlitewnik modlitewniku scott preacher', 'pos:conc': 'koncentryczne koncentracyjne concentration',
  'curl|pos:chest': 'spider', 'pos:behind': 'bayesian', 'pos:incline': 'skośna skosie skos incline',
  'angle:incline': 'skos skosie skośna dodatni incline górna', 'angle:decline': 'skos ujemny decline dolna', 'angle:flat': 'płaska płasko flat',
  'width:close': 'wąsko wąski wąskim close', 'width:wide': 'szeroko szeroki szerokim wide', 'stance:wide': 'sumo szeroko', 'stance:narrow': 'wąsko',
  'eq:sm': 'smith smitha', 'eq:db': 'hantle hantlami hantlem hantel dumbbell', 'eq:bb': 'sztanga sztangą barbell', 'eq:cb': 'wyciąg wyciągu linka brama cable',
  'eq:mc': 'maszyna maszynie machine', 'eq:kb': 'kettlebell kettla odważnik', 'eq:bd': 'guma gumą band', 'eq:bw': 'masa ciała bez sprzętu bodyweight',
  'eq:as': 'wspomaganie wspomaganiem asysta assisted', 'eq:pl': 'talerz obciążenie weighted', 'eq:ez': 'łamany łamanym ez',
  'side:one': 'jednorącz jednonóż jedną jednej unilateral single', 'pos:seat': 'siedząc seated', 'pos:lying': 'leżąc lying', 'pos:kneel': 'klęcząc kneeling',
}
let VAR_INDEX = null
/** every named combination of the catalogue with the words that find it: [{ b, sel, name, en, kw, own, ownEn }]
 * (own = the part of the name that is the version, kw = search words of its non-default options; built once) */
export function variantIndex() {
  if (VAR_INDEX) return VAR_INDEX
  const seen = new Set(), out = []
  for (const b of BASES) {
    const axes = Object.entries(b.o), vs = b.v ? b.v.map(x => x[0]) : [undefined]
    const rec = (i, s) => {
      if (i < axes.length) { for (const val of axes[i][1]) rec(i + 1, { ...s, [axes[i][0]]: val }); return }
      for (const v of vs) {
        const sel = fullSel(b, v ? { ...s, v } : s), c = compose(b, sel)
        if (seen.has(c.name)) continue
        seen.add(c.name)
        // words of the options that differ from the exercise's defaults (they are what makes this version)
        const def = fullSel(b), diff = Object.entries(sel).filter(([k, x]) => def[k] !== x)
        const kw = diff.map(([k, x]) => (OPT_KW[b.id + '|' + k + ':' + x] || '') + ' ' + (OPT_KW[k + ':' + x] || '')).join(' ')
        // rank: plan names first, then the fewest changes from the default, then the more common equipment
        const rank = (ALIAS_BY_SEL.has(b.id + '|' + JSON.stringify(sel)) ? 0 : 100) + diff.filter(([k]) => k !== 'eq').length * 10 + Math.max(0, b.o.eq.indexOf(sel.eq))
        out.push({ b, sel, name: c.name, en: c.nameEn, kw, rank, own: c.name.startsWith(b.pl) ? c.name.slice(b.pl.length) : c.name, ownEn: c.nameEn.slice(b.en.length) })
      }
    }
    rec(0, {})
  }
  VAR_INDEX = out
  return out
}
