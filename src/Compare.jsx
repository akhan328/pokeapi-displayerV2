import { ALL_STATS, SPRITE_URL } from './constants.js'
import Picker from './Picker.jsx'

function Compare({ everyone, picked, onPick }) {
  return (
    <div className="panel page">
      <h1 className="section-title">Compare Two Pokemon</h1>
      <Picker everyone={everyone} picked={picked} max={2} onPick={onPick} />
      {picked.length === 2 && (
        <table className="compare">
          <thead>
            <tr>
              <th scope="col">Stat</th>
              {picked.map((p, i) => (
                <th key={i} scope="col">
                  <img src={`${SPRITE_URL}${p.id}.png`} alt={p.label} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(ALL_STATS).map(([stat, label]) => (
              <tr key={stat}>
                <th scope="row">{label}</th>
                {picked.map((p, i) => (
                  <td key={i} className={p.stats[stat] > picked[1 - i].stats[stat] ? 'better' : ''}>
                    {p.stats[stat]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default Compare
