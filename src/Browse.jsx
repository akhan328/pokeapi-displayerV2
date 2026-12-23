import { SPRITE_URL, STAT_LABELS, TYPE_COLORS } from './constants.js'
import { filterPokemon } from './everyone.js'
import { capitalize } from './format.js'

const SORTS = { ...STAT_LABELS, total: 'Total' }

function Browse({ everyone, filters, onFilter, onSelect }) {
  const found = filterPokemon(everyone, filters)
  const generations = [...new Set(everyone.map((p) => p.generation))]
  const change = (e) => onFilter({ ...filters, [e.target.name]: e.target.value })

  return (
    <div className="panel page">
      <h1 className="section-title">Browse All Pokemon</h1>
      <div className="filters">
        <label>
          Type
          <select name="type" className="browse-button" value={filters.type} onChange={change}>
            <option value="">Any</option>
            {Object.keys(TYPE_COLORS).map((type) => (
              <option key={type} value={type}>
                {capitalize(type)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Generation
          <select
            name="generation"
            className="browse-button"
            value={filters.generation}
            onChange={change}
          >
            <option value="">Any</option>
            {generations.map((generation) => (
              <option key={generation}>{generation}</option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select name="sort" className="browse-button" value={filters.sort} onChange={change}>
            <option value="">Number</option>
            {Object.entries(SORTS).map(([stat, label]) => (
              <option key={stat} value={stat}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {filters.sort && (
          <label>
            At least
            <input
              name="min"
              type="number"
              min="0"
              className="browse-button"
              value={filters.min}
              onChange={change}
            />
          </label>
        )}
      </div>
      <p className="found" role="status">
        {found.length} Pokemon
      </p>
      <div className="sprite-gallery">
        {found.map((p) => (
          <button key={p.id} className="sprite-item" onClick={() => onSelect(p.name, p.label)}>
            <img src={`${SPRITE_URL}${p.id}.png`} alt="" loading="lazy" />
            <span>{p.label}</span>
            <span>
              {filters.sort
                ? `${SORTS[filters.sort]} ${p.stats[filters.sort]}`
                : `#${String(p.speciesId).padStart(3, '0')}`}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default Browse
