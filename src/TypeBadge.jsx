import { TYPE_COLORS } from './constants.js'
import { capitalize } from './format.js'

// White text is only readable on these; the other type colors need dark text.
const WHITE_TEXT_TYPES = ['fighting', 'poison', 'ghost', 'dragon', 'dark']

function TypeBadge({ type }) {
  return (
    <span
      className="type-badge"
      style={{
        background: TYPE_COLORS[type] ?? '#aaa',
        color: WHITE_TEXT_TYPES.includes(type) ? 'white' : '#20211f',
      }}
    >
      {capitalize(type)}
    </span>
  )
}

export default TypeBadge
