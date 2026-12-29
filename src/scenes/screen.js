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
    const sync = () => audio.setAttribute('aria-pressed', String(!scene.sound.mute))
    sync()
    bind('.audio', () => {
        scene.sound.mute = !scene.sound.mute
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
