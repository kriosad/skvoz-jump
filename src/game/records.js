const KEY = 'skvoz-jump.v2.best'
const valid = n => Number.isSafeInteger(n) && n >= 0 ? n : 0
let memory = { score: 0, stars: 0 }

export function records() {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY))
        memory.score = Math.max(memory.score, valid(saved?.score))
        memory.stars = Math.max(memory.stars, valid(saved?.stars))
    } catch {
        // Private browsing or a damaged entry. Keep the current tab playable.
    }
    return { ...memory }
}

export function recordRun(score, stars) {
    const previous = records()
    memory.score = Math.max(previous.score, valid(score))
    memory.stars = Math.max(previous.stars, valid(stars))
    try {
        localStorage.setItem(KEY, JSON.stringify(memory))
    } catch {
        // The in-memory record still survives restarts.
    }
    return { ...memory, improved: memory.score > previous.score }
}
