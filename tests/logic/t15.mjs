// Design rules (Dec 16 2026, owner: "analyse the frontend, icons and everything visual – make it consistent, themes
// too"). Static checks over src so the same inconsistencies can't creep back: one type scale, one segmented control,
// corners that follow the radius setting and the skins, every card under the skins, text on the accent readable in
// every theme, the avatar in the theme colour. Details: NOTES.md "Design consistency".
const { accountM, lockM, scenes, rig, catalog } = await import('./b.mjs')
const shapes = await import('../../src/views/bodyShapes.js'), mus = await import('../../src/muscles.js')
const { readFileSync, readdirSync, statSync } = await import('node:fs')
let n = 0, fails = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : '') } else console.log('ok  ', m) }
const root = new URL('../../src/', import.meta.url)
const walk = d => readdirSync(d).flatMap(f => { const p = new URL(f, d); return statSync(p).isDirectory() ? walk(new URL(f + '/', d)) : /\.(vue|css)$/.test(f) ? [p] : [] })
const files = walk(root).map(p => ({ f: p.pathname.split('/src/')[1], t: readFileSync(p, 'utf8') }))
const hits = re => files.flatMap(({ f, t }) => [...t.matchAll(re)].map(m => f + ': ' + m[0]))

ok(!hits(/font-size: *\d+\.5px/g).length, 'type: no half-pixel font sizes (the scale is 11 / 12 / 13 / 15 / 16 / 17 / 20 / 22 / 28 / 34)', hits(/font-size: *\d+\.5px/g))
ok(!hits(/font-weight: *(?:550|650|750|850)\b/g).length, 'type: weights 400 / 500 / 600 / 700 / 800 only', hits(/font-weight: *(?:550|650|750|850)\b/g))
const css = readFileSync(new URL('theme.css', root), 'utf8')
const lists = [...css.matchAll(/html(?:\.ion-palette-dark|:not\(\.ion-palette-dark\))?\[data-skin="\w+"\] :is\(([^)]*\.card[^)]*)\)/g)].map(m => m[1])
ok(lists.length >= 8 && lists.every(l => l.includes('.surface')), 'skins: every skin styles `.surface` boxes too (cards outside the old name list)', lists.length)
for (const [f, cls] of [['views/progress/OverviewTab.vue', 'hero surface'], ['views/WorkoutView.vue', 'prev surface']]) ok(files.find(x => x.f === f)?.t.includes('class="' + cls), 'skins: ' + f + ' marks its card with .surface')
const SEG = ['ptabs', 'rtabs', 'seg3', 'seg', 'pp-tabs', 'bsub', 'wb-seg']
ok(SEG.every(s => css.includes('.' + s)) && /:is\(\.ptabs[^)]*\) > button\.on/.test(css), 'one segmented control: the look lives in theme.css for all ' + SEG.length + ' switchers')
const segStyled = hits(new RegExp('\\.(' + SEG.join('|') + ')(?: button)?(?:\\.on)? \\{[^}]*(?:border-radius|background|box-shadow)', 'g')).filter(x => !x.startsWith('theme.css'))
ok(!segStyled.length, 'one segmented control: no screen restyles it (only layout: flex / grid / margins)', segStyled)
ok(/--r-btn:/.test(css) && /--r-ctl:/.test(css) && /\.btn \{[^}]*border-radius: var\(--r-btn\)/.test(css), 'corners: buttons and controls use the radius tokens (follow "Ostre / Okrągłe" and the skins)')
const t14 = hits(/border-radius: *14px/g).filter(x => !/LookSection|WelcomeView/.test(x))
ok(!t14.length, 'corners: no hard-coded 14 px buttons left (var(--r-btn))', t14)
const white = hits(/background: *var\(--accent\);[^}]*(?<![-\w])color: *#fff\b/g)
ok(!white.length, 'contrast: text on the accent uses --on-accent (white text on gold in dark mode was unreadable)', white)
ok(accountM.AVATAR_COLORS[0] === 'var(--accent)', 'the avatar\'s default colour is the theme colour, not a fixed violet')
ok(/\.hit::before/.test(css), 'tap areas: the .hit helper exists for small controls')
const easy = files.find(x => x.f === 'views/EasyRow.vue')?.t || ''
ok(/\.easy \{[^}]*color: var\(--ion-text-color\)/.test(easy), 'the easy-day card on the summary has its own text colour (its title was white on white)')
{ const keep = { ...lockM.lock }; Object.assign(lockM.lock, { on: true, open: true }); lockM.relock()
  ok(lockM.locked(), 'photos: leaving the photos screen locks them again (they stayed open across tabs)')
  Object.assign(lockM.lock, keep) }
const ph = files.find(x => x.f === 'views/PhotosView.vue')?.t || ''
ok(ph.includes('onIonViewWillLeave(() => { view.value = null; relock() })') && ph.includes('@click="slotTap(p.id)"'), 'photos: relock on leave; a photo in a day opens full screen ("Zmień" replaces it)')
const pv = files.find(x => x.f === 'views/ProfileView.vue')?.t || ''
ok(pv.includes('FOCUS.find(f => f.v === focusNow())'), 'one goal: Profil shows the same resolved goal as Postępy and Trening')
// exercise round (Dec 16 2026, owner: "check every exercise – description, muscles, animation, a better view"):
// shrugs and the reverse pec deck are drawn from the front / behind (from the side the move was invisible); a shrug
// lifts the shoulders while the head stays; cues name the move the default option shows
{ const sc = (id, s = {}) => { const b = catalog.byId[id], sel = catalog.fullSel(b, s); return scenes.sceneFor(id, sel, catalog.compose(b, sel)) }
  ok(sc('shrug').view === 'f' && sc('shrug', { eq: 'db' }).view === 'f' && sc('reverse-fly').view === 'f', 'exercises: shrugs and the reverse pec deck are seen from the front')
  const f = sc('shrug').frames, J0 = rig.joints(rig.poseAt(f, 0), 'f'), J1 = rig.joints(rig.poseAt(f, 1), 'f')
  ok(J0.S.y - J1.S.y > 6 && Math.abs(J0.C.y - J1.C.y) < 3, 'exercises: a shrug lifts the shoulders, the head stays', { S: J0.S.y - J1.S.y, C: J0.C.y - J1.C.y })
  const how = (id, s) => catalog.howOf(catalog.byId[id], catalog.fullSel(catalog.byId[id], s))[0]
  ok(!/ławce rzymskiej/.test(how('oblique-crunch', {})) && /rzymskiej/.test(how('oblique-crunch', { pos: 'roman' })) && /45°/.test(how('oblique-crunch', { pos: 'deg45' })), 'exercises: the oblique crunch cue fits the chosen position')
  ok(!/z góry/.test(how('step-up', {})), 'exercises: the step-up cue is plain (no "pchaj piętą z góry")') }
// more exercises (Dec 16 2026, owner: "add exercises, more grips and variants, search by name; negatives / hangs
// from the pull-up progression can't be found"): versions are searchable, new bases + variants keep old names
{ const idx = catalog.variantIndex()
  ok(idx.length > 1150 && idx.some(x => x.b.id === 'pull-up' && x.sel.v === 'neg') && idx.some(x => x.b.id === 'curl' && x.sel.grip === 'neutral' && /młotkowe/.test(x.kw)), 'catalogue: every version is in the search index (negatives, hammer curl…)', idx.length)
  ok(['jefferson-curl', 'landmine-squat', 'handstand', 'front-lever', 'planche-lean'].every(id => catalog.byId[id] && scenes.sceneFor(id, catalog.fullSel(catalog.byId[id]), catalog.compose(catalog.byId[id], {}))), 'catalogue: new exercises with animations (Jefferson curl, landmine squat, handstand, front lever, planche lean)')
  const nm = (id, s = {}) => catalog.compose(catalog.byId[id], catalog.fullSel(catalog.byId[id], s)).name
  ok(nm('pull-up', { eq: 'bw' }) === 'Podciąganie na drążku – masa ciała' && nm('dead-hang') === 'Zwis na drążku' && nm('deadlift') === 'Martwy ciąg – sztanga' && nm('farmer') === 'Spacer farmera – hantle', 'catalogue: new variants and grips keep the old names (history)')
  ok(/negatywy/.test(catalog.byId['pull-up'].k) && /nauka podciągania/.test(catalog.byId['dead-hang'].aka), 'catalogue: negatives and hangs are found by the pull-up progression words') }
// more muscles (Dec 16 2026, owner: "are the muscles placed right, should there be more – abductors, adductors…, add the
// neck"): side delts split from the front delts, abductors (glute medius + TFL) split from the glutes, the neck
{ for (const fem of [false, true]) { const V = shapes.shapesFor(fem).VIEWS, f = V[0].regions.map(r => r.m), b = V[1].regions.map(r => r.m)
    ok(['neck', 'sidedelts', 'shoulders', 'abductors'].every(m => f.includes(m)) && ['neck', 'abductors', 'glutes'].every(m => b.includes(m)), 'body map: neck, side delts and abductors on the ' + (fem ? 'female' : 'male') + ' figure') }
  ok(['sidedelts', 'abductors', 'neck'].every(m => mus.MUSCLE_NAMES[m]) && mus.MUSCLE_NAMES.shoulders === 'Przód barków', 'muscle names: Przód / Boki barków, Odwodziciele, Szyja')
  const c = (id, s = {}) => catalog.compose(catalog.byId[id], catalog.fullSel(catalog.byId[id], s))
  ok(c('lateral-raise').main.join() === 'sidedelts' && c('ohp').main.includes('shoulders') && c('ohp').help.includes('sidedelts') && c('upright-row').main.includes('sidedelts'), 'muscles: lateral raise / upright row = side delts, overhead press = front delts + side delts helping')
  ok(c('hip-abduction').main.join() === 'abductors' && c('step-up').help.includes('abductors') && c('band-walk').main.includes('abductors') && c('glute-bridge', { eq: 'bd' }).help.includes('abductors'), 'muscles: abduction, band walk = abductors; single-leg work and band bridges help them')
  ok(c('neck').main.join() === 'neck' && ['flex', 'ext', 'side'].every(v => scenes.sceneFor('neck', catalog.fullSel(catalog.byId.neck, { eq: 'bw', v }), c('neck', { eq: 'bw', v }))), 'neck training with three animated directions') }
// finer split (Dec 16 2026, owner: "split it more – forearm and every other part – then check the exercises point at
// them right"): upper chest, brachialis, brachioradialis, forearm flexors / extensors, rotator cuff, soleus, hip flexors
{ const NEW = ['upperchest', 'brachialis', 'brachiorad', 'forearmext', 'rotator', 'soleus', 'hipflex']
  for (const fem of [false, true]) { const R = shapes.shapesFor(fem).VIEWS.flatMap(v => v.regions.map(r => r.m)); ok(NEW.every(m => R.includes(m)) && NEW.every(m => mus.MUSCLE_NAMES[m]), 'body map: every new part is drawn and named (' + (fem ? 'female' : 'male') + ')') }
  const c = (id, s = {}) => catalog.compose(catalog.byId[id], catalog.fullSel(catalog.byId[id], s)), has = (r, k, m) => r[k].includes(m)
  ok(has(c('bench-press', { angle: 'incline' }), 'main', 'upperchest') && !has(c('bench-press', { angle: 'decline' }), 'main', 'upperchest') && has(c('fly', { eq: 'cb', v: 'lowhigh' }), 'main', 'upperchest'), 'upper chest: incline / low-to-high lead, decline does not')
  ok(has(c('curl', { grip: 'neutral' }), 'main', 'brachialis') && has(c('curl', { grip: 'over' }), 'main', 'brachiorad') && !has(c('curl', { grip: 'over' }), 'main', 'biceps'), 'elbow flexors: hammer = brachialis + brachioradialis, reverse curl = brachioradialis over biceps')
  ok(c('wrist-curl').main.join() === 'forearms' && c('wrist-curl', { grip: 'over' }).main.join() === 'forearmext', 'forearm: wrist curl = flexors, reverse wrist curl = extensors')
  ok(c('calf-raise', { pos: 'seat' }).main.join() === 'soleus' && c('calf-raise').main.join() === 'calves', 'calves: seated = soleus, standing = gastrocnemius')
  ok(has(c('leg-raise'), 'help', 'hipflex') && !has(c('crunch'), 'help', 'hipflex') && c('ext-rotation').main.join() === 'rotator', 'hip flexors in leg raises (not crunches); external rotation = rotator cuff')
  ok(mus.dayFocus(0).every(m => !NEW.includes(m)), 'the day headline names whole muscles (upper chest counts as chest)', mus.dayFocus(0)) }
globalThis.T15 = { n, fails }
