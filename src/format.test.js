import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatEvolutionCondition,
  groupMoves,
  joinLines,
  pokemonLabel,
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

test('moves are grouped by how they are learned, in the newest game that has levels', () => {
  const learn = (method, level, game, id) => ({
    level_learned_at: level,
    move_learn_method: { name: method },
    version_group: { name: game, url: `https://pokeapi.co/api/v2/version-group/${id}/` },
  })
  const move = (name, ...details) => ({ move: { name }, version_group_details: details })
  const charizard = [
    move('scary-face', learn('level-up', 39, 'scarlet-violet', 25), learn('machine', 0, 'scarlet-violet', 25)),
    move('dragon-breath', learn('level-up', 12, 'scarlet-violet', 25), learn('level-up', 9, 'sword-shield', 20)),
    move('air-slash', learn('level-up', 0, 'scarlet-violet', 25)),
    move('fly', learn('train', 0, 'champions', 32), learn('machine', 0, 'scarlet-violet', 25)),
    move('cut', learn('level-up', 1, 'blue-japan', 29)), // a 1996 game with a high id
  ]
  assert.deepEqual(groupMoves(charizard), {
    game: 'Scarlet & Violet',
    groups: [
      ['Level up', ['Evolving: Air slash', 'Lv 12: Dragon breath', 'Lv 39: Scary face']],
      ['TM', ['Fly', 'Scary face']],
    ],
  })
  assert.equal(groupMoves([]), null) // Gigantamax forms have no moves listed
})
