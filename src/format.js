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
// [{ name, label, hasLevels, groups: [{ method: 'Level up', moves: [{ name: 'ember', label: 'Lv 4: Ember' }] }] }]
export function movesByGame(moves) {
  const games = {}
  for (const { move, version_group_details: details } of moves) {
    for (const { level_learned_at: level, move_learn_method: method, version_group: game } of details) {
      games[game.name] ??= {}
      games[game.name][method.name] ??= []
      games[game.name][method.name].push({ name: move.name, level })
    }
  }

  const listMoves = (method, learned) => {
    const labels = learned
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
      .map(({ name, level }) => {
        const label = capitalize(spaceCase(name))
        if (method !== 'level-up') return [label, name]
        return [level ? `Lv ${level}: ${label}` : `Evolving: ${label}`, name]
      })
    return [...new Map(labels)].map(([label, name]) => ({ name, label })) // each label once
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
        .map((method) => ({
          method: METHOD_LABELS[method] ?? capitalize(spaceCase(method)),
          moves: listMoves(method, games[name][method]),
        })),
    }))
}

// Until Diamond & Pearl, damaging moves of these types were special and all others physical.
const OLD_SPECIAL_TYPES = [
  'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark',
]

const isEnglish = (entry) => entry.language.name === 'en'

// What a move or ability does.
export function englishEffect({ effect_entries: effects, flavor_text_entries: texts }) {
  const text = effects.find(isEnglish)?.short_effect ?? texts.findLast(isEnglish)?.flavor_text
  return text ? joinLines(text) : null
}

// A move as it was in the given game: PokeAPI lists today's values, plus the
// old ones with the game each of them changed in.
export function moveDetails(move, game) {
  const newestFirst = Object.keys(GAME_LABELS)
  const age = (name) => newestFirst.indexOf(name)
  const past = move.past_values
    .filter((old) => age(game) > age(old.version_group.name))
    .sort((a, b) => age(b.version_group.name) - age(a.version_group.name))
  const inGame = (key) => past.find((old) => old[key] != null)?.[key] ?? move[key]

  const type = inGame('type').name
  let category = move.damage_class.name
  if (category !== 'status' && age(game) > age('diamond-pearl')) {
    category = OLD_SPECIAL_TYPES.includes(type) ? 'special' : 'physical'
  }
  const oldEffect = past.find((old) => old.effect_entries.some(isEnglish))
  return {
    type,
    category,
    power: inGame('power'),
    accuracy: inGame('accuracy'),
    pp: inGame('pp'),
    chance: oldEffect ? oldEffect.effect_chance : inGame('effect_chance'),
    description: englishEffect({ ...move, ...(oldEffect && { effect_entries: oldEffect.effect_entries }) }),
  }
}

// The only Megas that don't evolve from the form their name suggests.
const MEGA_BASES = {
  'floette-mega': 'floette-eternal',
  'zygarde-mega': 'zygarde-complete',
}

// Picks a Mega's starting form from its species' forms, which PokeAPI lists default first.
export function megaBase(mega, forms) {
  const name = MEGA_BASES[mega] ?? mega.replace(/-mega(-.)?$/, '')
  return forms.includes(name) ? name : forms[0]
}

export function statChanges(before, after) {
  return before
    .map(({ stat, base_stat: from }, i) => {
      const to = after[i].base_stat
      return { name: stat.name, from, to, change: `${to > from ? '+' : ''}${to - from}` }
    })
    .filter(({ from, to }) => from !== to)
}

// These have a pattern for what they evolve into (or came from) but look the same themselves.
const ONE_LOOK = ['mothim', 'scatterbug', 'spewpa']

// Looks that change little more than the picture, such as Unown's letters. PokeAPI names the
// pictures "<id>.png" for the usual look and "<id>-<look>.png" for the others.
export function listLooks({ id, species, forms }) {
  if (forms.length < 2 || ONE_LOOK.includes(species.name)) return []
  const usual = species.name === 'xerneas' ? 'xerneas-neutral' : forms[0].name
  return forms
    .filter(({ name }) => name !== 'arceus-unknown') // never released, so it has no picture
    .map(({ name }) => {
      const look = name.slice(species.name.length + 1)
      return {
        name,
        title: titleCase(look) || 'Normal',
        file: name === usual ? `${id}` : `${id}-${look}`,
      }
    })
}

const VERSION_LABELS = {
  firered: 'FireRed',
  leafgreen: 'LeafGreen',
  heartgold: 'HeartGold',
  soulsilver: 'SoulSilver',
  xd: 'XD: Gale of Darkness',
  'lets-go-pikachu': "Let's Go, Pikachu!",
  'lets-go-eevee': "Let's Go, Eevee!",
  'the-isle-of-armor-sword': 'Sword - The Isle of Armor',
  'the-isle-of-armor-shield': 'Shield - The Isle of Armor',
  'the-crown-tundra-sword': 'Sword - The Crown Tundra',
  'the-crown-tundra-shield': 'Shield - The Crown Tundra',
  'red-japan': 'Red (Japan)',
  'green-japan': 'Green (Japan)',
  'blue-japan': 'Blue (Japan)',
  'legends-arceus': 'Legends: Arceus',
  'legends-za': 'Legends: Z-A',
}

const CATCH_LABELS = {
  walk: 'walking',
  surf: 'surfing',
  static: 'fixed encounter',
  sos: 'SOS call',
  'npc-trade': 'in-game trade',
}

// Versions are single games, such as Red. PokeAPI numbers them by release, except for these
// ones it added late: Colosseum and XD go between LeafGreen (11) and Diamond (12).
const LATE_VERSIONS = {
  colosseum: 11.1,
  xd: 11.2,
  'red-japan': 0,
  'green-japan': 0,
  'blue-japan': 0,
}
const release = ({ name, url }) => LATE_VERSIONS[name] ?? idFromUrl(url)

const versionLabel = (name) => VERSION_LABELS[name] ?? titleCase(name)

function placeName(area) {
  return titleCase(area.replace(/-area$/, '')).replace(/\b(b?\d+f|[ns][ew])\b/gi, (code) =>
    code.toUpperCase()
  )
}

// [{ name, label, places: [{ name: 'Viridian Forest', details: 'Walking, Lv 3-5' }] }]
export function placesByVersion(encounters) {
  const versions = encounters.flatMap((e) => e.version_details.map((v) => v.version))
  const unique = [...new Map(versions.map((v) => [v.name, v])).values()]
  unique.sort((a, b) => release(b) - release(a))

  return unique.map(({ name }) => ({
    name,
    label: versionLabel(name),
    places: encounters
      .flatMap(({ location_area: area, version_details: found }) => {
        const details = found.find((v) => v.version.name === name)?.encounter_details
        if (!details) return []
        const methods = new Set(
          details.map(({ method }) => CATCH_LABELS[method.name] ?? spaceCase(method.name))
        )
        const min = Math.min(...details.map((d) => d.min_level))
        const max = Math.max(...details.map((d) => d.max_level))
        const levels = min === max ? min : `${min}-${max}`
        return {
          name: placeName(area.name),
          details: `${capitalize([...methods].join(', '))}, Lv ${levels}`,
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })),
  }))
}

// Every different English text, newest first, with the games that use it.
export function dexEntries(texts) {
  const entries = {}
  const english = texts.filter(isEnglish).sort((a, b) => release(b.version) - release(a.version))
  for (const { flavor_text, version } of english) {
    const text = joinLines(flavor_text)
    const key = text.toLowerCase().replace(/\s/g, '') // some games only differ in capitals
    entries[key] ??= { games: [], text }
    entries[key].games.push(versionLabel(version.name))
  }
  return Object.values(entries).map(({ games, text }) => ({ games: games.join(' · '), text }))
}

export function heldItem({ item, version_details: details }) {
  const [newest] = [...details].sort((a, b) => release(b.version) - release(a.version))
  return {
    name: capitalize(spaceCase(item.name)),
    chance: `${newest.rarity}% chance in ${versionLabel(newest.version.name)}`,
  }
}

// Left out: Japanese and Latin American Spanish are listed twice with the same names.
const SKIPPED_LANGUAGES = ['en', 'ja-hrkt', 'es-419']

export function otherNames(names) {
  const languages = new Intl.DisplayNames('en', { type: 'language' })
  return names
    .filter(({ language }) => !SKIPPED_LANGUAGES.includes(language.name))
    .map(({ language, name }) => {
      const code = language.name.replace('roma', 'Latn') // the standard code for Latin letters
      return {
        code,
        language: code === 'ja-Latn' ? 'Japanese (romanized)' : languages.of(code),
        name,
      }
    })
    .sort((a, b) => a.language.localeCompare(b.language))
}
