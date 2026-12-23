const NATURE_STATS = ['attack', 'defense', 'speed', 'special-attack', 'special-defense']

// Five natures raise each stat above, and each of the five lowers a different one, both in
// that order. Those that raise and lower the same stat, such as Hardy, change nothing.
export const NATURES = [
  ...['Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty'],
  ...['Bold', 'Docile', 'Relaxed', 'Impish', 'Lax'],
  ...['Timid', 'Hasty', 'Serious', 'Jolly', 'Naive'],
  ...['Modest', 'Mild', 'Quiet', 'Bashful', 'Rash'],
  ...['Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky'],
].map((name, i) => ({ name, up: NATURE_STATS[Math.floor(i / 5)], down: NATURE_STATS[i % 5] }))

// The formula used since Ruby and Sapphire.
export function statAt(stat, base, level, nature, iv, ev) {
  const grown = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100)
  if (stat === 'hp') return base === 1 ? 1 : grown + level + 10 // Shedinja always has 1 HP
  const percent = 100 + (nature.up === stat ? 10 : 0) - (nature.down === stat ? 10 : 0)
  return Math.floor(((grown + 5) * percent) / 100)
}

export function statRange(stat, base, level, nature) {
  return [statAt(stat, base, level, nature, 0, 0), statAt(stat, base, level, nature, 31, 252)]
}
