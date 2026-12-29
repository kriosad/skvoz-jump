// Native buttons keep keyboard focus, touch and the clipboard user gesture.
export function screen(scene, id, start) {
    const panel = document.getElementById(id)
    const controller = new AbortController()
    const { signal } = controller
    panel.hidden = false
    const bind = (selector, action) => {
        panel.querySelector(selector).addEventListener('click', action, { signal })
    }
    bind('.play', start)
    window.addEventListener('keydown', event => {
        if (event.repeat || event.target.closest('button,dialog')) return
        if (event.code === 'Space' || event.code === 'Enter') {
            event.preventDefault()
            start()
        }
    }, { signal })
    scene.events.once('shutdown', () => {
        panel.hidden = true
        controller.abort()
    })
    return { panel, bind }
}
