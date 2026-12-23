# PokeApi Displayer V2

**[Live demo](https://akhan328.github.io/pokeapi-displayerV2/)**, or go straight to a Pokemon: [Charizard](https://akhan328.github.io/pokeapi-displayerV2/?pokemon=charizard)

A second pass at my original `pokeapi-displayer` project, this time rebuilt with Vite + React. It fetches data from [PokeAPI](https://pokeapi.co/) and presents it in a cleaner, more informative layout.

## What's new in V2

- Rebuilt from vanilla HTML/CSS/JS stack into a React (Vite) app
- A much more presentable, card-based UI instead of the original's simple layout allowing more information to be displayed in a more visually appealing way
- Way more Pokemon info on display with stat bars, abilities, held items, alternate forms, evolution chain, sprite gallery, cries, and species details (habitat, color, growth rate, gender ratio, capture rate, EV yield, and more)
- Type weaknesses, resistances, and immunities for every Pokemon
- What each ability does
- A stat calculator by level and nature
- Moves for every game a Pokemon is in, grouped by how they're learned, with levels
- Click a move to see its type, power, accuracy, PP, effect, and TM number in that game
- Pokedex entries from every game, and names in other languages
- Where to catch each Pokemon in every game up to Sword and Shield
- Browse every Pokemon and filter by type, generation, or stats
- Compare two Pokemon side by side
- A team builder that shows which weaknesses your team shares
- A "Who's that Pokemon?" guessing game
- Name suggestions while typing, plus Previous, Next, and Random buttons
- A link for every Pokemon and form that works with refresh, Back, and Forward
- A shiny toggle for the main artwork, and a male/female one for Pokemon that differ
- Animated sprites
- Every look of Pokemon like Unown, Vivillon, and Alcremie
- A Mega Evolution panel with the stone needed and how the stats change

## Running locally

```bash
npm install
npm run dev
```

Then open the printed local URL and search for a Pokemon by name or number.

To run the tests:

```bash
npm test
```

## Deployment

Every push to `main` runs the tests and publishes the site to GitHub Pages.

Claude's involvement was limited to helping set up GitHub Pages deployment.

## Skills Learned

- Translating a vanilla JS project into a component-based React app
- Working with multiple related PokeAPI endpoints (Pokemon, species, evolution chain) and combining their data
- Building a clean, responsive UI from scratch

## Reflection

Revisiting an old project with new tools was a good way to see how much my approach has changed. It pushed me to dig deeper into what PokeAPI actually offers and to think more about presentation, not just getting the data on screen.
