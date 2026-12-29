import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { root, files } from './build.mjs'

const types = {
    js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml',
    ttf: 'font/ttf', png: 'image/png', webp: 'image/webp', mp3: 'audio/mpeg', ogg: 'audio/ogg'
}
export async function serve(dir = root, port = 0) {
    let allowed = new Set(await files())
    const server = createServer(async (req, res) => {
        const resource = req.url.split('?')[0].replace(/^\/skvoz-jump\//, '') || 'index.html'
        try {
            // Pick up new art and modules on reload during local development.
            if (dir === root && resource === 'index.html') allowed = new Set(await files())
            if (!allowed.has(resource)) {
                res.writeHead(404).end()
                return
            }
            const data = await readFile(path.join(dir, resource))
            res.setHeader('content-type', types[resource.split('.').pop()] || 'text/plain')
            res.end(data)
        } catch {
            res.writeHead(500).end()
        }
    })
    await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve))
    const url = `http://127.0.0.1:${server.address().port}/skvoz-jump/`
    return { server, url }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const { url } = await serve(root, 8000)
    console.log(url)
}
