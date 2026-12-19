import { bunnyX, makeChallenges, meadow, type Level } from '../levels/levels'
import { ScoringSystem } from './ScoringSystem'

const landingGap = 125

export class ChallengeSystem {
  readonly stats = new ScoringSystem()
  readonly challenges
  readonly finishX: number
  readonly level: Level

  constructor(level = meadow) {
    this.level = level
    this.challenges = makeChallenges(level)
    this.finishX = this.challenges.at(-1)!.x + 220
  }
  elapsed = 0
  index = 0
  state: 'upcoming' | 'active' | 'success' | 'missed' | 'resolved' = 'upcoming'
  private jump?: { start: number, distance: number }
  private wrongUntil = 0
  private hitUntil = 0

  get current() { return this.challenges[this.index] }
  get done() { return this.state === 'resolved' }
  get won() { return this.done && this.stats.hearts > 0 }
  get wrong() { return this.state === 'active' && this.elapsed < this.wrongUntil }
  get hit() { return this.elapsed < this.hitUntil }
  get scroll() { return this.level.speed * this.elapsed / 1000 }
  get stars() {
    if (!this.won) return 0
    const fraction = this.stats.score / (this.level.count * 15)
    return fraction >= .8 ? 3 : fraction >= .5 ? 2 : 1
  }

  get bunny() {
    if (!this.jump) return { x: bunnyX, height: 0 }
    const { flightMs, speed } = this.level
    const age = this.elapsed - this.jump.start
    const t = Math.min(1, age / flightMs)
    // Let the camera catch up after landing, before the next input window.
    const recovery = Math.max(0, age - flightMs) * speed * .925 / 1000
    const lead = this.jump.distance * (1 - (1 - t) ** 2)
    return {
      x: bunnyX + Math.max(0, lead - recovery),
      height: 4 * 146 * t * (1 - t),
    }
  }

  tick(delta: number) {
    if (this.done) return
    this.elapsed += delta
    if (this.level.sprint) {
      this.tickSprint()
      return
    }
    // Handle crossed deadlines in order even if a frame spans multiple objects.
    while (this.current) {
      const item = this.current
      if (this.state === 'success' && this.jump) {
        if (item.type === 'carrot' && this.bunny.x + this.scroll >= item.x - 18) {
          item.collected = true
        }
        if (this.elapsed < this.jump.start + this.level.flightMs) return
      } else if (this.elapsed >= item.deadline) {
        if (this.state !== 'missed') {
          this.stats.miss(item.type)
          if (item.type === 'obstacle') this.hitUntil = item.deadline + 900
          this.state = 'missed'
        }
        if (this.elapsed < item.deadline + 900) return
        if (!this.stats.hearts) {
          this.state = 'resolved'
          return
        }
      } else {
        this.state = this.elapsed >= item.deadline - this.level.windowMs ? 'active' : 'upcoming'
        return
      }
      this.index++
      this.state = 'upcoming'
    }
    if (this.scroll + this.bunny.x >= this.finishX) this.state = 'resolved'
  }

  private tickSprint() {
    // Keep a steady typing beat. The last word's jump runs during the next word.
    while (this.current && this.elapsed >= this.current.deadline) {
      const item = this.current
      if (item.correct) {
        this.jump = { start: item.deadline, distance: 0 }
      } else {
        this.stats.miss(item.type)
        if (item.type === 'obstacle') this.hitUntil = item.deadline + 500
        if (!this.stats.hearts) {
          this.state = 'resolved'
          return
        }
      }
      this.index++
      this.state = 'upcoming'
      this.wrongUntil = 0
    }
    const last = this.challenges[this.index - 1]
    if (last?.correct && last.type === 'carrot' && this.scroll + bunnyX >= last.x - 18) {
      last.collected = true
    }
    if (!this.current) {
      if (this.scroll + bunnyX >= this.finishX) this.state = 'resolved'
    } else if (!this.current.correct && this.elapsed >= this.current.deadline - this.level.windowMs) {
      this.state = 'active'
    }
  }

  press(letter: string) {
    if (this.state !== 'active') return
    const correct = letter === this.current.letter[this.current.typed]
    this.stats.record(correct)
    if (!correct) {
      this.wrongUntil = this.elapsed + 300
      return false
    }
    this.wrongUntil = 0
    this.current.typed++
    if (this.current.typed < this.current.letter.length) return true
    this.stats.award(this.current.type)
    this.current.correct = true
    this.state = 'success'
    if (this.level.sprint) return true
    this.jump = {
      start: this.elapsed,
      distance: this.current.x + landingGap - bunnyX
        - this.level.speed * (this.elapsed + this.level.flightMs) / 1000,
    }
    return true
  }
}
