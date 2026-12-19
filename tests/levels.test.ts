import { afterEach, expect, it, vi } from 'vitest'
import { bunnyX, levels } from '../src/game/levels/levels'
import { ChallengeSystem } from '../src/game/systems/ChallengeSystem'
import { ProgressStorage } from '../src/game/systems/ProgressStorage'

afterEach(() => vi.unstubAllGlobals())

it('covers A–M in the forest and spells five words in the garden', () => {
  const forest = new ChallengeSystem(levels[1])
  expect([...new Set(forest.challenges.map(item => item.letter))].sort().join('')).toBe('ABCDEFGHIJKLM')
  const garden = new ChallengeSystem(levels[2])
  expect(garden.challenges.filter(item => !item.position)).toHaveLength(5)
  for (const item of garden.challenges) expect(item.word[item.position]).toBe(item.letter)
})

for (const level of levels.filter(level => !level.sprint)) {
  it.each([0, level.windowMs / 2, level.windowMs - 1])(
    `level ${level.id} supports a %i ms reaction time for every jump`, delay => {
      const run = new ChallengeSystem(level)
      for (const item of run.challenges) {
        run.tick(item.deadline - level.windowMs - run.elapsed)
        expect(run.bunny.x).toBe(bunnyX)
        expect(run.state).toBe('active')
        run.tick(delay)
        expect(run.press(item.letter)).toBe(true)
        for (let age = 0; age < level.flightMs; age += 10) {
          run.tick(10)
          const gap = item.x - run.scroll - run.bunny.x
          if (item.type === 'obstacle' && Math.abs(gap) < 70) {
            expect(run.bunny.height).toBeGreaterThan(43)
          }
          if (item.type === 'carrot' && Math.abs(gap) < 5) {
            expect(item.collected).toBe(true)
            expect(run.bunny.height).toBeGreaterThan(90)
          }
        }
      }
      run.tick(4000)
      expect(run.won).toBe(true)
      expect(run.stars).toBe(3)
      expect(run.stats.score).toBe(level.count * 15)
    })
}

for (const level of levels.filter(level => level.sprint)) {
  it.each([0, 1, 2])(`level ${level.id} accepts a continuous three-key rhythm (phase %i)`, phase => {
    const run = new ChallengeSystem(level)
    const beat = level.windowMs / 3
    run.tick(500)
    for (const item of run.challenges) {
      expect(run.current).toBe(item)
      expect(run.state).toBe('active')
      expect(item.word.length).toBe(3)
      const offset = [0, beat / 2, beat - 1][phase]
      run.tick(offset)
      const score = run.stats.score
      for (const [i, letter] of Array.from(item.word).entries()) {
        if (i > 0) run.tick(beat)
        expect(run.stats.score).toBe(score)
        expect(run.press(letter)).toBe(true)
      }
      expect(run.press(item.word[0])).toBeUndefined()
      run.tick(beat - offset)
    }
    run.tick(1500)
    expect(run.won).toBe(true)
    expect(run.stats.score).toBe(level.count * 15)
    expect(run.stats.attempts).toBe(level.count * 3)
    expect(run.stats.accuracy).toBe(100)
  })
}

it('keeps the next word playable in flight and only charges for incomplete rocks', () => {
  const run = new ChallengeSystem(levels[5])
  run.tick(500)
  expect(run.press('!')).toBe(false)
  run.press(run.current.word[0])
  run.tick(900)
  expect(run.stats.hearts).toBe(2)
  expect(run.stats.score).toBe(0)
  expect(run.current.typed).toBe(0)
  run.tick(900)
  expect(run.stats.hearts).toBe(2)
  for (const key of run.current.word) run.press(key)
  run.tick(1150)
  expect(run.bunny.height).toBe(146)
  expect(run.press(run.current.word[0])).toBe(true)
  expect(run.stats.accuracy).toBe(83)
})

it('preserves three-level saves and unlocks the first sprint', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => JSON.stringify({ best: [180, 240, 300], stars: [3, 3, 3] }),
  })
  const progress = new ProgressStorage()
  expect(progress.unlocked(3)).toBe(true)
  expect(progress.unlocked(4)).toBe(false)
  expect(progress.best).toEqual([180, 240, 300, 0, 0, 0])
})

function complete(index: number, carrots: number) {
  const run = new ChallengeSystem(levels[index])
  for (const item of run.challenges) {
    run.tick(item.deadline - 1 - run.elapsed)
    if (item.type === 'obstacle' || carrots-- > 0) run.press(item.letter)
  }
  run.tick(4000)
  return run
}

it('awards one, two or three stars for passing at the score thresholds', () => {
  expect(complete(2, 0).stars).toBe(1)
  expect(complete(2, 3).stars).toBe(2)
  expect(complete(2, 7).stars).toBe(3)
})

it('only unlocks on success and restores the highest results and sound setting', () => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key),
    setItem: (key: string, value: string) => store.set(key, value),
  })
  const progress = new ProgressStorage()
  const failed = new ChallengeSystem()
  failed.tick(50000)
  progress.record(failed)
  expect(failed.stars).toBe(0)
  expect(progress.unlocked(1)).toBe(false)
  progress.muted = true
  progress.record(complete(0, 6))
  progress.record(complete(0, 0))
  expect(progress.unlocked(1)).toBe(true)
  expect(progress.unlocked(2)).toBe(false)
  progress.record(complete(1, 8))
  const restored = new ProgressStorage()
  expect(restored.unlocked(2)).toBe(true)
  expect(restored.best).toEqual([180, 240, 0, 0, 0, 0])
  expect(restored.stars).toEqual([3, 3, 0, 0, 0, 0])
  expect(restored.muted).toBe(true)
})

it.each(['{', '{"best":[999],"stars":[7]}'])('recovers from invalid progress %s and blocked writes', data => {
  vi.stubGlobal('localStorage', {
    getItem: () => data,
    setItem: () => { throw new Error('blocked') },
  })
  const progress = new ProgressStorage()
  expect(progress.unlocked(1)).toBe(false)
  progress.record(complete(0, 6))
  expect(progress.unlocked(1)).toBe(true)
})
