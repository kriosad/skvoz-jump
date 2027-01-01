import { WIDTH, HEIGHT } from '../game/course.js'
import { planDoodle } from '../game/decor.js'

const adverts = [
    'До моря\n666 м', 'Билеты\nв один конец', '3 шашлычки\n24 часа', 'Шаурма\n1 000 000 ₽',
    'Ломбард № 2\nБез выходных', 'Wi-Fi\nв аду', 'Горящие\nпутёвки', 'Шиномонтаж\nдля бананов'
].map(key => ({ key, width: 144, height: 70 }))

export function sign(scene, row) {
    const d = planDoodle(row, scene.rows, scene.seed, scene.doodleCount, adverts)
    if (!d) return
    const plaque = scene.add.graphics().lineStyle(3, 0xffdfa4)
    plaque.fillStyle(0x270f28, .85).fillRoundedRect(-69, -32, 138, 64, 8)
    plaque.strokeRoundedRect(-69, -32, 138, 64, 8)
    for (const x of [-61, 61]) plaque.fillStyle(0xffdfa4).fillCircle(x, 0, 2)
    const text = scene.add.text(0, 0, d.key, {
        fontFamily: 'Pen, sans-serif', fontSize: '21px', align: 'center', color: '#ffedb9'
    }).setOrigin(.5)
    text.setScale(Math.min(1, 115 / text.width))
    d.image = scene.add.container(d.x, d.y, [plaque, text]).setScale(d.width / 144)
        .setAngle(d.angle).setDepth(-1).setAlpha(.45)
    scene.doodleCount++
    return d
}

export function landingEffect(scene, p) {
    const { grade, combo } = scene.hero
    const labels = { perfect: combo % 7 ? 'PERFECT!' : 'АУФ!', good: 'Чётко!', edge: 'На краю!', spring: 'Разгон!' }
    if (labels[grade]) scene.caption(p.x, p.y + 48, labels[grade])
    if (grade !== 'perfect' || scene.reduced) return
    for (const side of [-1, 1]) {
        for (const height of [22, 49, 72]) {
            const spark = scene.add.rectangle(p.x, p.y, 5, 14, height === 49 ? 0x56ffee : 0xffde55)
                .setAngle(side * 40).setDepth(4)
            scene.tweens.add({
                targets: spark, x: p.x + side * (116 - height), y: p.y - height,
                alpha: 0, duration: 380, ease: 'Quad.out', onComplete: () => spark.destroy()
            })
        }
    }
}

// The lethal edge is always hero.lava. All waves and embers are purely visual.
export function resort(scene) {
    const h = scene.hero
    const sea = scene.add.graphics().setScrollFactor(0).setDepth(7)
    const shield = scene.add.graphics().setDepth(4)
    const combo = document.querySelector('#hud .combo')
    const coast = document.querySelector('.coast')
    scene.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    combo.textContent = ''
    return () => {
        const t = scene.reduced ? 0 : scene.elapsed
        const y = h.lava - h.scroll
        const label = h.auf > 0 ? 'АУФ ' + Math.ceil(h.auf) : h.combo ? '×' + h.combo : ''
        if (combo.textContent !== label) combo.textContent = label
        if (!scene.reduced) {
            const drift = Math.round(30 * Math.sin(-h.scroll / 3100))
            coast.style.setProperty('--drift', drift / 10 + '%')
        }
        shield.clear()
        if (h.auf > 0) {
            for (const player of [scene.player, scene.twin]) {
                shield.lineStyle(4, 0x50fff1, .9).strokeCircle(player.x, player.y, 60 + Math.sin(t * 7) * 2)
            }
        }
        sea.clear()
        sea.fillStyle(0x670e2a).fillRect(0, y, WIDTH, HEIGHT - y)
        for (let band = 24; band < HEIGHT - y + 45; band += 19) {
            for (let i = 0; i < 7; i++) {
                const x = ((i * 97 + band * 7 + 25 * Math.sin(t + band)) % 600) - 60
                const cy = y + band + Math.sin(t * 3 + i * band) * 5
                sea.fillStyle(0xd72523).fillEllipse(x, cy, 115, 24)
                sea.fillStyle(0xff6216).fillEllipse(x - 10, cy, 65, 12)
                sea.fillStyle(0xffb01d).fillEllipse(x - 15, cy, 30, 4)
            }
        }
        for (const [layer, color] of [[28, 0xd72523], [19, 0xff5314], [11, 0xff9d12], [4, 0xffef76]]) {
            sea.fillStyle(color).beginPath().moveTo(0, y)
            for (let x = 0; x <= WIDTH; x += 6) {
                sea.lineTo(x, y + layer + 3 * Math.sin(x / 13 + t * 5 + layer) + 1.8 * Math.sin(x / 7 - t * 4))
            }
            sea.lineTo(WIDTH, y).closePath().fillPath()
        }
        sea.lineStyle(2, 0xfff0a3).lineBetween(0, y, WIDTH, y)
        for (let i = 0; i < 24; i++) {
            const age = (i * .618 + t * (.45 + (i % 5) / 10)) % 1
            const x = (i * 73 + Math.sin(i + t * 3) * 7 + WIDTH) % WIDTH
            sea.fillStyle(i % 2 ? 0xffbd30 : 0xff4821, 1 - age)
                .fillCircle(x, y - age * (32 + (i % 4) * 22), 3 - age)
        }
    }
}
