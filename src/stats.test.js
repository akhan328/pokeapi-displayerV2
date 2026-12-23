import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NATURES, statAt, statRange } from './stats.js'

const nature = (name) => NATURES.find((n) => n.name === name)

test('natures raise one stat and lower another', () => {
  assert.equal(NATURES.length, 25)
  assert.deepEqual(nature('Adamant'), { name: 'Adamant', up: 'attack', down: 'special-attack' })
  assert.deepEqual(nature('Timid'), { name: 'Timid', up: 'speed', down: 'attack' })
})

test('stats match a known level 78 Adamant Garchomp', () => {
  const stats = [
    ['hp', 108, 24, 74, 289],
    ['attack', 130, 12, 190, 278],
    ['defense', 95, 30, 91, 193],
    ['special-attack', 80, 16, 48, 135],
    ['special-defense', 85, 23, 84, 171],
    ['speed', 102, 5, 23, 171],
  ]
  for (const [stat, base, iv, ev, expected] of stats) {
    assert.equal(statAt(stat, base, 78, nature('Adamant'), iv, ev), expected, stat)
  }
})

test('the range goes from no training to the most possible', () => {
  assert.deepEqual(statRange('hp', 78, 50, nature('Hardy')), [138, 185])
  assert.deepEqual(statRange('speed', 100, 100, nature('Hardy')), [205, 299])
  assert.deepEqual(statRange('speed', 100, 100, nature('Timid')), [225, 328])
  assert.deepEqual(statRange('hp', 1, 100, nature('Hardy')), [1, 1]) // Shedinja
})
