// Independent of Arcade bodies. Test a disk against the rotated silhouette,
// including the top of the hat and the shoes outside the damage hitbox.
export function touchesStar(player, star) {
    const dx = star.x - player.x
    const dy = star.y - player.y
    const c = Math.cos(player.rotation)
    const s = Math.sin(player.rotation)
    const x = Math.abs(dx * c + dy * s)
    const y = Math.abs(dy * c - dx * s)
    const radius = star.displayWidth / 2 + 2
    const outsideX = Math.max(0, x - player.displayWidth * 0.45)
    const outsideY = Math.max(0, y - player.displayHeight * 0.48)
    return outsideX ** 2 + outsideY ** 2 <= radius ** 2
}
