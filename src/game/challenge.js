const valid = value => /^(0|[1-9]\d{0,9})$/.test(value) && Number(value) <= 0xffffffff

export function readChallenge(url) {
    const params = new URL(url).searchParams
    for (const key of ['v', 'seed', 'score']) {
        if (params.getAll(key).length !== 1) return null
    }
    const seed = params.get('seed'), score = params.get('score')
    const version = params.get('v')
    if (!['2', 'hell1'].includes(version) || !valid(seed) || !valid(score)) return null
    const run = { seed: Number(seed), target: Number(score) }
    if (version === 'hell1') run.hell = true
    return run
}

export function linkFor(url, seed, score, hell = false) {
    const link = new URL(url)
    link.search = new URLSearchParams({ v: hell ? 'hell1' : 2, seed, score })
    link.hash = ''
    return link.href
}

export function leaveChallenge() {
    const url = new URL(location.href)
    for (const key of ['v', 'seed', 'score']) url.searchParams.delete(key)
    history.replaceState(null, '', url)
}

export async function shareRun(seed, score, status, hell = false) {
    const url = linkFor(location.href, seed, score, hell)
    if (navigator.share && navigator.maxTouchPoints) {
        try {
            const title = hell ? 'Skvoz Jump — Сквозь ад' : 'Skvoz Jump'
            await navigator.share({ title, text: `Мой результат — ${score}. Побьёшь?`, url })
            return
        } catch (error) {
            if (error.name === 'AbortError') return
        }
    }
    try {
        await navigator.clipboard.writeText(url)
        status.textContent = 'Ссылка скопирована!'
    } catch {
        const input = document.querySelector('#manual-link')
        input.value = url
        input.closest('dialog').showModal()
        input.select()
    }
}
