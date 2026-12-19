import { expect, it } from 'vitest'
import { ChallengeSystem } from '../src/game/systems/ChallengeSystem'
import { readKey } from '../src/game/systems/InputSystem'
import { meadow } from '../src/game/levels/levels'

const deadlineMs = new ChallengeSystem().current.deadline
const start = deadlineMs - meadow.windowMs
const key = { key: 'a', repeat: false, altKey: false, metaKey: false, ctrlKey: false, isComposing: false }

it('only accepts single letters or Escape on fresh key presses', () => {
  expect(readKey(key)).toBe('A')
  expect(readKey({ ...key, key: 'A' })).toBe('A')
  expect(readKey({ ...key, key: 'Escape' })).toBe('Escape')
  for (const flag of ['repeat', 'ctrlKey', 'altKey', 'metaKey', 'isComposing']) {
    expect(readKey({ ...key, [flag]: true })).toBeUndefined()
  }
  for (const value of [' ', 'ArrowUp', '1', 'Enter', 'ß']) {
    expect(readKey({ ...key, key: value })).toBeUndefined()
  }
})

it('ignores early input and allows correction without restarting the jump', () => {
  const hop = new ChallengeSystem()
  hop.tick(start - 1)
  const letter = hop.current.letter
  expect(hop.press(letter)).toBeUndefined()
  hop.tick(1)
  expect(hop.press('Z')).toBe(false)
  expect(hop.wrong).toBe(true)
  expect(hop.bunny.height).toBe(0)
  expect(hop.press(letter)).toBe(true)
  hop.tick(250)
  expect(hop.press(letter)).toBeUndefined()
  hop.tick(1000)
  expect(hop.index).toBe(1)
  expect(hop.stats.score).toBe(10)
  expect(hop.stats.accuracy).toBe(50)
})

it.each([start, start + meadow.windowMs / 2, deadlineMs - 1])('clears the rock when triggered at %i ms', time => {
  const hop = new ChallengeSystem()
  hop.tick(time)
  expect(hop.press(hop.current.letter)).toBe(true)
  for (let i = 0; i < 130; i++) {
    hop.tick(10)
    if (Math.abs(hop.bunny.x - (hop.challenges[0].x - hop.scroll)) < 70) {
      expect(hop.bunny.height).toBeGreaterThan(43)
    }
  }
  expect(hop.index).toBe(1)
  expect(hop.bunny.height).toBe(0)
  expect(hop.bunny.x).toBeGreaterThan(hop.challenges[0].x - hop.scroll)
})

it('locks missed attempts at the deadline', () => {
  const hop = new ChallengeSystem()
  hop.tick(deadlineMs)
  expect(hop.state).toBe('missed')
  expect(hop.press(hop.current.letter)).toBeUndefined()
  hop.tick(500)
  expect(hop.stats.hearts).toBe(2)
  hop.tick(400)
  expect(hop.index).toBe(1)
  expect(hop.stats.hearts).toBe(2)
})
