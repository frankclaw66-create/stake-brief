import { createServer } from 'node:http'
import { handle } from './handler.js'
const port = Number(process.env.PORT || 5173)
createServer(handle).listen(port, '127.0.0.1', () =>
  console.log('Stake Brief is running at http://127.0.0.1:' + port),
)
