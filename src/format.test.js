import test from 'node:test'
import assert from 'node:assert/strict'
import {
  dexEntries,
  englishEffect,
  formatEvolutionCondition,
  heldItem,
  joinLines,
  listLooks,
  megaBase,
  moveDetails,
  movesByGame,
  otherNames,
  placesByVersion,
  pokemonLabel,
  statChanges,
  toApiName,
  typeMatchups,
} from './format.js'

// Small stand-ins for PokeAPI's data, holding only the parts the helpers read.
const species = (name, english) => ({
  name,
  names: [{ language: { name: 'en' }, name: english }],
})
const method = (details) => ({
  trigger: { name: 'level-up' },
  relative_physical_stats: null,
  ...details,
})

test('search text is turned into the name PokeAPI uses', () => {
  const searches = [
    ['#025', '25'],
    [' Pikachu ', 'pikachu'],
    ['Mr. Mime', 'mr-mime'],
    ["Farfetch'd", 'farfetchd'],
    ['Flabébé', 'flabebe'],
    ['Nidoran♀', 'nidoran-f'],
    ['Ho-Oh', 'ho-oh'],
    ['?', ''],
  ]
  for (const [typed, expected] of searches) assert.equal(toApiName(typed), expected)
})

test('labels use the official name, and searching a label finds the same Pokemon', () => {
  const labels = [
    ['mr-mime', species('mr-mime', 'Mr. Mime'), 'Mr. Mime'],
    ['charizard-mega-x', species('charizard', 'Charizard'), 'Charizard (Mega X)'],
  ]
  for (const [name, kind, expected] of labels) {
    assert.equal(pokemonLabel(name, kind), expected)
    assert.equal(toApiName(expected), name)
  }
})

test('descriptions join words that were split across lines', () => {
  assert.equal(joinLines('happiness be\u00ad\ncomes\fpleas\u00ad\nant'), 'happiness becomes pleasant')
  assert.equal(joinLines('10000-\nvolt lightning\nbolts'), '10000-volt lightning bolts')
  assert.equal(joinLines('doesn’t move -\nnot even a twitch'), 'doesn’t move - not even a twitch')
})

test('evolution labels use the default method, not the first one', () => {
  const leafeon = [
    method({ location: { name: 'eterna-forest' } }),
    method({ is_default: true, trigger: { name: 'use-item' }, item: { name: 'leaf-stone' } }),
  ]
  assert.equal(formatEvolutionCondition(leafeon), 'Use Leaf stone')
})

test('evolution labels compare Attack and Defense, including when they are equal', () => {
  const label = (stats) =>
    formatEvolutionCondition([method({ min_level: 20, relative_physical_stats: stats })])
  assert.equal(label(1), 'Level 20, Attack > Defense')
  assert.equal(label(0), 'Level 20, Attack = Defense')
  assert.equal(label(-1), 'Level 20, Attack < Defense')
  assert.equal(label(null), 'Level 20')
})

test('evolution labels show gender only when it is required', () => {
  const female = method({ is_default: true, min_level: 25, gender: 1 })
  const male = method({ is_default: true, min_level: 25, gender: 2 })
  assert.equal(formatEvolutionCondition([female]), 'Level 25, Female')
  assert.equal(formatEvolutionCondition([male, female]), 'Level 25')
})

test('evolution labels cover trades, unusual triggers and missing details', () => {
  const trade = method({ trigger: { name: 'trade' } })
  assert.equal(formatEvolutionCondition([trade]), 'Trade')
  assert.equal(
    formatEvolutionCondition([{ ...trade, trade_species: { name: 'shelmet' } }]),
    'Trade for Shelmet'
  )
  assert.equal(
    formatEvolutionCondition([method({ trigger: { name: 'three-critical-hits' } })]),
    'Three critical hits'
  )
  assert.equal(formatEvolutionCondition([]), null)
})

test('type matchups multiply across both types', () => {
  const type = (double, half, none) => ({
    damage_relations: {
      double_damage_from: double.map((name) => ({ name })),
      half_damage_from: half.map((name) => ({ name })),
      no_damage_from: none.map((name) => ({ name })),
    },
  })
  const fire = type(['ground', 'rock', 'water'], ['bug', 'fire', 'ice'], [])
  const flying = type(['rock', 'electric', 'ice'], ['fighting', 'bug'], ['ground'])
  const charizard = [
    [4, ['rock']],
    [2, ['water', 'electric']],
    [0.5, ['fire', 'fighting']],
    [0.25, ['bug']],
    [0, ['ground']], // immune, even though fire is weak to it
  ] // ice is left out: weak and resistant cancel out
  assert.deepEqual(typeMatchups([fire, flying]), charizard)
})

test('moves are listed by game, newest first, then by how they are learned', () => {
  const learn = (method, level, game) => ({
    level_learned_at: level,
    move_learn_method: { name: method },
    version_group: { name: game },
  })
  const move = (name, ...details) => ({ move: { name }, version_group_details: details })
  const charizard = [
    move('cut', learn('level-up', 1, 'blue-japan'), learn('machine', 0, 'red-blue')),
    move('scary-face', learn('level-up', 39, 'scarlet-violet'), learn('machine', 0, 'scarlet-violet')),
    move('dragon-breath', learn('level-up', 12, 'scarlet-violet')),
    move('air-slash', learn('level-up', 0, 'scarlet-violet')),
    move('fly', learn('train', 0, 'champions'), learn('machine', 0, 'scarlet-violet')),
    move('ember', learn('level-up', 1, 'some-new-game')),
  ]
  const games = movesByGame(charizard)
  assert.deepEqual(
    games.map((game) => game.label),
    ['Some New Game', 'Champions', 'Scarlet & Violet', 'Red & Blue', 'Blue (Japan)']
  )
  assert.deepEqual(games[2], {
    name: 'scarlet-violet',
    label: 'Scarlet & Violet',
    hasLevels: true,
    groups: [
      {
        method: 'Level up',
        moves: [
          { name: 'air-slash', label: 'Evolving: Air slash' },
          { name: 'dragon-breath', label: 'Lv 12: Dragon breath' },
          { name: 'scary-face', label: 'Lv 39: Scary face' },
        ],
      },
      {
        method: 'TM / HM',
        moves: [
          { name: 'fly', label: 'Fly' },
          { name: 'scary-face', label: 'Scary face' },
        ],
      },
    ],
  })
  assert.equal(games[1].hasLevels, false)
  assert.deepEqual(movesByGame([]), []) // Gigantamax forms have no moves listed
})

test('move details use the values from the chosen game', () => {
  const en = { name: 'en' }
  const until = (game, values) => ({
    version_group: { name: game },
    effect_entries: [],
    ...values,
  })
  const tackle = {
    type: { name: 'normal' },
    damage_class: { name: 'physical' },
    power: 40,
    accuracy: 100,
    pp: 35,
    effect_chance: null,
    effect_entries: [{ language: en, short_effect: 'Inflicts regular damage.' }],
    flavor_text_entries: [],
    past_values: [
      until('black-white', { power: 35, accuracy: 95, pp: null, type: null }),
      until('sun-moon', { power: 50, accuracy: null, pp: null, type: null }),
    ],
  }
  const powerAndAccuracy = (game) => {
    const { power, accuracy } = moveDetails(tackle, game)
    return [power, accuracy]
  }
  assert.deepEqual(powerAndAccuracy('scarlet-violet'), [40, 100])
  assert.deepEqual(powerAndAccuracy('sun-moon'), [40, 100])
  assert.deepEqual(powerAndAccuracy('x-y'), [50, 100])
  assert.deepEqual(powerAndAccuracy('red-blue'), [35, 95])
  assert.deepEqual(powerAndAccuracy('some-new-game'), [40, 100])
  assert.equal(moveDetails(tackle, 'x-y').description, 'Inflicts regular damage.')

  // Before Diamond & Pearl, the type decided whether a move was physical or special.
  const bite = {
    ...tackle,
    type: { name: 'dark' },
    effect_chance: 30,
    effect_entries: [],
    flavor_text_entries: [
      { language: en, flavor_text: 'An old text.' },
      { language: en, flavor_text: 'Bites with\nvicious fangs.' },
      { language: { name: 'fr' }, flavor_text: 'Mord.' },
    ],
    past_values: [until('gold-silver', { type: { name: 'normal' }, effect_chance: 10 })],
  }
  const summary = (move, game) => {
    const { type, category, chance } = moveDetails(move, game)
    return [type, category, chance]
  }
  assert.deepEqual(summary(bite, 'diamond-pearl'), ['dark', 'physical', 30])
  assert.deepEqual(summary(bite, 'emerald'), ['dark', 'special', 30])
  assert.deepEqual(summary(bite, 'red-blue'), ['normal', 'physical', 10])
  assert.equal(moveDetails(bite, 'emerald').description, 'Bites with vicious fangs.')

  // Rock Slide couldn't make the target flinch in Red & Blue.
  const rockSlide = {
    ...tackle,
    effect_chance: 30,
    effect_entries: [{ language: en, short_effect: 'May flinch.' }],
    past_values: [
      until('gold-silver', {
        effect_chance: null,
        effect_entries: [{ language: en, short_effect: 'No additional effect.' }],
      }),
    ],
  }
  const effect = (game) => {
    const { chance, description } = moveDetails(rockSlide, game)
    return [chance, description]
  }
  assert.deepEqual(effect('gold-silver'), [30, 'May flinch.'])
  assert.deepEqual(effect('red-blue'), [null, 'No additional effect.'])

  const growl = { ...bite, damage_class: { name: 'status' }, flavor_text_entries: [] }
  assert.equal(moveDetails(growl, 'emerald').category, 'status')
  assert.equal(moveDetails(growl, 'emerald').description, null)
})

test('each Mega is compared with the form it evolves from', () => {
  const base = (mega, ...others) => megaBase(mega, [...others, mega])
  assert.equal(base('charizard-mega-x', 'charizard', 'charizard-gmax'), 'charizard')
  assert.equal(base('meowstic-female-mega', 'meowstic-male', 'meowstic-female'), 'meowstic-female')
  assert.equal(base('pyroar-mega', 'pyroar-male'), 'pyroar-male')
  assert.equal(base('floette-mega', 'floette', 'floette-eternal'), 'floette-eternal')
  assert.equal(base('zygarde-mega', 'zygarde-50', 'zygarde-complete'), 'zygarde-complete')
})

test('stat changes skip stats that stay the same', () => {
  const stats = (hp, attack, speed) => [
    { base_stat: hp, stat: { name: 'hp' } },
    { base_stat: attack, stat: { name: 'attack' } },
    { base_stat: speed, stat: { name: 'speed' } },
  ]
  assert.deepEqual(statChanges(stats(65, 90, 75), stats(65, 150, 60)), [
    { name: 'attack', from: 90, to: 150, change: '+60' },
    { name: 'speed', from: 75, to: 60, change: '-15' },
  ])
})

test('looks are named after their pictures', () => {
  const looks = (species, id, ...names) =>
    listLooks({ id, species: { name: species }, forms: names.map((name) => ({ name })) })
  assert.deepEqual(looks('vivillon', 666, 'vivillon-meadow', 'vivillon-icy-snow'), [
    { name: 'vivillon-meadow', title: 'Meadow', file: '666' },
    { name: 'vivillon-icy-snow', title: 'Icy Snow', file: '666-icy-snow' },
  ])
  assert.deepEqual(looks('pichu', 172, 'pichu', 'pichu-spiky-eared')[0], {
    name: 'pichu',
    title: 'Normal',
    file: '172',
  })
  // Xerneas is the only one whose first look isn't the usual one.
  assert.deepEqual(
    looks('xerneas', 716, 'xerneas-active', 'xerneas-neutral').map((look) => look.file),
    ['716-active', '716']
  )
  assert.deepEqual(looks('charizard', 6, 'charizard'), [])
  assert.deepEqual(looks('spewpa', 665, 'spewpa-icy-snow', 'spewpa-polar'), []) // same picture
})

test('effects are in English, with the newest game text as a fallback', () => {
  const [en, fr] = [{ name: 'en' }, { name: 'fr' }]
  const texts = [
    { language: en, flavor_text: 'Old text.' },
    { language: en, flavor_text: 'New\ntext.' },
    { language: fr, flavor_text: 'Texte.' },
  ]
  const effects = [
    { language: fr, short_effect: 'Effet.' },
    { language: en, short_effect: 'Effect.' },
  ]
  assert.equal(englishEffect({ effect_entries: effects, flavor_text_entries: texts }), 'Effect.')
  assert.equal(englishEffect({ effect_entries: [], flavor_text_entries: texts }), 'New text.')
  assert.equal(englishEffect({ effect_entries: [], flavor_text_entries: [] }), null)
})

test('places are listed by game, newest first, with methods and levels', () => {
  const version = (name, id) => ({ name, url: `https://pokeapi.co/api/v2/version/${id}/` })
  const found = (game, ...encounters) => ({
    version: game,
    encounter_details: encounters.map(([method, min_level, max_level]) => ({
      method: { name: method },
      min_level,
      max_level,
    })),
  })
  const area = (name, ...version_details) => ({ location_area: { name }, version_details })
  const [red, japan, sword] = [version('red', 1), version('red-japan', 44), version('sword', 33)]
  const games = placesByVersion([
    area('kanto-route-10-area', found(red, ['walk', 5, 5])),
    area('kanto-route-2-area', found(red, ['walk', 3, 3], ['walk', 4, 5], ['surf', 10, 10])),
    area('mt-moon-b1f', found(red, ['static', 30, 30]), found(japan, ['walk', 8, 8])),
    area('hoenn-safari-zone-se', found(sword, ['sos', 20, 25])),
  ])
  assert.deepEqual(
    games.map((game) => game.label),
    ['Sword', 'Red', 'Red (Japan)']
  )
  assert.deepEqual(games[0].places, [
    { name: 'Hoenn Safari Zone SE', details: 'SOS call, Lv 20-25' },
  ])
  assert.deepEqual(games[1].places, [
    { name: 'Kanto Route 2', details: 'Walking, surfing, Lv 3-10' },
    { name: 'Kanto Route 10', details: 'Walking, Lv 5' },
    { name: 'Mt Moon B1F', details: 'Fixed encounter, Lv 30' },
  ])
  assert.deepEqual(placesByVersion([]), [])

  // PokeAPI added XD late too: it came out before Diamond.
  const [xd, diamond] = [version('xd', 20), version('diamond', 12)]
  const order = placesByVersion([area('a-area', found(xd, ['walk', 1, 1]), found(diamond, ['walk', 1, 1]), found(red, ['walk', 1, 1]))])
  assert.deepEqual(
    order.map((game) => game.name),
    ['diamond', 'xd', 'red']
  )
})

test('Pokedex entries are newest first, and games with the same text share one', () => {
  const entry = (name, id, flavor_text, language = 'en') => ({
    flavor_text,
    language: { name: language },
    version: { name, url: `https://pokeapi.co/api/v2/version/${id}/` },
  })
  assert.deepEqual(
    dexEntries([
      entry('red', 1, 'Spits fire that\nis hot.'),
      entry('blue', 2, 'SPITS FIRE\nthat is hot.'), // older games print some words in capitals
      entry('x', 23, 'Feu.', 'fr'),
      entry('heartgold', 15, 'It flies.'),
      entry('legends-za', 47, 'Spits fire that is hot.'),
    ]),
    [
      { games: 'Legends: Z-A · Blue · Red', text: 'Spits fire that is hot.' },
      { games: 'HeartGold', text: 'It flies.' },
    ]
  )
})

test('held items show the chance from the newest game', () => {
  const chance = (name, id, rarity) => ({
    rarity,
    version: { name, url: `https://pokeapi.co/api/v2/version/${id}/` },
  })
  const oranBerry = {
    item: { name: 'oran-berry' },
    version_details: [chance('ruby', 7, 5), chance('white', 18, 50), chance('xd', 20, 100)],
  }
  assert.deepEqual(heldItem(oranBerry), { name: 'Oran berry', chance: '50% chance in White' })
})

test('names in other languages skip English and spellings that repeat', () => {
  const names = Object.entries({
    'ja-hrkt': 'リザードン',
    'ja-roma': 'Lizardon',
    fr: 'Dracaufeu',
    es: 'Charizard',
    en: 'Charizard',
    ja: 'リザードン',
    'es-419': 'Charizard',
  }).map(([language, name]) => ({ language: { name: language }, name }))
  assert.deepEqual(otherNames(names), [
    { code: 'fr', language: 'French', name: 'Dracaufeu' },
    { code: 'ja', language: 'Japanese', name: 'リザードン' },
    { code: 'ja-Latn', language: 'Japanese (romanized)', name: 'Lizardon' },
    { code: 'es', language: 'Spanish', name: 'Charizard' },
  ])
})
