import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterPokemon, findPokemon, listEveryone } from './everyone.js'

const row = (id, name, species, generation, types, stats) => ({
  id,
  name,
  types: types.map((type) => ({ type: { name: type } })),
  stats: stats.map((base_stat) => ({ base_stat })),
  species: { ...species, generation: { name: `generation-${generation}` } },
})
const vulpix = { id: 37, name: 'vulpix', names: [{ name: 'Vulpix', language: { name: 'en' } }] }
const pikachu = { id: 25, name: 'pikachu', names: [{ name: 'Pikachu', language: { name: 'en' } }] }
const zorua = { id: 570, name: 'zorua', names: [{ name: 'Zorua', language: { name: 'en' } }] }

const everyone = listEveryone([
  row(25, 'pikachu', pikachu, 'i', ['electric'], [35, 55, 40, 50, 50, 90]),
  row(37, 'vulpix', vulpix, 'i', ['fire'], [38, 41, 40, 50, 65, 65]),
  row(570, 'zorua', zorua, 'v', ['dark'], [40, 65, 40, 80, 40, 65]),
  row(10080, 'pikachu-rock-star', pikachu, 'i', ['electric'], [35, 55, 40, 50, 50, 90]),
  row(10103, 'vulpix-alola', vulpix, 'i', ['ice'], [38, 41, 40, 50, 65, 65]),
])
const names = (filters) =>
  filterPokemon(everyone, { type: '', generation: '', sort: '', min: '', ...filters }).map(
    (p) => p.name
  )

test('each Pokemon gets a label, its types, generation and stats', () => {
  assert.deepEqual(everyone[4], {
    id: 10103,
    name: 'vulpix-alola',
    species: 'vulpix',
    speciesId: 37,
    label: 'Vulpix (Alola)',
    generation: 'I',
    types: ['ice'],
    stats: {
      hp: 38,
      attack: 41,
      defense: 40,
      'special-attack': 50,
      'special-defense': 65,
      speed: 65,
      total: 299,
    },
    repeat: false,
  })
})

test('browsing is in Pokedex order, without forms that only look different', () => {
  assert.deepEqual(names({}), ['pikachu', 'vulpix', 'vulpix-alola', 'zorua'])
})

test('a Pokemon is found by name, form, number, or species', () => {
  const find = (text) => findPokemon(everyone, text)?.name
  assert.equal(find(' Pikachu '), 'pikachu')
  assert.equal(find('Vulpix Alola'), 'vulpix-alola')
  assert.equal(find('570'), 'zorua')
  assert.equal(find('pikachoo'), undefined)
  const deoxys = { id: 386, name: 'deoxys', names: [] }
  const forms = listEveryone([
    row(386, 'deoxys-normal', deoxys, 'iii', ['psychic'], [50, 150, 50, 150, 50, 150]),
    row(10001, 'deoxys-attack', deoxys, 'iii', ['psychic'], [50, 180, 20, 180, 20, 150]),
  ])
  assert.equal(findPokemon(forms, 'Deoxys').name, 'deoxys-normal')
})

test('browsing filters by type, generation and stats', () => {
  assert.deepEqual(names({ type: 'ice' }), ['vulpix-alola'])
  assert.deepEqual(names({ generation: 'V' }), ['zorua'])
  assert.deepEqual(names({ sort: 'speed' }), ['pikachu', 'vulpix', 'vulpix-alola', 'zorua'])
  assert.deepEqual(names({ sort: 'special-attack', min: '60' }), ['zorua'])
  assert.deepEqual(names({ min: '60' }), ['pikachu', 'vulpix', 'vulpix-alola', 'zorua']) // no stat picked
})
