import { expect, it, vi } from 'vitest'
import { ChallengeSystem } from '../src/game/systems/ChallengeSystem'
import { meadow, bunnyX } from '../src/game/levels/levels'

it('reshuffles each run without adjacent repeats or skipping any letter', () => {
  const random = vi.spyOn(Math, 'random')
  try {
    random.mockReturnValue(0)
    const first = new ChallengeSystem().challenges
    random.mockReturnValue(.99)
    const second = new ChallengeSystem().challenges
    expect(first).not.toEqual(second)
    for (const items of [first, second]) {
      for (const type of ['obstacle', 'carrot']) {
        const letters = items.filter(item => item.type === type).map(item => item.letter)
        expect(letters.sort().join('')).toBe('ABCDEF')
      }
      items.forEach((item, i) => expect(item.letter).not.toBe(items[i - 1]?.letter))
    }
  } finally {
    random.mockRestore()
  }
})

it('keeps the next carrot locked during a hop and awards it only once', () => {
  const run = new ChallengeSystem()
  const [rock, carrot] = run.challenges
  run.tick(500)
  expect(run.press(rock.letter)).toBe(true)
  expect(run.press(carrot.letter)).toBeUndefined()
  run.tick(meadow.intervalMs)
  expect(run.stats.carrots).toBe(0)
  expect(run.press(carrot.letter)).toBe(true)
  expect(run.press(carrot.letter)).toBeUndefined()
  run.tick(1500)
  expect(run.stats).toMatchObject({ score: 30, carrots: 1, attempts: 2, hearts: 3 })
})

it.each([0, meadow.windowMs / 2, meadow.windowMs - 1])('gives all twelve challenges a full window with %i ms reaction time', delay => {
  const run = new ChallengeSystem()
  for (const item of run.challenges) {
    run.tick(item.deadline - meadow.windowMs - run.elapsed - 1)
    expect(run.state).toBe('upcoming')
    expect(run.bunny.x).toBe(bunnyX)
    expect(run.press(item.letter)).toBeUndefined()
    run.tick(1)
    expect(run.state).toBe('active')
    expect(run.current).toBe(item)
    run.tick(delay)
    expect(run.press(item.letter)).toBe(true)
    expect(run.press(item.letter)).toBeUndefined()
    if (item.type === 'carrot') {
      while (!item.collected && run.state === 'success') run.tick(10)
      expect(item.collected).toBe(true)
      expect(run.bunny.height).toBeGreaterThan(95)
    }
  }
  run.tick(6000)
  expect(run.won).toBe(true)
  expect(run.stats).toMatchObject({ hearts: 3, carrots: 6, score: 180, attempts: 12 })
  expect(run.stats.accuracy).toBe(100)
})

it('lets the bunny finish without any carrots', () => {
  const run = new ChallengeSystem()
  for (const item of run.challenges) {
    run.tick(item.deadline - run.elapsed - 1)
    if (item.type === 'obstacle') run.press(item.letter)
  }
  run.tick(4000)
  expect(run.won).toBe(true)
  expect(run.stats).toMatchObject({ hearts: 3, carrots: 0, score: 60 })
})

it('stops once at the third missed rock even across a long frame', () => {
  const run = new ChallengeSystem()
  run.tick(60000)
  expect(run.done).toBe(true)
  expect(run.won).toBe(false)
  expect(run.index).toBe(4)
  run.tick(60000)
  expect(run.stats.hearts).toBe(0)
  expect(run.stats.accuracy).toBeUndefined()
  expect(run.elapsed).toBe(60000)
})
