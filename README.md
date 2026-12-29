<p align="center">
  <a href="https://waniza01.github.io/loop-the-wolf/"><img src="docs/banner.webp" alt="Loop the Wolf: the wolf runs after a lamb and a shepherd through the snow" width="900"></a>
</p>

<p align="center">
  <a href="https://waniza01.github.io/loop-the-wolf/"><img src="docs/play-button.png" alt="Play now" width="220"></a>
</p>

<p align="center">
  Free, 30 levels, nothing to install. Works on computers and phones.
</p>

The snow is too deep for anyone but you, so your footprints become the only road. Lead the lost lambs to the barn, but be careful: the wolf uses the same road.

![A level being played: the wolf is trapped in a ring and the lamb is led home](docs/play.webp)

## How to play

- **Walk through a lamb** and it follows your footprints, in the direction they point.
- **Keep away from the wolf.** It follows your footprints too.
- **Trap the wolf** by walking a small ring and hopping out. A hop leaves no footprint, so the wolf keeps running in circles.
- **Cross a trail to change it.** The newest footprints win.

| Key | Action |
|---|---|
| Arrow keys or WASD | Walk |
| Space | Hop two squares |
| R | Restart the level |
| Enter | Next level |
| Esc | Level list |

On a phone, use the buttons under the board. Every level also has a **Watch** button that shows one way to win.

## The four worlds

| Snowy Meadow | Wolf Woods |
|---|---|
| ![Snowy Meadow](docs/meadow.webp) | ![Wolf Woods](docs/woods.webp) |
| Learn to lead lambs and trap a wolf | Old trails, rings and wolves on the hunt |

| Frozen Lake | Night Pack |
|---|---|
| ![Frozen Lake](docs/lake.webp) | ![Night Pack](docs/night.webp) |
| Ice holds no footprints, and animals slide | Falling snow slowly hides your trail |

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer.

```
npm install
npm run dev
```

Then open the address shown in the terminal.

| Command | What it does |
|---|---|
| `npm test` | Checks the rules and plays every level to the end |
| `npm run build` | Makes the finished game in `dist` |
| `npm run levels` | Finds missing solutions and makes missing levels |
| `npm run difficulty -- night` | Shows which levels of a world a slow player can win |
| `npm run pictures` | Draws the animations on this page again |

## How the code is organised

```
src/
  config/     speeds, colours, fonts and motion
  core/       the game rules, with no drawing or sound
  levels/     one JSON file per level, one folder per world
  view/       draws the board and the characters
  input/      keyboard and touch
  services/   saved stars and sound
  scenes/     menu, level list and play screen
tools/        level solver, level maker and picture maker
tests/        rules and levels
public/       icon and the picture for shared links
docs/         pictures on this page
```

Every push to `main` runs the tests. If all levels still work, the new version of the game goes online by itself.

The rules never touch the screen. That is why the tests can play all 30 levels in under a second, and why the solver can check that a level is possible before it is added.

All the art is drawn in code, and the sounds are made by the browser, so the game has no image or audio files to load. The characters move on small springs (`src/view/puppet.ts`), which is why scarves, ears and tails swing when someone stops or turns.

## Add your own level

1. Create a file such as `src/levels/night/09-my-level.json`.
2. Draw the map with these symbols:

   | Symbol | Meaning |
   |---|---|
   | `.` | Snow |
   | `T` | Tree |
   | `~` | Ice |
   | `B` | Barn |
   | `H` | Shepherd, where you start |
   | `l` | Lamb |
   | `w` | Wolf |

3. Leave the solution empty and run `npm run levels`. It finds a way to win, or tells you there is none.

```json
{
  "name": "My level",
  "hint": "Watch out for the wolf.",
  "map": [
    "T....T...",
    ".B..w....",
    ".........",
    "....l..H."
  ],
  "solution": ""
}
```

The level appears in the game by itself, with no code to change.

## Built with

[TypeScript](https://www.typescriptlang.org), [Phaser](https://phaser.io), [Vite](https://vite.dev) and [Vitest](https://vitest.dev). The fonts are Grandstander and Nunito.
