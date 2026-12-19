import { levels } from '../levels/levels'
import type { ChallengeSystem } from './ChallengeSystem'

const key = 'bunny-key-hop:progress:v1'

export class ProgressStorage {
  muted = false
  best = levels.map(() => 0)
  stars = levels.map(() => 0)

  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (!Array.isArray(data?.best) || !Array.isArray(data?.stars)) return
      this.muted = data.muted === true
      for (const [i, level] of levels.entries()) {
        const score = data.best[i]
        const stars = data.stars[i]
        if (!Number.isInteger(score) || score < 0 || score > level.count * 15 || score % 10
          || !Number.isInteger(stars) || stars < 0 || stars > 3) break
        this.best[i] = score
        this.stars[i] = stars
        if (!stars) break
      }
    } catch {
      // Storage can be blocked or contain invalid JSON.
    }
  }

  unlocked(index: number) {
    return index === 0 || this.stars[index - 1] > 0
  }

  record(run: ChallengeSystem) {
    const index = run.level.id - 1
    if (!run.done || !this.unlocked(index)) return
    this.best[index] = Math.max(this.best[index], run.stats.score)
    this.stars[index] = Math.max(this.stars[index], run.stars)
    this.save()
  }

  save() {
    try {
      localStorage.setItem(key, JSON.stringify(this))
    } catch {
      // Keep playing with session-only progress.
    }
  }
}
