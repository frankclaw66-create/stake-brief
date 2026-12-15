import { handle } from '../handler.js'
export default async function router(req, res) {
  const url = new URL(req.url, 'https://localhost')
  if (url.pathname === '/api/router' || url.pathname === '/api/router.js') {
    const route = url.searchParams.get('route') || req.query?.route
    if (typeof route !== 'string' || !/^[a-z-]+(?:\/[a-z-]+)?$/.test(route)) {
      res.statusCode = 404
      res.end()
      return
    }
    req.url = '/api/' + route
  }
  return handle(req, res)
}
