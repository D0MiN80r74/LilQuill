import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {once} from 'node:events';

const mime = {'.txt':'text/plain', '.json':'application/json', '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.webp':'image/webp', '.woff2':'font/woff2', '.svg':'image/svg+xml'};

export async function startServer() {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname.replace(/^\/LilQuill\//, '');
    if (/^([a-z0-9-]+\/)*[a-z0-9.-]*$/i.test(path)) {
      try {
        const body = await readFile(path || 'index.html');
        res.setHeader('Content-Type', mime[extname(path || 'index.html')]);
        return res.end(body);
      } catch { /* Return a 404 below. */ }
    }
    res.writeHead(404).end();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {server, url: `http://127.0.0.1:${server.address().port}/LilQuill/`};
}
