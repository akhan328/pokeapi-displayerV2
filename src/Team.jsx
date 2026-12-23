import { sharedWeaknesses } from './everyone.js'
import Picker from './Picker.jsx'
import TypeBadge from './TypeBadge.jsx'

const labels = (team) => team.map((p) => p.label).join(', ')

function Team({ everyone, picked, onPick }) {
  const shared = sharedWeaknesses(picked)
  return (
    <div className="panel page">
      <h1 className="section-title">Team Builder</h1>
      <Picker everyone={everyone} picked={picked} max={6} onPick={onPick} />
      <h2 className="section-title">Shared Weaknesses</h2>
      {picked.length < 2 && <p>Add two or more Pokemon to see what their team is weak to.</p>}
      {picked.length > 1 && shared.length === 0 && (
        <p>No type is strong against more than one of these.</p>
      )}
      <ul className="team-weaknesses">
        {shared.map(({ type, weak, resists }) => (
          <li key={type}>
            <TypeBadge type={type} />
            <p>
              <strong>Weak ({weak.length}):</strong> {labels(weak)}
              <br />
              <strong>Resist ({resists.length}):</strong> {labels(resists) || 'none'}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default Team
