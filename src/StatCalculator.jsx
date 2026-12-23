import { STAT_LABELS } from './constants.js'
import { NATURES, statRange } from './stats.js'

function StatCalculator({ stats, build, onBuild }) {
  const level = Math.min(100, Math.max(1, Math.floor(build.level)))
  const nature = NATURES.find((n) => n.name === build.nature)
  const change = (e) => onBuild({ ...build, [e.target.name]: e.target.value })

  return (
    <>
      <h2 className="section-title">Stat Calculator</h2>
      <div className="filters">
        <label>
          Level
          <input
            name="level"
            type="number"
            min="1"
            max="100"
            className="browse-button"
            value={build.level}
            onChange={change}
          />
        </label>
        <label>
          Nature
          <select name="nature" className="browse-button" value={build.nature} onChange={change}>
            {NATURES.map(({ name, up, down }) => (
              <option key={name} value={name}>
                {name} {up !== down && `(+${STAT_LABELS[up]}, -${STAT_LABELS[down]})`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <table className="compare">
        <thead>
          <tr>
            <th scope="col">Lv {level}</th>
            <th scope="col">Low</th>
            <th scope="col">High</th>
          </tr>
        </thead>
        <tbody>
          {stats.map(({ name, value }) => (
            <tr key={name}>
              <th scope="row">{STAT_LABELS[name]}</th>
              {statRange(name, value, level, nature).map((result, i) => (
                <td key={i}>{result}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">
        Low is with no IVs or EVs, high is with the most possible. For games since Ruby and
        Sapphire.
      </p>
    </>
  )
}

export default StatCalculator
