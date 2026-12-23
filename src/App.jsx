import { useEffect, useEffectEvent, useRef, useState } from 'react'
import qUnown from './assets/qUnown.png'
import './App.css'
import Browse from './Browse.jsx'
import Compare from './Compare.jsx'
import { ARTWORK_URL, SPRITE_URL, STAT_LABELS } from './constants.js'
import { findPokemon, getEveryone } from './everyone.js'
import {
  capitalize,
  dexEntries,
  englishEffect,
  formatEvolutionCondition,
  heldItem,
  idFromUrl,
  joinLines,
  listLooks,
  megaBase,
  moveDetails,
  movesByGame,
  otherNames,
  placesByVersion,
  pokemonLabel,
  spaceCase,
  statChanges,
  titleCase,
  toApiName,
  typeMatchups,
} from './format.js'
import Guess from './Guess.jsx'
import StatCalculator from './StatCalculator.jsx'
import Team from './Team.jsx'
import TypeBadge from './TypeBadge.jsx'

const API_URL = 'https://pokeapi.co/api/v2/pokemon/'
const SPECIES_URL = 'https://pokeapi.co/api/v2/pokemon-species/'
const MOVE_URL = 'https://pokeapi.co/api/v2/move/'
const FORM_URL = 'https://pokeapi.co/api/v2/pokemon-form/'

// PokeAPI's own names differ from the ones in the games.
const EGG_GROUP_LABELS = {
  water1: 'Water 1',
  water2: 'Water 2',
  water3: 'Water 3',
  ground: 'Field',
  plant: 'Grass',
  humanshape: 'Human-Like',
  indeterminate: 'Amorphous',
  'no-eggs': 'Undiscovered',
}

const SPRITE_LABELS = [
  ['front_default', 'Front'],
  ['back_default', 'Back'],
  ['front_shiny', 'Shiny'],
  ['back_shiny', 'Shiny Back'],
  ['front_female', 'Female'],
  ['back_female', 'Female Back'],
  ['front_shiny_female', 'Shiny Female'],
  ['back_shiny_female', 'Shiny Female Back'],
]

// Pages other than a single Pokemon, opened with an address like ?page=browse.
const PAGES = {
  browse: 'Browse all',
  compare: 'Compare',
  team: 'Team builder',
  guess: "Who's that Pokemon?",
}

async function getEvolutionStages(evolutionChainUrl) {
  const response = await fetch(evolutionChainUrl)
  const data = await response.json()

  const stages = []
  let currentNodes = [{ node: data.chain, condition: null }]

  while (currentNodes.length > 0) {
    stages.push(
      currentNodes.map(({ node, condition }) => ({
        name: node.species.name,
        id: idFromUrl(node.species.url),
        condition,
      }))
    )
    const nextNodes = []
    currentNodes.forEach(({ node }) => {
      node.evolves_to.forEach((child) => {
        nextNodes.push({
          node: child,
          condition: formatEvolutionCondition(child.evolution_details),
        })
      })
    })
    currentNodes = nextNodes
  }

  return stages
}

async function getMatchups(types) {
  const responses = await Promise.all(types.map((t) => fetch(t.type.url)))
  return typeMatchups(await Promise.all(responses.map((r) => r.json())))
}

async function fetchJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response.json()
}

async function getMegas(speciesData) {
  const forms = speciesData.varieties.map((v) => v.pokemon.name)
  const megas = forms.filter((name) => /-mega(-|$)/.test(name))
  return Promise.all(
    megas.map(async (name) => {
      const [mega, base, form] = await Promise.all([
        fetchJson(API_URL + name),
        fetchJson(API_URL + megaBase(name, forms)),
        fetchJson(FORM_URL + name),
      ])
      const [stone] = form.trigger_conditions
      return {
        name,
        label: pokemonLabel(name, speciesData),
        image: mega.sprites.other['official-artwork'].front_default ?? mega.sprites.front_default,
        types: mega.types.map((t) => t.type.name),
        ability: mega.abilities[0] ? titleCase(mega.abilities[0].ability.name) : 'Unknown',
        needs: stone ? titleCase(stone.name) : 'Dragon Ascent (move)', // only Rayquaza has no stone
        stats: statChanges(base.stats, mega.stats),
      }
    })
  )
}

// The TM, HM or TR that teaches the move in the given game, such as "HM02".
async function getMachine({ machines }, game) {
  const entry = machines.find((m) => m.version_group.name === game)
  if (!entry) return
  return (await fetchJson(entry.machine.url)).item.name.toUpperCase()
}

function GamePicker({ label, games, value, onChange }) {
  return (
    <select
      className="browse-button game-select"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {games.map((game) => (
        <option key={game.name} value={game.name}>
          {game.label}
        </option>
      ))}
    </select>
  )
}

function MoveDialog({ move, game, onClose }) {
  const dialog = useRef(null)
  useEffect(() => dialog.current.showModal(), [])

  const details = move.data && moveDetails(move.data, game.name)
  return (
    <dialog
      ref={dialog}
      className="move-dialog"
      aria-labelledby="move-name"
      closedby="any" // clicking outside closes it, where the browser supports that
      onClose={onClose}
    >
      <h2 id="move-name" className="section-title">
        {spaceCase(move.name)}
      </h2>
      <div role="status">
        {!move.data && !move.failed && <p>Loading...</p>}
        {move.failed && <p>This move could not be loaded. Close this and try again.</p>}
        {details && (
          <>
            <p className="info-label">In {game.label}</p>
            <div className="type-list">
              <TypeBadge type={details.type} />
            </div>
            <div className="info-grid">
              {[
                ['Category', capitalize(details.category)],
                ['Power', details.power ?? '—'],
                ['Accuracy', details.accuracy ? `${details.accuracy}%` : '—'],
                ['PP', details.pp ?? '—'],
                ['Effect chance', details.chance && `${details.chance}%`],
                ['Taught by', move.machine],
              ].map(
                ([label, value]) =>
                  value && (
                    <div key={label} className="info-item">
                      <span className="info-label">{label}</span>
                      <span className="info-value">{value}</span>
                    </div>
                  )
              )}
            </div>
            <p>{details.description ?? 'No description available.'}</p>
          </>
        )}
      </div>
      <form method="dialog">
        <button className="browse-button">Close</button>
      </form>
    </dialog>
  )
}

function App() {
  const searchBox = useRef(null)
  const latestSearch = useRef(0) // replies from any older search are ignored

  const [pokemon, setPokemon] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [shiny, setShiny] = useState(false)
  const [animated, setAnimated] = useState(false) // sprites panel
  const [look, setLook] = useState(null) // picked in the looks panel or with the male/female button
  const [game, setGame] = useState(null) // picked in the moves panel, kept for the next Pokemon
  const [version, setVersion] = useState(null) // picked in the locations panel, also kept
  const [build, setBuild] = useState({ level: '50', nature: 'Hardy' }) // stat calculator, also kept
  const [move, setMove] = useState(null) // open in the pop-up: { name, data, machine, failed }
  const [names, setNames] = useState([]) // suggestions for the search box
  const [lastId, setLastId] = useState(0) // highest Pokedex number
  const [page, setPage] = useState(null) // one of PAGES
  const [picked, setPicked] = useState([]) // names in the address of pages like Compare
  const [everyone, setEveryone] = useState(null) // loaded when a page first needs it
  const [filters, setFilters] = useState({ type: '', generation: '', sort: '', min: '' }) // browse

  async function getPokemon(name) {
    const search = ++latestSearch.current
    setLoading(true)
    setError(null)
    let message = "Couldn't load that Pokemon from PokeAPI. Please try again."

    try {
      let response = await fetch(API_URL + name)
      if (response.status === 404) {
        // Some species (e.g. "deoxys") are only listed by form, so load the default one.
        response = await fetch(SPECIES_URL + name)
        if (response.ok) {
          const { varieties } = await response.json()
          response = await fetch(varieties.find((v) => v.is_default).pokemon.url)
        }
      }
      // PokeAPI answers 403 instead of 404 for names in other alphabets.
      if (response.status === 404 || response.status === 403) {
        message = `Couldn't find a Pokemon named "${name}"`
      }
      if (!response.ok) throw new Error(message)
      const data = await response.json()

      const speciesResponse = await fetch(data.species.url)
      const speciesData = await speciesResponse.json()

      const flavorEntry = speciesData.flavor_text_entries.find(
        (entry) => entry.language.name === 'en'
      )
      const genusEntry = speciesData.genera.find(
        (entry) => entry.language.name === 'en'
      )

      // The rest of the page still works without these, so don't fail the search.
      const orNull = (err) => {
        console.error(err)
        return null
      }
      const [evolutionStages, matchups, megas, places, abilityEffects] = await Promise.all([
        getEvolutionStages(speciesData.evolution_chain.url).catch(orNull),
        getMatchups(data.types).catch(orNull),
        getMegas(speciesData).catch(orNull),
        fetchJson(data.location_area_encounters).then(placesByVersion).catch(orNull),
        Promise.all(
          data.abilities.map((a) => fetchJson(a.ability.url).then(englishEffect).catch(orNull))
        ),
      ])

      const sprites = SPRITE_LABELS.map(([key, label]) => ({
        key,
        label,
        src: data.sprites[key],
      })).filter((s) => s.src)

      if (data.sprites.other?.dream_world?.front_default) {
        sprites.push({
          key: 'dream_world',
          label: 'Dream World',
          src: data.sprites.other.dream_world.front_default,
        })
      }
      if (data.sprites.other?.home?.front_default) {
        sprites.push({
          key: 'home',
          label: 'Home',
          src: data.sprites.other.home.front_default,
        })
      }

      if (search !== latestSearch.current) return
      // Links use the real name, even if the search was "25".
      window.history.replaceState(null, '', `?pokemon=${data.name}`)
      setShiny(false)
      setLook(null)
      setMove(null)
      setPokemon({
        label: pokemonLabel(data.name, speciesData),
        speciesId: idFromUrl(data.species.url),
        isDefault: data.is_default,
        genus: genusEntry ? genusEntry.genus : '',
        image:
          data.sprites.other?.['official-artwork']?.front_default ??
          data.sprites.front_default,
        shinyImage: data.sprites.other?.['official-artwork']?.front_shiny,
        types: data.types.map((t) => t.type.name),
        stats: data.stats.map((s) => ({
          name: s.stat.name,
          value: s.base_stat,
          effort: s.effort,
        })),
        height: data.height / 10,
        weight: data.weight / 10,
        baseExperience: data.base_experience,
        abilities: data.abilities.map((a, i) => ({
          name: spaceCase(a.ability.name),
          hidden: a.is_hidden,
          effect: abilityEffects[i],
        })),
        description: flavorEntry ? joinLines(flavorEntry.flavor_text) : '',
        dexEntries: dexEntries(speciesData.flavor_text_entries),
        otherNames: otherNames(speciesData.names),
        captureRate: speciesData.capture_rate,
        baseHappiness: speciesData.base_happiness,
        growthRate: capitalize(spaceCase(speciesData.growth_rate.name)),
        habitat: speciesData.habitat
          ? capitalize(spaceCase(speciesData.habitat.name))
          : 'Unknown',
        shape: speciesData.shape
          ? capitalize(spaceCase(speciesData.shape.name))
          : 'Unknown',
        color: capitalize(speciesData.color.name),
        generation: `Generation ${speciesData.generation.name.split('-')[1].toUpperCase()}`,
        eggGroups: speciesData.egg_groups.map(
          (g) => EGG_GROUP_LABELS[g.name] ?? capitalize(g.name)
        ),
        hatchCounter: speciesData.hatch_counter,
        genderRate: speciesData.gender_rate,
        isLegendary: speciesData.is_legendary,
        isMythical: speciesData.is_mythical,
        isBaby: speciesData.is_baby,
        heldItems: data.held_items.map(heldItem),
        varieties: speciesData.varieties
          .filter((v) => v.pokemon.name !== data.name)
          .map((v) => ({
            name: v.pokemon.name,
            label: pokemonLabel(v.pokemon.name, speciesData),
          })),
        moves: movesByGame(data.moves),
        cries: data.cries,
        genders: data.sprites.other?.home?.front_female && {
          // Official artwork has no females, so both use the Home pictures to compare them.
          male: {
            label: `${pokemonLabel(data.name, speciesData)} (Male)`,
            image: data.sprites.other.home.front_default,
            shinyImage: data.sprites.other.home.front_shiny,
          },
          female: {
            label: `${pokemonLabel(data.name, speciesData)} (Female)`,
            image: data.sprites.other.home.front_female,
            shinyImage: data.sprites.other.home.front_shiny_female,
          },
        },
        looks: listLooks(data).map(({ name, title, file }) => ({
          name,
          title,
          label: pokemonLabel(name, speciesData),
          sprite: `${SPRITE_URL}${file}.png`,
          image: `${ARTWORK_URL}${file}.png`,
          shinyImage: `${ARTWORK_URL}shiny/${file}.png`,
        })),
        sprites,
        animatedSprites: SPRITE_LABELS.map(([key, label]) => ({
          key,
          label,
          src: data.sprites.other?.showdown?.[key],
        })).filter((s) => s.src),
        evolutionStages,
        matchups,
        megas,
        places,
      })
    } catch (err) {
      if (search !== latestSearch.current) return
      console.error(err)
      setPokemon(null)
      setError(message)
    } finally {
      if (search === latestSearch.current) setLoading(false)
    }
  }

  async function loadEveryone() {
    const search = ++latestSearch.current
    setLoading(true)
    try {
      setEveryone(await getEveryone())
    } catch (err) {
      console.error(err)
      if (search === latestSearch.current) {
        setError("Couldn't load the list of Pokemon from PokeAPI. Please try again.")
      }
    } finally {
      if (search === latestSearch.current) setLoading(false)
    }
  }

  // The address (?pokemon=charizard) decides what is shown, so that links, refresh,
  // Back and Forward all work.
  function nameInAddress() {
    return toApiName(new URLSearchParams(window.location.search).get('pokemon') ?? '')
  }

  function pageInAddress() {
    const name = new URLSearchParams(window.location.search).get('page')
    return Object.keys(PAGES).find((p) => p === name) ?? null
  }

  function showAddress() {
    const name = nameInAddress()
    const newPage = name ? null : pageInAddress()
    setPage(newPage)
    setPicked((new URLSearchParams(window.location.search).get('names') ?? '').split(','))
    if (name) {
      getPokemon(name)
    } else {
      latestSearch.current++
      setLoading(false)
      setPokemon(null)
      setError(null)
      if (newPage && !everyone) loadEveryone()
    }
  }

  function goTo(name) {
    if (page || String(name) !== nameInAddress()) {
      const address = name ? `?pokemon=${encodeURIComponent(name)}` : window.location.pathname
      window.history.pushState(null, '', address)
    }
    showAddress()
  }

  function openPage(name, picks = []) {
    const names = picks.length > 0 ? `&names=${picks.join()}` : ''
    window.history.pushState(null, '', `?page=${name}${names}`)
    showAddress()
  }

  const openAddress = useEffectEvent(() => {
    searchBox.current.value = titleCase(nameInAddress())
    showAddress()
  })

  useEffect(() => {
    const open = () => openAddress()
    open()
    window.addEventListener('popstate', open) // Back and Forward
    return () => window.removeEventListener('popstate', open)
  }, [])

  useEffect(() => {
    fetch(`${API_URL}?limit=10000`)
      .then((response) => response.json())
      .then(({ results }) => {
        setNames(results.map((p) => titleCase(p.name)))
        // PokeAPI lists every species in order, then alternate forms numbered from 10001.
        setLastId(results.filter((p) => idFromUrl(p.url) < 10000).length)
      })
      .catch(console.error) // searching still works without suggestions
  }, [])

  function handleSearch() {
    const pokemonName = toApiName(searchBox.current.value)
    if (pokemonName) {
      goTo(pokemonName)
    }
  }

  function selectPokemon(nameOrId, label) {
    if (searchBox.current) searchBox.current.value = label
    window.scrollTo({ top: 0, behavior: 'smooth' })
    goTo(nameOrId)
  }

  function selectNumber(id) {
    selectPokemon(id, names[id - 1] ?? id)
  }

  async function openMove(name, gameName) {
    const opened = { name }
    setMove(opened)
    let result
    try {
      const data = await fetchJson(`${MOVE_URL}${name}/`)
      const machine = await getMachine(data, gameName).catch(console.error)
      result = { name, data, machine }
    } catch (err) {
      console.error(err)
      result = { name, failed: true }
    }
    // Ignore the answer if the pop-up was closed or shows another move by now.
    setMove((open) => (open === opened ? result : open))
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  function handleClear() {
    goTo('')
    if (searchBox.current) {
      searchBox.current.value = ''
      searchBox.current.focus()
    }
  }

  function genderLabel(rate) {
    if (rate === -1) return 'Genderless'
    const female = (rate / 8) * 100
    const male = 100 - female
    return `${male}% Male / ${female}% Female`
  }

  const findPicked = (max) =>
    picked.flatMap((name) => findPokemon(everyone, name) ?? []).slice(0, max)
  const picture = look ?? pokemon
  const canAnimate = pokemon?.animatedSprites.length > 0
  const places = pokemon?.places?.find((p) => p.name === version) ?? pokemon?.places?.[0]
  const moves =
    pokemon?.moves.find((m) => m.name === game) ??
    pokemon?.moves.find((m) => m.hasLevels) ??
    pokemon?.moves[0]

  return (
    <>
      <div className={`card${!pokemon && !page ? ' card--compact' : ''}`}>
        <div className="card-top">
          <div className="card-lights">
            <span className="card-light card-light--main" />
            <span className="card-light card-light--red" />
            <span className="card-light card-light--yellow" />
            <span className="card-light card-light--green" />
          </div>
          {(pokemon || page || error) && (
            <button
              className="card-close-button"
              onClick={handleClear}
              aria-label="Clear search"
              title="Clear search"
            >
              &times;
            </button>
          )}
        </div>
        <div className="screen">
        <div className="search">
          <input
            type="text"
            className="search-input"
            placeholder="Enter Pokemon Name"
            aria-label="Pokemon name or number"
            list="pokemon-names"
            ref={searchBox}
            onKeyDown={handleKeyDown}
          />
          <datalist id="pokemon-names">
            {names.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <button className="search-button" onClick={handleSearch}>
            Search
          </button>
        </div>

        <nav className="browse" aria-label="Browse Pokemon">
          {pokemon && (
            <button
              className="browse-button"
              disabled={pokemon.speciesId === 1}
              onClick={() => selectNumber(pokemon.speciesId - 1)}
            >
              Previous
            </button>
          )}
          <button
            className="browse-button"
            disabled={!lastId}
            onClick={() => selectNumber(1 + Math.floor(Math.random() * lastId))}
          >
            Random
          </button>
          {pokemon && (
            <button
              className="browse-button"
              disabled={pokemon.speciesId === lastId}
              onClick={() => selectNumber(pokemon.speciesId + 1)}
            >
              Next
            </button>
          )}
        </nav>

        {/* Always on the page, so screen readers announce what appears inside it. */}
        <div role="status">
          {loading && <p className="status-message">Loading...</p>}
          {error && <p className="status-message error">{error}</p>}
          {!loading && pokemon && (
            <p className="visually-hidden">Showing {pokemon.label}</p>
          )}
        </div>

        {!loading && !error && page === 'browse' && (
          <Browse
            everyone={everyone}
            filters={filters}
            onFilter={setFilters}
            onSelect={selectPokemon}
          />
        )}

        {!loading && !error && page === 'compare' && (
          <Compare
            everyone={everyone}
            picked={findPicked(2)}
            onPick={(picks) => openPage('compare', picks.map((p) => p.name))}
          />
        )}

        {!loading && !error && page === 'team' && (
          <Team
            everyone={everyone}
            picked={findPicked(6)}
            onPick={(picks) => openPage('team', picks.map((p) => p.name))}
          />
        )}

        {!loading && !error && page === 'guess' && <Guess everyone={everyone} />}

        {!loading && !error && !pokemon && !page && (
          <div className="empty-state">
            <img src={qUnown} className="empty-image" alt="" />
            <p>Search for a Pokemon to see its details</p>
            <nav className="browse" aria-label="More pages">
              {Object.entries(PAGES).map(([name, label]) => (
                <button key={name} className="browse-button" onClick={() => openPage(name)}>
                  {label}
                </button>
              ))}
            </nav>
          </div>
        )}

        {!loading && pokemon && (
          <div className="pokemon-details">
            <div className="pokemon-header">
              <h1 className="pokemon-name">{pokemon.label}</h1>
              <span className="pokemon-id">
                #{String(pokemon.speciesId).padStart(3, '0')}
              </span>
            </div>
            {pokemon.genus && <p className="pokemon-genus">{pokemon.genus}</p>}

            <div className="flag-list">
              {pokemon.isLegendary && <span className="flag-badge legendary">Legendary</span>}
              {pokemon.isMythical && <span className="flag-badge mythical">Mythical</span>}
              {pokemon.isBaby && <span className="flag-badge baby">Baby</span>}
            </div>

            <img
              src={shiny ? picture.shinyImage : picture.image}
              className="pokemon-image"
              alt={shiny ? `Shiny ${picture.label}` : picture.label}
            />
            <div className="picture-buttons">
              {pokemon.shinyImage && (
                <button className="browse-button" onClick={() => setShiny(!shiny)}>
                  {shiny ? 'Show normal' : 'Show shiny'}
                </button>
              )}
              {pokemon.genders && pokemon.looks.length === 0 && (
                <button
                  className="browse-button"
                  onClick={() =>
                    setLook(look === pokemon.genders.female ? pokemon.genders.male : pokemon.genders.female)
                  }
                >
                  {look === pokemon.genders.female ? 'Show male' : 'Show female'}
                </button>
              )}
              <button
                className="browse-button"
                onClick={() => openPage('compare', [nameInAddress()])}
              >
                Compare
              </button>
            </div>

            <div className="type-list">
              {pokemon.types.map((type) => (
                <TypeBadge key={type} type={type} />
              ))}
            </div>

            {pokemon.description && (
              <p className="pokemon-description">{pokemon.description}</p>
            )}

            {(pokemon.cries.latest || pokemon.cries.legacy) && (
              <div className="cries">
                {pokemon.cries.latest && (
                  <div className="cry-item">
                    <span>Cry</span>
                    <audio controls src={pokemon.cries.latest} />
                  </div>
                )}
                {pokemon.cries.legacy && (
                  <div className="cry-item">
                    <span>Legacy Cry</span>
                    <audio controls src={pokemon.cries.legacy} />
                  </div>
                )}
              </div>
            )}

            <div className="main-grid">
              <div className="panel">
                <h2 className="section-title">Info</h2>
                <div className="info-grid">
                  <div className="info-item">
                    <span className="info-label">Height</span>
                    <span className="info-value">{pokemon.height} m</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Weight</span>
                    <span className="info-value">{pokemon.weight} kg</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Base Exp.</span>
                    <span className="info-value">{pokemon.baseExperience}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Capture Rate</span>
                    <span className="info-value">{pokemon.captureRate}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Base Happiness</span>
                    <span className="info-value">{pokemon.baseHappiness}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Growth Rate</span>
                    <span className="info-value">{pokemon.growthRate}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Habitat</span>
                    <span className="info-value">{pokemon.habitat}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Shape</span>
                    <span className="info-value">{pokemon.shape}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Color</span>
                    <span className="info-value">{pokemon.color}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Generation</span>
                    <span className="info-value">{pokemon.generation}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Egg Groups</span>
                    <span className="info-value">{pokemon.eggGroups.join(', ')}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Hatch Counter</span>
                    <span className="info-value">{pokemon.hatchCounter}</span>
                  </div>
                  <div className="info-item wide">
                    <span className="info-label">Gender Ratio</span>
                    <span className="info-value">{genderLabel(pokemon.genderRate)}</span>
                  </div>
                  <div className="info-item wide">
                    <span className="info-label">EV Yield</span>
                    <span className="info-value">
                      {pokemon.stats
                        .filter((stat) => stat.effort > 0)
                        .map((stat) => `${stat.effort} ${STAT_LABELS[stat.name]}`)
                        .join(', ') || 'Unknown'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="panel">
                <h2 className="section-title">Stats</h2>
                <div className="statistics">
                  {pokemon.stats.map((stat) => (
                    <div className="stat-row" key={stat.name}>
                      <span className="stat-label">
                        {STAT_LABELS[stat.name] ?? stat.name}
                      </span>
                      <div className="stat-bar-track">
                        <div
                          className="stat-bar-fill"
                          style={{ width: `${(stat.value / 255) * 100}%` }} // 255 is the highest base stat
                        />
                      </div>
                      <span className="stat-value">{stat.value}</span>
                    </div>
                  ))}
                  <div className="stat-row total">
                    <span className="stat-label">Total</span>
                    <span className="stat-value">
                      {pokemon.stats.reduce((sum, s) => sum + s.value, 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="panel">
                <h2 className="section-title">Abilities</h2>
                {pokemon.abilities.map((ability) => (
                  <div key={ability.name} className="ability">
                    <span className="ability-badge">
                      {capitalize(ability.name)}
                      {ability.hidden && ' (Hidden)'}
                    </span>
                    <p>{ability.effect}</p>
                  </div>
                ))}

                {pokemon.heldItems.length > 0 && (
                  <>
                    <h2 className="section-title">Held Items</h2>
                    {pokemon.heldItems.map((item) => (
                      <div key={item.name} className="ability">
                        <span className="ability-badge item">{item.name}</span>
                        <p>{item.chance}</p>
                      </div>
                    ))}
                  </>
                )}

                {pokemon.varieties.length > 0 && (
                  <>
                    <h2 className="section-title">Other Forms</h2>
                    <div className="ability-list">
                      {pokemon.varieties.map((v) => (
                        <button
                          key={v.name}
                          className="ability-badge variety clickable"
                          onClick={() => selectPokemon(v.name, v.label)}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="panel wide">
                <h2 className="section-title">Weaknesses &amp; Resistances</h2>
                {pokemon.matchups ? (
                  <div className="matchups">
                    {pokemon.matchups.map(([multiplier, types]) => (
                      <div key={multiplier} className="info-item">
                        <span className="info-label">
                          {multiplier ? `Takes ${multiplier}× from` : 'Immune to'}
                        </span>
                        <div className="ability-list">
                          {types.map((type) => (
                            <TypeBadge key={type} type={type} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>Couldn't load the type data. Search again to retry.</p>
                )}
              </div>

              <div className="panel wide">
                <StatCalculator stats={pokemon.stats} build={build} onBuild={setBuild} />
              </div>

              {!pokemon.evolutionStages && (
                <div className="panel wide">
                  <h2 className="section-title">Evolution Chain</h2>
                  <p>Couldn't load the evolution chain. Search again to retry.</p>
                </div>
              )}

              {pokemon.evolutionStages?.length > 1 && (
                <div className="panel wide">
                  <h2 className="section-title">Evolution Chain</h2>
                  <div className="evolution-chain">
                    {pokemon.evolutionStages.map((stage, i) => (
                      <div className="evolution-stage-wrapper" key={i}>
                        {i > 0 && <span className="evolution-arrow">&rarr;</span>}
                        <div className="evolution-stage">
                          {stage.map((entry) => {
                            const isCurrent =
                              entry.id === pokemon.speciesId && pokemon.isDefault
                            return (
                              <button
                                className={`evolution-entry${isCurrent ? ' current' : ''}`}
                                key={entry.name}
                                disabled={isCurrent}
                                onClick={() =>
                                  selectPokemon(entry.id, titleCase(entry.name))
                                }
                              >
                                <img src={`${ARTWORK_URL}${entry.id}.png`} alt={entry.name} />
                                <span className="evolution-name">
                                  {titleCase(entry.name)}
                                </span>
                                {entry.condition && (
                                  <span className="evolution-condition">
                                    {entry.condition}
                                  </span>
                                )}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pokemon.megas?.length > 0 && (
                <div className="panel wide">
                  <h2 className="section-title">Mega Evolution</h2>
                  <div className="mega-list">
                    {pokemon.megas.map((mega) => (
                      <div className="mega" key={mega.name}>
                        <button
                          className="evolution-entry"
                          onClick={() => selectPokemon(mega.name, mega.label)}
                        >
                          <img src={mega.image} alt="" />
                          <span className="evolution-name">{mega.label}</span>
                        </button>
                        <div className="type-list">
                          {mega.types.map((type) => (
                            <TypeBadge key={type} type={type} />
                          ))}
                        </div>
                        <div className="info-grid">
                          <div className="info-item">
                            <span className="info-label">Needs</span>
                            <span className="info-value">{mega.needs}</span>
                          </div>
                          <div className="info-item">
                            <span className="info-label">Ability</span>
                            <span className="info-value">{mega.ability}</span>
                          </div>
                          {mega.stats.map(({ name, from, to, change }) => (
                            <div className="info-item" key={name}>
                              <span className="info-label">{STAT_LABELS[name]}</span>
                              <span className="info-value">
                                {from} → {to} ({change})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pokemon.looks.length > 0 && (
                <div className="panel wide">
                  <h2 className="section-title">Looks ({pokemon.looks.length})</h2>
                  <div className="sprite-gallery looks">
                    {pokemon.looks.map((option) => (
                      <button
                        key={option.name}
                        className="sprite-item"
                        aria-pressed={option.image === picture.image}
                        onClick={() => {
                          setLook(option)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                      >
                        <img src={option.sprite} alt="" loading="lazy" />
                        <span>{option.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="panel wide">
                <h2 className="section-title">Sprites</h2>
                {canAnimate && (
                  <button
                    className="browse-button sprite-button"
                    onClick={() => setAnimated(!animated)}
                  >
                    {animated ? 'Show still' : 'Show animated'}
                  </button>
                )}
                <div className="sprite-gallery">
                  {(animated && canAnimate ? pokemon.animatedSprites : pokemon.sprites).map((sprite) => (
                    <div className="sprite-item" key={sprite.key}>
                      <img src={sprite.src} alt={sprite.label} />
                      <span>{sprite.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {moves && (
                <div className="panel wide">
                  <h2 className="section-title">Moves</h2>
                  <GamePicker
                    label="Game"
                    games={pokemon.moves}
                    value={moves.name}
                    onChange={setGame}
                  />
                  <div className="move-groups">
                    {moves.groups.map(({ method, moves: learned }) => (
                      <div key={method}>
                        <h3 className="info-label">
                          {method} ({learned.length})
                        </h3>
                        <div className="move-list">
                          {learned.map(({ name, label }) => (
                            <button
                              key={label}
                              className="move-badge"
                              onClick={() => openMove(name, moves.name)}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  {move && (
                    <MoveDialog move={move} game={moves} onClose={() => setMove(null)} />
                  )}
                </div>
              )}

              <div className="panel wide">
                <h2 className="section-title">Where to Catch It</h2>
                {places ? (
                  <>
                    <GamePicker
                      label="Game to catch it in"
                      games={pokemon.places}
                      value={places.name}
                      onChange={setVersion}
                    />
                    <ul className="place-list">
                      {places.places.map((place) => (
                        <li key={place.name}>
                          <strong>{place.name}</strong>
                          <span>{place.details}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p>
                    {pokemon.places
                      ? 'PokeAPI lists no wild locations for this Pokemon.'
                      : "Couldn't load the locations. Search again to retry."}
                  </p>
                )}
              </div>

              {pokemon.dexEntries.length > 0 && (
                <div className="panel wide">
                  <h2 className="section-title">Pokedex Entries</h2>
                  <ul className="place-list dex-list">
                    {pokemon.dexEntries.map((entry) => (
                      <li key={entry.text}>
                        <strong>{entry.games}</strong>
                        <span>{entry.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {pokemon.otherNames.length > 0 && (
                <div className="panel wide">
                  <h2 className="section-title">Names in Other Languages</h2>
                  <ul className="place-list">
                    {pokemon.otherNames.map(({ code, language, name }) => (
                      <li key={code}>
                        <strong lang={code}>{name}</strong>
                        <span>{language}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </div>

      <div className="attribution">
        <p>
          Background designed by{' '}
          <a href="https://www.freepik.com/free-vector/gradient-zoom-effect-blue-background_32841000.htm#query=pokemon%20background&position=1&from_view=keyword&track=ais_hybrid&uuid=875b730b-d1a0-4b8b-9da2-b2e8dc0768f9">
            Freepik
          </a>
        </p>
      </div>
    </>
  )
}

export default App
