import type { ChallengeType } from '../levels/levels'

export class ScoringSystem {
  hearts = 3
  carrots = 0
  score = 0
  attempts = 0
  correct = 0

  get accuracy() {
    return this.attempts ? Math.round(100 * this.correct / this.attempts) : undefined
  }

  record(correct: boolean) {
    this.attempts++
    if (correct) this.correct++
  }

  award(type: ChallengeType) {
    if (type === 'carrot') this.carrots++
    this.score += type === 'carrot' ? 20 : 10
  }

  miss(type: ChallengeType) {
    if (type === 'obstacle') this.hearts--
  }
}
