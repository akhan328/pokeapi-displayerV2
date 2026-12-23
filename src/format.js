// Hitmonlee, Hitmonchan and Hitmontop depend on which stat is higher.
const STAT_COMPARISONS = {
  1: 'Attack > Defense',
  0: 'Attack = Defense',
  '-1': 'Attack < Defense',
}

const METHOD_LABELS = {
  'level-up': 'Level up',
  machine: 'TM / HM',
  egg: 'Breeding',
  tutor: 'Move tutor',
  reminder: 'Move reminder',
  train: 'Training',
  'light-ball-egg': 'Breeding with a Light Ball',
  'xd-purification': 'Purification',
  'stadium-surfing-pikachu': 'Pokemon Stadium prize',
}

// Newest first. PokeAPI's ids don't follow release order: the 1996 games were added late.
const GAME_LABELS = {
  champions: 'Champions',
  'mega-dimension': 'Legends: Z-A - Mega Dimension',
  'legends-za': 'Legends: Z-A',
  'the-indigo-disk': 'Scarlet & Violet - The Indigo Disk',
  'the-teal-mask': 'Scarlet & Violet - The Teal Mask',
  'scarlet-violet': 'Scarlet & Violet',
  'legends-arceus': 'Legends: Arceus',
  'brilliant-diamond-shining-pearl': 'Brilliant Diamond & Shining Pearl',
  'the-crown-tundra': 'Sword & Shield - The Crown Tundra',
  'the-isle-of-armor': 'Sword & Shield - The Isle of Armor',
  'sword-shield': 'Sword & Shield',
  'lets-go-pikachu-lets-go-eevee': "Let's Go, Pikachu! & Eevee!",
  'ultra-sun-ultra-moon': 'Ultra Sun & Ultra Moon',
  'sun-moon': 'Sun & Moon',
  'omega-ruby-alpha-sapphire': 'Omega Ruby & Alpha Sapphire',
  'x-y': 'X & Y',
  'black-2-white-2': 'Black 2 & White 2',
  'black-white': 'Black & White',
  'heartgold-soulsilver': 'HeartGold & SoulSilver',
  platinum: 'Platinum',
  'diamond-pearl': 'Diamond & Pearl',
  'firered-leafgreen': 'FireRed & LeafGreen',
  xd: 'XD: Gale of Darkness',
  colosseum: 'Colosseum',
  emerald: 'Emerald',
  'ruby-sapphire': 'Ruby & Sapphire',
  crystal: 'Crystal',
  'gold-silver': 'Gold & Silver',
  yellow: 'Yellow',
  'red-blue': 'Red & Blue',
  'blue-japan': 'Blue (Japan)',
  'red-green-japan': 'Red & Green (Japan)',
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

// Moves differ between games, so this lists every game, newest first:
// [{ name, label, hasLevels, groups: [['Level up', ['Lv 4: Ember']], ...] }]
export function movesByGame(moves) {
  const games = {}
  for (const { move, version_group_details: details } of moves) {
    for (const { level_learned_at: level, move_learn_method: method, version_group: game } of details) {
      games[game.name] ??= {}
      games[game.name][method.name] ??= []
      games[game.name][method.name].push({ name: capitalize(spaceCase(move.name)), level })
    }
  }

  const listMoves = (method, learned) => {
    const names = learned
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
      .map(({ name, level }) => {
        if (method !== 'level-up') return name
        return level ? `Lv ${level}: ${name}` : `Evolving: ${name}`
      })
    return [...new Set(names)]
  }
  const gameOrder = Object.keys(GAME_LABELS) // games missing from it are newer, so they go first
  const methodOrder = Object.keys(METHOD_LABELS)
  return Object.keys(games)
    .sort((a, b) => gameOrder.indexOf(a) - gameOrder.indexOf(b))
    .map((name) => ({
      name,
      label: GAME_LABELS[name] ?? titleCase(name),
      hasLevels: 'level-up' in games[name],
      groups: [...new Set([...methodOrder, ...Object.keys(games[name])])]
        .filter((method) => method in games[name])
        .map((method) => [
          METHOD_LABELS[method] ?? capitalize(spaceCase(method)),
          listMoves(method, games[name][method]),
        ]),
    }))
}
