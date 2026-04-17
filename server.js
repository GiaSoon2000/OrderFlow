const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');

const dev = process.env.NODE_ENV !== 'production';
// For cPanel, Vercel, and other hosting environments, listening on 0.0.0.0 is standard.
const hostname = '0.0.0.0';
// The PORT is usually assigned by the host environment.
const port = process.env.PORT || 3000;

const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => {
    // Be sure to pass `true` as the second argument to `url.parse`.
    // This tells it to parse the query portion of the URL.
    const parsedUrl = parse(req.url, true);
    
    // Let the Next.js request handler manage all requests and errors.
    // This will show detailed error pages instead of "Internal Server Error".
    handle(req, res, parsedUrl);

  }).listen(port, hostname, (err) => {
    if (err) throw err;
    console.log(`> Ready on http://localhost:${port}`);
  });
});
