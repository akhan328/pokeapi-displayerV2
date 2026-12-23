// Hitmonlee, Hitmonchan and Hitmontop depend on which stat is higher.
const STAT_COMPARISONS = {
  1: 'Attack > Defense',
  0: 'Attack = Defense',
  '-1': 'Attack < Defense',
}

const METHOD_LABELS = {
  'level-up': 'Level up',
  machine: 'TM',
  egg: 'Breeding',
  tutor: 'Move tutor',
  reminder: 'Move reminder',
}

const GAME_LABELS = {
  'ultra-sun-ultra-moon': 'Ultra Sun & Ultra Moon',
  'omega-ruby-alpha-sapphire': 'Omega Ruby & Alpha Sapphire',
  'lets-go-pikachu-lets-go-eevee': "Let's Go, Pikachu! & Eevee!",
  'sword-shield': 'Sword & Shield',
  'brilliant-diamond-shining-pearl': 'Brilliant Diamond & Shining Pearl',
  'legends-arceus': 'Legends: Arceus',
  'scarlet-violet': 'Scarlet & Violet',
  'legends-za': 'Legends: Z-A',
}

export function idFromUrl(url) {
  return Number(url.split('/').filter(Boolean).pop())
}

export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function spaceCase(text) {
  return text.replace(/-/g, ' ')
}

export function titleCase(text) {
  return text.split('-').map(capitalize).join(' ')
}

// "charizard-mega-x" becomes "Charizard (Mega X)", using the species' official English name.
export function pokemonLabel(name, species) {
  const english = species.names.find((entry) => entry.language.name === 'en')
  const label = english ? english.name : titleCase(species.name)
  const form = name.slice(species.name.length + 1)
  return form ? `${label} (${titleCase(form)})` : label
}

// PokeAPI's descriptions keep the line breaks from the games.
export function joinLines(text) {
  return text
    .replace(/\u00ad[\n\f]/g, '') // hidden hyphen: "be-comes" is one word
    .replace(/(\S-)[\n\f]/g, '$1') // "10000-volt", but a dash like "move - not" keeps its space
    .replace(/[\n\f]/g, ' ')
}

// Turns what people type ("#025", "Mr. Mime", "Flabébé") into PokeAPI's format.
export function toApiName(text) {
  return text
    .toLowerCase()
    .replace('♀', '-f')
    .replace('♂', '-m')
    .normalize('NFD') // splits "é" into "e" + accent so the accent is dropped below
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^0+(?=\d)/, '')
}

export function formatEvolutionCondition(methods) {
  const details = methods.find((m) => m.is_default) ?? methods[0]
  if (!details) return null
  const parts = []
  if (details.min_level) parts.push(`Level ${details.min_level}`)
  if (details.item) parts.push(`Use ${capitalize(spaceCase(details.item.name))}`)
  if (details.held_item) parts.push(`Hold ${capitalize(spaceCase(details.held_item.name))}`)
  if (details.min_happiness) parts.push(`Happiness ${details.min_happiness}+`)
  if (details.min_beauty) parts.push(`Beauty ${details.min_beauty}+`)
  if (details.time_of_day) parts.push(capitalize(details.time_of_day))
  if (details.known_move) parts.push(`Know ${capitalize(spaceCase(details.known_move.name))}`)
  if (details.known_move_type) parts.push(`Know a ${capitalize(details.known_move_type.name)} move`)
  if (details.used_move) {
    const style = details.trigger?.name === 'agile-style-move' ? ' in agile style' : ''
    parts.push(`Use ${capitalize(spaceCase(details.used_move.name))} ${details.min_move_count} times${style}`)
  }
  if (details.min_steps) parts.push(`Walk ${details.min_steps} steps`)
  if (details.min_damage_taken) {
    const kind = details.trigger?.name === 'recoil-damage' ? 'recoil damage' : 'damage'
    parts.push(`Take ${details.min_damage_taken} ${kind}`)
  }
  // If methods differ by gender, both evolve and gender only picks the form (e.g. Meowstic).
  if (details.gender && methods.every((m) => m.gender === details.gender)) {
    parts.push(details.gender === 1 ? 'Female' : 'Male')
  }
  if (details.relative_physical_stats !== null) {
    parts.push(STAT_COMPARISONS[details.relative_physical_stats])
  }
  if (details.party_species) parts.push(`With ${capitalize(spaceCase(details.party_species.name))} in party`)
  if (details.party_type) parts.push(`With a ${capitalize(details.party_type.name)} type in party`)
  if (details.location) parts.push(`At ${capitalize(spaceCase(details.location.name))}`)
  if (details.needs_overworld_rain) parts.push('While raining')
  if (details.turn_upside_down) parts.push('Console upside down')
  if (details.needs_multiplayer) parts.push('In multiplayer')
  if (details.trigger && details.trigger.name === 'trade') {
    parts.push(details.trade_species ? `Trade for ${capitalize(spaceCase(details.trade_species.name))}` : 'Trade')
  }
  if (details.trigger && details.trigger.name === 'shed') parts.push('Has empty slot')
  if (parts.length === 0 && details.trigger) {
    parts.push(capitalize(spaceCase(details.trigger.name)))
  }
  return parts.join(', ')
}

// Groups attack types by how much damage they do: [[4, ['rock']], [2, ['water']], ...].
// Types that do normal damage are left out.
export function typeMatchups(types) {
  const damage = {}
  const multiply = (attackers, by) =>
    attackers.forEach(({ name }) => (damage[name] = (damage[name] ?? 1) * by))
  for (const { damage_relations: relations } of types) {
    multiply(relations.double_damage_from, 2)
    multiply(relations.half_damage_from, 0.5)
    multiply(relations.no_damage_from, 0)
  }
  return [4, 2, 0.5, 0.25, 0]
    .map((by) => [by, Object.keys(damage).filter((name) => damage[name] === by)])
    .filter(([, names]) => names.length > 0)
}

// Moves differ between games, so this uses the newest game that has level-up moves.
export function groupMoves(moves) {
  const learned = moves.flatMap(({ move, version_group_details: details }) =>
    details.map((d) => ({
      name: capitalize(spaceCase(move.name)),
      level: d.level_learned_at,
      method: d.move_learn_method.name,
      game: d.version_group,
    }))
  )
  const [newest] = learned
    // PokeAPI added the 1996 Japanese games late, so their ids look like the newest.
    .filter((m) => m.method === 'level-up' && !m.game.name.endsWith('-japan'))
    .map((m) => m.game)
    .sort((a, b) => idFromUrl(b.url) - idFromUrl(a.url))
  if (!newest) return null

  const inGame = learned
    .filter((m) => m.game.name === newest.name)
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
  const methods = new Set([...Object.keys(METHOD_LABELS), ...inGame.map((m) => m.method)])
  const groups = [...methods].map((method) => {
    const names = inGame
      .filter((m) => m.method === method)
      .map(({ name, level }) => {
        if (method !== 'level-up') return name
        return level ? `Lv ${level}: ${name}` : `Evolving: ${name}`
      })
    return [METHOD_LABELS[method] ?? capitalize(spaceCase(method)), [...new Set(names)]]
  })
  return {
    game: GAME_LABELS[newest.name] ?? titleCase(newest.name),
    groups: groups.filter(([, names]) => names.length > 0),
  }
}
