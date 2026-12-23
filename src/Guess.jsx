import { useState } from 'react'
import { ARTWORK_URL } from './constants.js'
import { findPokemon } from './everyone.js'

function randomPokemon(everyone) {
  const species = everyone.filter((p) => p.id < 10000) // forms are numbered from 10001
  return species[Math.floor(Math.random() * species.length)]
}

function Guess({ everyone }) {
  const [answer, setAnswer] = useState(() => randomPokemon(everyone))
  const [over, setOver] = useState(false)
  const [message, setMessage] = useState('')
  const [streak, setStreak] = useState(0)

  function handleSubmit(e) {
    e.preventDefault()
    const input = e.target.elements.guess
    if (over) {
      input.value = ''
      setAnswer(randomPokemon(everyone))
      setOver(false)
      setMessage('')
      return
    }
    if (!input.value.trim()) return
    const guess = findPokemon(everyone, input.value)
    if (!guess) {
      setMessage(`Couldn't find a Pokemon named "${input.value}"`)
    } else if (guess.speciesId === answer.speciesId) {
      setMessage(`Right! It's ${answer.label}.`)
      setOver(true)
      setStreak(streak + 1)
    } else {
      setMessage(`It's not ${guess.label}. Try again.`)
    }
  }

  function giveUp() {
    setMessage(`It's ${answer.label}.`)
    setOver(true)
    setStreak(0)
  }

  return (
    <div className="panel page guess">
      <h1 className="section-title">Who's That Pokemon?</h1>
      <img
        key={answer.id} // a new picture each time, so the old one never flashes
        src={`${ARTWORK_URL}${answer.id}.png`}
        className={`guess-image${over ? '' : ' silhouette'}`}
        alt={over ? answer.label : 'Silhouette of a Pokemon'}
      />
      <p className="found" role="status">
        {message}
      </p>
      <form className="add-form" onSubmit={handleSubmit}>
        <input
          name="guess"
          className="search-input"
          placeholder="Your guess"
          aria-label="Your guess"
          list="pokemon-names"
          autoComplete="off"
        />
        <button className="search-button">{over ? 'Next' : 'Guess'}</button>
      </form>
      <div className="guess-footer">
        <span>In a row: {streak}</span>
        <button className="browse-button" disabled={over} onClick={giveUp}>
          Give up
        </button>
      </div>
    </div>
  )
}

export default Guess
