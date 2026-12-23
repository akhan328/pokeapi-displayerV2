import { STAT_LABELS } from './constants.js'
import { pokemonLabel, toApiName } from './format.js'

const GRAPHQL_URL = 'https://graphql.pokeapi.co/v1beta2'

// Loads the types and stats of every Pokemon at once; the normal API needs a request for each.
const QUERY = `{
  pokemon(order_by: { id: asc }) {
    id
    name
    types: pokemontypes(order_by: { slot: asc }) { type { name } }
    stats: pokemonstats(order_by: { stat_id: asc }) { base_stat }
    species: pokemonspecy {
      id
      name
      generation { name }
      names: pokemonspeciesnames(where: { language: { name: { _eq: "en" } } }) {
        name
        language { name }
      }
    }
  }
}`

export async function getEveryone() {
  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: QUERY }),
  })
  const { data, errors } = await response.json()
  if (!data) throw new Error(`PokeAPI couldn't list every Pokemon: ${JSON.stringify(errors)}`)
  return listEveryone(data.pokemon)
}

export function listEveryone(rows) {
  const seen = new Set()
  return rows.map(({ id, name, types, stats, species }) => {
    // Forms such as Pikachu's caps only look different, so lists can leave them out.
    const key = JSON.stringify([species.id, types, stats])
    const repeat = seen.has(key)
    seen.add(key)

    const values = stats.map((s) => s.base_stat) // in the same order as STAT_LABELS
    return {
      id,
      name,
      species: species.name,
      speciesId: species.id,
      label: pokemonLabel(name, species),
      generation: species.generation.name.split('-')[1].toUpperCase(),
      types: types.map((t) => t.type.name),
      stats: {
        ...Object.fromEntries(Object.keys(STAT_LABELS).map((stat, i) => [stat, values[i]])),
        total: values.reduce((sum, value) => sum + value, 0),
      },
      repeat,
    }
  })
}

export function filterPokemon(everyone, { type, generation, sort, min }) {
  return everyone
    .filter(
      (p) =>
        !p.repeat &&
        (!type || p.types.includes(type)) &&
        (!generation || p.generation === generation) &&
        (!sort || p.stats[sort] >= Number(min))
    )
    .sort((a, b) => (sort && b.stats[sort] - a.stats[sort]) || a.speciesId - b.speciesId)
}

export function findPokemon(everyone, text) {
  const name = toApiName(text)
  return (
    everyone.find((p) => p.name === name || String(p.id) === name) ??
    everyone.find((p) => p.species === name) // "deoxys" is only listed by form; the default is first
  )
}
