import { useState } from 'react'
import { SPRITE_URL } from './constants.js'
import { findPokemon } from './everyone.js'
import TypeBadge from './TypeBadge.jsx'

function Picker({ everyone, picked, max, onPick }) {
  const [error, setError] = useState(null)

  function add(e) {
    e.preventDefault()
    const input = e.target.elements.pokemon
    if (!input.value.trim()) return
    const found = findPokemon(everyone, input.value)
    setError(found ? null : `Couldn't find a Pokemon named "${input.value}"`)
    if (!found) return
    input.value = ''
    onPick([...picked, found])
  }

  return (
    <>
      {picked.length < max && (
        <form className="add-form" onSubmit={add}>
          <input
            name="pokemon"
            className="search-input"
            placeholder="Add a Pokemon"
            aria-label="Pokemon to add"
            list="pokemon-names"
          />
          <button className="search-button">Add</button>
        </form>
      )}
      <p className="add-error" role="status">
        {error}
      </p>
      <div className="picked">
        {picked.map((p, i) => (
          <div key={i} className="sprite-item">
            <img src={`${SPRITE_URL}${p.id}.png`} alt="" />
            <span>{p.label}</span>
            <div className="type-list">
              {p.types.map((type) => (
                <TypeBadge key={type} type={type} />
              ))}
            </div>
            <button
              className="browse-button"
              aria-label={`Remove ${p.label}`}
              onClick={() => onPick(picked.filter((_, other) => other !== i))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </>
  )
}

export default Picker
