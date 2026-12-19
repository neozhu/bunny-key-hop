import Phaser from 'phaser'
import { ChallengeSystem } from '../systems/ChallengeSystem'
import { bunnyX, levels, meadow, type Level } from '../levels/levels'
import { ProgressStorage } from '../systems/ProgressStorage'
import { readKey } from '../systems/InputSystem'
import { en } from '../../i18n/en'

const ui = document.querySelector<HTMLElement>('#ui')!
const floor = 438
const assets = ['sky', ...new Set(levels.map(level => level.theme)), 'trail', 'bunny', 'rock', 'carrot', 'gate']
const icons = {
  play: 'M6 3Q6 1 8 2L22 11Q23 12 22 13L8 22Q6 23 6 21Z',
  pause: 'M5 3H10V21H5ZM14 3H19V21H14Z',
  sound: 'M2 9H6L12 4V20L6 15H2Z',
  heart: 'M12 22C-13 6 8 -4 12 6C16 -4 37 6 12 22Z',
}

function icon(path: string) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>`
}

export class GameScene extends Phaser.Scene {
  private layers: Phaser.GameObjects.Image[][] = []
  private bunny!: Phaser.GameObjects.Image
  private shadow!: Phaser.GameObjects.Ellipse
  private objects: Phaser.GameObjects.Image[] = []
  private gate!: Phaser.GameObjects.Image
  private stars: Phaser.GameObjects.Star[] = []
  private sparkleStart = -1000
  private labels: HTMLElement[] = []
  private run?: ChallengeSystem
  private paused = false
  private progress = new ProgressStorage()
  private audio?: AudioContext
  private idleTime = 0

  preload() {
    for (const name of assets) {
      this.load.svg(name, `./assets/${name}.svg`, { scale: 2 })
    }
  }

  create() {
    if (assets.some(name => !this.textures.exists(name))) {
      ui.innerHTML = `<section><h2>${en.error}</h2><button>${en.retry}</button></section>`
      ui.querySelector('button')!.onclick = () => location.reload()
      return
    }
    this.layers = ['sky', 'grove', 'trail'].map(name => {
      return [0, 1].map(() => this.add.image(0, name === 'trail' ? 350 : 0, name).setOrigin(0).setScale(.5))
    })
    this.shadow = this.add.ellipse(0, floor, 135, 14, 0x466221, .33)
    this.gate = this.add.image(0, floor, 'gate').setOrigin(.5, 1).setScale(.5)
    this.bunny = this.add.image(0, floor, 'bunny').setOrigin(.5, 1)
    this.stars = Array.from({ length: 6 }, () =>
      this.add.star(0, 0, 5, 5, 11, 0xffed45).setStrokeStyle(2, 0xff9128).setVisible(false))
    this.home()

    window.addEventListener('keydown', this.keydown)
    window.addEventListener('blur', this.pause)
    document.addEventListener('visibilitychange', this.visibility)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.keydown)
      window.removeEventListener('blur', this.pause)
      document.removeEventListener('visibilitychange', this.visibility)
      this.audio?.close()
    })
  }

  private tone(frequency: number) {
    if (this.progress.muted || !window.AudioContext) return
    const ctx = this.audio ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const note = ctx.createOscillator()
    const gain = ctx.createGain()
    const t = ctx.currentTime
    note.frequency.setValueAtTime(frequency, t)
    note.frequency.exponentialRampToValueAtTime(frequency * 1.6, t + .14)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(.065, t + .015)
    gain.gain.exponentialRampToValueAtTime(.001, t + .27)
    note.connect(gain).connect(ctx.destination)
    note.start()
    note.stop(t + .28)
  }

  private soundButton() {
    const button = ui.querySelector<HTMLButtonElement>('#sound')!
    button.ariaLabel = this.progress.muted ? en.soundOff : en.soundOn
    button.innerHTML = icon(icons.sound + (this.progress.muted
      ? ' M15 9L17 7L19 10L22 7L24 9L21 12L24 15L22 17L19 14L17 17L15 15L18 12Z'
      : ' M15 8Q20 12 15 16L14 14Q17 12 14 10Z M18 5Q27 12 18 19L17 17Q24 12 17 7Z'))
    button.onclick = () => {
      this.progress.muted = !this.progress.muted
      this.progress.save()
      this.soundButton()
      this.tone(500)
      button.blur()
    }
  }

  private home = () => {
    this.run = undefined
    this.paused = false
    this.layers[1].forEach(tile => tile.setTexture(meadow.theme))
    this.scrollTo(0)
    this.objects.forEach(sprite => sprite.setVisible(false))
    this.gate.setVisible(false)
    this.stars.forEach(star => star.setVisible(false))
    this.bunny.setDisplaySize(246, 265).setAngle(-8).setAlpha(1)
    this.shadow.setPosition(211, floor - 3).setDisplaySize(146, 15)
    ui.innerHTML = `
      <button id="sound" class="round"></button>
      <button id="levels" class="secondary">${en.levels}</button>
      <div class="menu">
        <h1><span>Bunny</span><span>Key Hop</span></h1>
        <button id="start">${icon(icons.play)}${en.start}</button>
        <button id="help" class="secondary"><b>?</b>${en.help}</button>
      </div>
      <i class="spark s1"></i><i class="spark s2"></i><i class="spark s3"></i>
      <i class="spark s4"></i><i class="spark s5"></i>`
    this.soundButton()
    ui.querySelector<HTMLButtonElement>('#levels')!.onclick = () => this.showLevels()
    ui.querySelector<HTMLButtonElement>('#start')!.onclick = this.start
    ui.querySelector<HTMLButtonElement>('#help')!.onclick = () => this.dialog(en.help, en.start, this.start, en.tips)
  }

  private showLevels() {
    ui.innerHTML = `<div class="shade"></div><section class="levels">
      <h2>${en.levels}</h2>
      <div class="choices">
      ${levels.map((level, i) => {
        const unlocked = this.progress.unlocked(i)
        const stars = this.progress.stars[i]
        return `<button class="choice" ${unlocked ? '' : 'disabled'}>
          <span>${level.id}. ${en.names[i]}</span>
          <small>${level.windowMs / (level.sprint ? 3000 : 1000)} ${en.perKey} · ${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : en.locked}</small>
        </button>`
      }).join('')}
      </div>
      <button id="home" class="secondary">${en.home}</button></section>`
    ui.querySelectorAll<HTMLButtonElement>('.choice').forEach((button, i) => {
      button.onclick = () => this.play(levels[i])
    })
    ui.querySelector<HTMLButtonElement>('#home')!.onclick = this.home
  }

  private dialog(title: string, action: string, onClick: () => void, hint = '') {
    ui.innerHTML = `<div class="shade"></div><section>
      <h2>${title}</h2>${hint ? `<p>${hint}</p>` : ''}
      <button id="primary">${icon(icons.play)}${action}</button>
      <button id="home" class="secondary">${en.home}</button></section>`
    ui.querySelector<HTMLButtonElement>('#primary')!.onclick = onClick
    ui.querySelector<HTMLButtonElement>('#home')!.onclick = this.home
  }

  private start = () => this.play(meadow)

  private play(level: Level) {
    if (!this.progress.unlocked(level.id - 1)) return
    this.tone(392)
    this.run = new ChallengeSystem(level)
    this.layers[1].forEach(tile => tile.setTexture(level.theme))
    this.objects.forEach(sprite => sprite.destroy())
    this.objects = this.run.challenges.map(item => item.type === 'obstacle'
      ? this.add.image(0, floor, 'rock').setOrigin(.5, 1).setDisplaySize(72, 43)
      : this.add.image(0, 0, 'carrot').setDisplaySize(62, 69))
    this.bunny.setDepth(1)
    this.stars.forEach(star => star.setDepth(2))
    this.sparkleStart = -1000
    this.bunny.setDisplaySize(86, 93).setAngle(0)
    this.gate.setVisible(true)
    this.resume()
  }

  private resume = () => {
    if (!this.run) return
    this.paused = false
    ui.innerHTML = `<button id="sound" class="round"></button>
      <button id="pause" class="round" aria-label="${en.pause}">${icon(icons.pause)}</button>
      <div id="hud">
        <div id="hearts">${icon(icons.heart).repeat(3)}</div>
        <div id="stage">${en.level} ${this.run.level.id}</div>
        <div><img src="./assets/carrot.svg" alt="${en.carrots}"><span id="carrots"></span></div>
        <div>${en.score} <span id="score"></span></div>
        ${this.run.level.sprint ? `<div>${Math.round(36000 / this.run.level.intervalMs)} ${en.wpm}</div>`
          : this.run.level.theme === 'garden' ? '<div id="word"></div>' : ''}
      </div>
      <div id="hint"></div>
      ${this.run.challenges.map(item => `<div class="letter ${item.type} ${item.letter.length > 1 ? 'sprint' : ''}">${item.letter}</div>`).join('')}`
    this.labels = Array.from(ui.querySelectorAll<HTMLElement>('.letter'))
    ui.querySelector<HTMLButtonElement>('#pause')!.onclick = this.pause
    this.soundButton()
    this.drawRun(this.run)
  }

  private visibility = () => {
    if (document.hidden) this.pause()
  }

  private pause = () => {
    if (!this.run || this.paused || this.run.done) return
    this.paused = true
    this.dialog(en.paused, en.resume, this.resume, en.names[this.run.level.id - 1])
  }

  private keydown = (event: KeyboardEvent) => {
    const key = readKey(event)
    if (!key || !this.run) return
    if (key === 'Escape') {
      if (this.paused) this.resume()
      else this.pause()
    } else if (!this.paused && this.run.press(key)) {
      this.tone(587)
    }
  }

  private scrollTo(distance: number) {
    this.layers.forEach((pair, index) => {
      // Keep the obstacle on a clear stretch between the mushroom clusters.
      const shift = this.run && index === 2 ? 375 : 0
      const width = pair[0].displayWidth
      const offset = (Math.round(distance * [.12, .48, 1][index]) + shift) % width
      pair.forEach((tile, i) => { tile.x = i * width - offset })
    })
  }

  private drawRun(run: ChallengeSystem) {
    const { x, height } = run.bunny
    const pan = (x - bunnyX) * .6
    const camera = run.scroll + pan
    this.scrollTo(camera)
    this.gate.x = run.finishX - camera
    const bounce = height ? 0 : Math.abs(Math.sin(run.elapsed / 112))
    this.bunny.setPosition(x - pan, floor - height - 12 * bounce)
      .setAngle(height ? -height / 15 : 5 * bounce)
      .setAlpha(run.hit && Math.sin(run.elapsed / 44) > 0 ? .45 : 1)
    this.shadow.setPosition(x - pan, floor).setDisplaySize(67 - height / 5, 9)

    run.challenges.forEach((item, i) => {
      const sprite = this.objects[i]
      const label = this.labels[i]
      sprite.x = item.x - camera
      const visible = sprite.x > -60 && sprite.x < 1020 && !item.collected
      if (item.collected && sprite.visible) this.sparkleStart = run.elapsed
      sprite.setVisible(visible)
      if (item.type === 'carrot') sprite.y = floor - 166 + Math.sin(run.elapsed / 205) * 6
      const active = i === run.index && run.state === 'active'
      label.classList.toggle('active', active)
      label.classList.toggle('wrong', active && run.wrong)
      if (active && run.level.sprint && label.dataset.typed !== String(item.typed)) {
        label.dataset.typed = String(item.typed)
        label.innerHTML = `<span>${item.letter.slice(0, item.typed)}</span><u>${item.letter[item.typed]}</u>${item.letter.slice(item.typed + 1)}`
      }
      label.hidden = !visible || i < run.index || (i === run.index && !active && run.state !== 'upcoming')
      if (!label.hidden) label.style.left = `${sprite.x / 9.6}%`
    })

    const t = (run.elapsed - this.sparkleStart) / 520
    this.stars.forEach((star, i) => {
      star.setVisible(t < 1)
      if (t >= 1) return
      const angle = i * Math.PI / 3 + t
      const radius = 35 + t * 65
      star.setPosition(this.bunny.x + Math.cos(angle) * radius, this.bunny.y - 50 + Math.sin(angle) * radius)
        .setScale(1 - t).setRotation(angle)
    })

    ui.querySelectorAll('#hearts svg').forEach((heart, i) => {
      heart.classList.toggle('empty', i >= run.stats.hearts)
    })
    const score = ui.querySelector<HTMLElement>('#score')!
    const carrots = ui.querySelector<HTMLElement>('#carrots')!
    if (score.textContent !== String(run.stats.score)) score.textContent = String(run.stats.score)
    if (carrots.textContent !== String(run.stats.carrots)) carrots.textContent = String(run.stats.carrots)
    const hint = ui.querySelector<HTMLElement>('#hint')!
    const message = this.message(run)
    hint.classList.toggle('success', run.state === 'success')
    if (hint.textContent !== message) hint.textContent = message
    const word = ui.querySelector<HTMLElement>('#word')
    if (word && run.current && word.dataset.step !== run.index + run.state) {
      word.dataset.step = run.index + run.state
      const start = run.index - run.current.position
      word.innerHTML = Array.from(run.current.word, (letter, i) => {
        const item = run.challenges[start + i]
        const state = item.correct ? 'typed' : start + i < run.index ? 'skipped'
          : start + i === run.index ? run.state : ''
        return `<span class="${state}">${letter}</span>`
      }).join('')
    }
  }

  private results(run: ChallengeSystem) {
    this.progress.record(run)
    const { score, carrots, accuracy } = run.stats
    const i = run.level.id - 1
    const next = run.won && levels[i + 1]
    const title = !run.won ? en.miss : next ? en.complete : en.allClear
    const stars = run.won ? `<span class="rating">${'★'.repeat(run.stars)}${'☆'.repeat(3 - run.stars)}</span>` : ''
    const replay = () => this.play(run.level)
    this.dialog(title, next ? en.next : en.replay, next ? () => this.play(next) : replay,
      `${stars}${en.names[i]} · ${en.carrots} ${carrots}<br>
      ${en.score} ${score} · ${en.best} ${this.progress.best[i]}<br>
      ${en.accuracy} ${accuracy === undefined ? '—' : accuracy + '%'}`)
    const panel = ui.querySelector('section')!
    panel.classList.add('results')
    if (next) {
      const button = document.createElement('button')
      button.className = 'secondary'
      button.id = 'replay'
      button.textContent = en.replay
      button.onclick = replay
      panel.querySelector('#home')!.before(button)
    }
  }

  private message(run: ChallengeSystem) {
    if (!run.current) return en.finish
    if (run.level.sprint) {
      if (run.wrong) return en.wrong
      const next = run.challenges[run.index + 1]
      if (run.state === 'success') return next ? `${en.nextWord} · ${next.word}` : en.finish
      return en.sprint
    }
    if (run.wrong) return en.wrong
    if (run.state === 'active') return en.press(run.current.letter)
    if (run.state === 'missed') return en.keepGoing
    if (run.state === 'success') {
      if (run.current.type === 'obstacle') return `${en.success} +10`
      return run.current.collected ? `★ ${en.carrot} +20 ★` : en.success
    }
    return en.wait
  }

  update(_time: number, delta: number) {
    if (!this.bunny || this.paused) return
    if (!this.run) {
      this.idleTime += delta
      this.bunny.setPosition(231, 381 + 7 * Math.sin(this.idleTime / 430))
      return
    }
    if (this.run.done) return
    this.run.tick(delta)
    this.drawRun(this.run)
    if (this.run.done) this.results(this.run)
  }
}
