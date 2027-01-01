// WebAudio gain changes are scheduled. Reading the gain immediately can
// return the old value, especially while the audio context is suspended.
let muted = false

// Stream the long track directly from a click/tap, including on mobile.
// Keep our place on retry so short runs don't just repeat the intro.
const adler = document.querySelector('#adler')
export function playAdler() {
    adler.volume = .42
    adler.play().catch(error => {
        if (error.name !== 'AbortError') console.warn('Adler playback unavailable', error)
    })
}

export function startRun(scene, options) {
    if (options.hell) playAdler()
    scene.scene.start('game', { ...options, startMusic: true })
}

// Share the native controls between scenes and release listeners on shutdown.
export function screen(scene, id, start) {
    const panel = document.getElementById(id)
    const controller = new AbortController()
    const { signal } = controller
    panel.hidden = false
    const bind = (selector, action) => {
        panel.querySelector(selector).addEventListener('click', action, { signal })
    }
    const audio = panel.querySelector('.audio')
    const sync = () => audio.setAttribute('aria-pressed', String(!muted))
    sync()
    bind('.audio', () => {
        muted = !muted
        scene.sound.mute = muted
        adler.muted = muted
        if (!muted && scene.hell && id === 'hud' && !scene.isPaused && adler.paused) playAdler()
        sync()
    })
    bind('.play', start)
    window.addEventListener('keydown', event => {
        if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.closest('dialog')) return
        if (event.code === 'KeyM') audio.click()
        if (id === 'hud' || event.target.closest('button')) return
        if (event.code === 'Space' || event.code === 'Enter') {
            event.preventDefault()
            start()
        }
    }, { signal })
    panel.addEventListener('click', event => {
        if (event.detail > 0) event.target.closest('button')?.blur()
    }, { signal })
    scene.events.once('shutdown', () => {
        panel.hidden = true
        controller.abort()
    })
    return { panel, bind }
}

export function showBest(panel, best) {
    const stars = document.createElement('span')
    stars.className = 'count'
    stars.textContent = best.stars
    panel.querySelector('.best').classList.toggle('long', String(best.score).length + String(best.stars).length > 9)
    panel.querySelector('.best').replaceChildren('Рекорд ' + best.score, stars)
}
