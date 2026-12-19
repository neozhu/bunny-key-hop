export type ChallengeType = 'obstacle' | 'carrot'

const alphabet = 'ABCDEF'

function shuffle(letters: string[]) {
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = letters[i]
    letters[i] = letters[j]
    letters[j] = temp
  }
  return letters
}

function meadowLetters() {
  const first = shuffle([...alphabet])
  // Switch roles for the second half so every letter gets a rock and a carrot.
  const rocks = shuffle(first.filter((_, index) => index % 2 === 1))
  const carrots = shuffle(first.filter((_, index) => index % 2 === 0))
  if (rocks[0] === first.at(-1)) rocks.push(rocks.shift()!)
  return first.concat(rocks.flatMap((letter, i) => [letter, carrots[i]]))
}

function forestLetters() {
  const first = shuffle([...'ABCDEFGHIJKLM'])
  const extra = shuffle(first.slice(0, -1)).slice(0, 3)
  return first.concat(extra)
}

function gardenWords() {
  const short = shuffle(['CAT', 'DOG', 'FOX', 'SUN', 'BEE', 'OWL', 'HOP', 'SKY', 'JAM'])
  const long = shuffle(['BUNNY', 'APPLE', 'QUACK', 'GRAPE', 'TULIP', 'ZEBRA', 'CLOUD', 'VINES'])
  const [middle] = shuffle(['LEAF', 'BIRD', 'JUMP', 'KIWI', 'DUCK', 'PINK', 'RAIN'])
  return [short[0], middle, long[0], short[1], long[1]]
}

export type Level = {
  id: number
  theme: string
  count: number
  speed: number
  intervalMs: number
  windowMs: number
  flightMs: number
  sprint?: boolean
  draw: () => string[]
}

export const meadow: Level = {
  id: 1, theme: 'grove', count: 12, speed: 230,
  intervalMs: 2400, windowMs: 1250, flightMs: 900, draw: meadowLetters,
}

const shortWords = 'CAT DOG FOX SUN HOP SKY JAM RED FUN PIG BAT LOG SEA HAT WEB ICE JET BUS MAP RUN ZIP CUP BOX TOY VAN KEY NUT GEM ANT EGG'.split(' ')

function sprint(id: number, theme: string, speed: number, msPerKey: number, count: number): Level {
  const windowMs = msPerKey * 3
  return {
    id, theme, speed, count, windowMs, intervalMs: windowMs, sprint: true,
    flightMs: 200 * 1000 / speed,
    draw: () => shuffle([...shortWords]).slice(0, count),
  }
}

export const levels: Level[] = [
  meadow,
  {
    id: 2, theme: 'forest', count: 16, speed: 280,
    intervalMs: 2000, windowMs: 1000, flightMs: 720, draw: forestLetters,
  },
  {
    id: 3, theme: 'garden', count: 20, speed: 330,
    intervalMs: 1700, windowMs: 800, flightMs: 610, draw: gardenWords,
  },
  sprint(4, 'grove', 334, 600, 14),
  sprint(5, 'forest', 360, 450, 16),
  sprint(6, 'garden', 400, 300, 20),
]

export const bunnyX = 180
const takeoffGap = 100

export function makeChallenges(level: Level) {
  const prompts = level.draw().flatMap(word => level.sprint
    ? [{ word, position: 0, letter: word }]
    : Array.from(word, (letter, position) => ({ word, position, letter })))
  const pattern = level.sprint ? /^[A-Z]{3}$/ : /^[A-Z]$/
  const actionTime = level.sprint ? level.flightMs : level.windowMs + Math.max(900, level.flightMs)
  if (prompts.length !== level.count || prompts.some(p => !pattern.test(p.letter))
    || level.intervalMs < actionTime) {
    throw new Error(`Invalid challenges for level ${level.id}`)
  }
  return prompts.map((prompt, index) => {
    const deadline = 500 + level.windowMs + index * level.intervalMs
    return {
      ...prompt,
      type: index % 2 === 0 ? 'obstacle' as const : 'carrot' as const,
      deadline,
      x: bunnyX + takeoffGap + level.speed * deadline / 1000,
      collected: false,
      correct: false,
      typed: 0,
    }
  })
}
