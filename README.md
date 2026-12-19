# bunny-key-hop
A cute 2D typing adventure game where a little bunny jumps over obstacles and collects carrots by typing the correct letters.

**[Play Bunny Key Hop in your browser](https://neozhu.github.io/bunny-key-hop/)** · Desktop keyboard recommended

[![Bunny Key Hop start screen with the bunny jumping through Sunny Meadow](docs/start-screen.png)](https://neozhu.github.io/bunny-key-hop/)

## How to play

Select **Start Game** for Sunny Meadow or **Levels** to revisit an unlocked stage. Press the matching key when a letter lights up. You can correct a mistake while the letter is still lit.

| Stage | Practice | Challenges | Time between prompts | Input window | Max score |
| --- | --- | ---: | ---: | ---: | ---: |
| Sunny Meadow | Shuffled A–F | 12 | 2.4 s | 1.25 s | 180 |
| Whispering Forest | Shuffled A–M | 16 | 2 s | 1 s | 240 |
| Carrot Garden | Five random words | 20 | 1.7 s | 0.8 s | 300 |
| Meadow Sprint | Three-letter words | 14 | 1.8 s | 0.6 s/key on average | 210 |
| Forest Dash | Three-letter words | 16 | 1.35 s | 0.45 s/key on average | 240 |
| Garden Rush | Three-letter words | 20 | 0.9 s | 0.3 s/key on average | 300 |

In Carrot Garden, follow the word at the top of the screen. Type one letter per glowing prompt. Each correct letter triggers one hop, even when the same letter appears twice in a row.

In levels 4–6, type the whole highlighted word before the object reaches the bunny. The underline moves to the next required letter. A mistake leaves the underline in place so you can retry. Completing the word earns one hop. Start typing the next highlighted word while the bunny is still in the air. The WPM display gives the target pace using five keystrokes per standard word. Spaces and Enter are unnecessary.

- Jump over each rock for 10 points. Missing one costs one of your three hearts.
- Catch each carrot for 20 points. Missing a carrot costs nothing.
- Reach the garden gate with at least one heart to win. A perfect run earns 180 points. Accuracy counts only letters typed while a challenge is active.

Press Esc to pause or resume. Leaving the window pauses the game. Complete a stage to unlock the next one and earn a star. Reach 50% of the maximum score for two stars or 80% for three. **Play Again** resets the run and reshuffles the prompts.

The game saves best scores, stars and the sound setting in this browser under `bunny-key-hop:progress:v1`. If storage is unavailable, progress lasts until the page is closed or refreshed.

## Run locally

Use Node.js 24 and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite in a desktop browser. Run `npm test` for the input and jump tests. Run `npm run build` to type-check and build the static site in `dist/`, then `npm run preview` to try that build locally.

## Assets

The SVG artwork in `public/assets/` and synthesized Web Audio tones are original to this project. [Lilita One](https://fontsource.org/fonts/lilita-one) and [Nunito](https://fontsource.org/fonts/nunito) are bundled locally via Fontsource under the SIL Open Font License 1.1. Their licenses are included in [public/assets](public/assets/).
