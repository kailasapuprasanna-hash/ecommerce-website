import { randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const dataFile = join(process.cwd(), '.data', 'users.json')
const listingsFile = join(process.cwd(), '.data', 'listings.json')
const sessions = new Map()
const attempts = new Map()
const sessionCookie = 'bookish_session'
const sessionDuration = 7 * 24 * 60 * 60 * 1000

async function readUsers() {
  try {
    return JSON.parse(await readFile(dataFile, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return []
  }
}

async function saveUsers(users) {
  await mkdir(join(process.cwd(), '.data'), { recursive: true })
  await writeFile(dataFile, `${JSON.stringify(users, null, 2)}\n`, 'utf8')
}

async function readListings() {
  try {
    return JSON.parse(await readFile(listingsFile, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return []
  }
}

async function saveListings(listings) {
  await mkdir(join(process.cwd(), '.data'), { recursive: true })
  await writeFile(listingsFile, `${JSON.stringify(listings, null, 2)}\n`, 'utf8')
}

function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map((part) => {
    const [key, ...value] = part.trim().split('=')
    return [key, value.join('=')]
  }).filter(([key]) => key))
}

function send(response, status, payload, cookie) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  if (cookie) response.setHeader('Set-Cookie', cookie)
  response.end(JSON.stringify(payload))
}

function secureCookie(request) {
  return Boolean(request.socket.encrypted || request.headers['x-forwarded-proto'] === 'https')
}

function setSessionCookie(request, response, token, maxAge) {
  const secure = secureCookie(request) ? '; Secure' : ''
  response.setHeader('Set-Cookie', `${sessionCookie}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`)
}

async function readBody(request, maxBytes = 10_000) {
  let body = ''
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > maxBytes) throw new Error('Request is too large.')
    body += chunk
  }
  return JSON.parse(body || '{}')
}

function limited(request) {
  const now = Date.now()
  const key = request.socket.remoteAddress || 'unknown'
  const current = attempts.get(key)
  if (!current || now - current.started > 15 * 60 * 1000) {
    attempts.set(key, { started: now, count: 1 })
    return false
  }
  current.count += 1
  return current.count > 30
}

function safeUser(user) {
  return { id: user.id, name: user.name, mobile: user.mobile }
}

export function authMiddleware() {
  return {
    name: 'bookish-auth',
    configureServer(server) {
      server.middlewares.use('/api/auth', handleAuthRequest)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/auth', handleAuthRequest)
    },
  }
}

async function handleAuthRequest(request, response) {
  const method = request.method || 'GET'
  const route = (request.url || '/').split('?')[0]
  const interestMatch = route.match(/^\/listings\/([\w-]+)\/interest$/)
  if (route === '/listings' || interestMatch) {
    const origin = request.headers.origin
    const host = request.headers.host
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) return send(response, 403, { error: 'Request origin was not accepted.' })
      } catch {
        return send(response, 403, { error: 'Request origin was not accepted.' })
      }
    }
    const cookies = parseCookies(request.headers.cookie)
    const user = sessions.get(cookies[sessionCookie])
    if (!user) return send(response, 401, { error: 'Please sign in to view or manage listings.' })

    if (route === '/listings' && method === 'GET') {
      try {
        const listings = await readListings()
        const publicListings = listings.map((listing) => {
          const publicListing = { ...listing }
          delete publicListing.interestedUserIds
          delete publicListing.sellerId
          return { ...publicListing, interestCount: (listing.interestedUserIds || []).length, interestedByMe: (listing.interestedUserIds || []).includes(user.id), listedByMe: listing.sellerId === user.id }
        })
        return send(response, 200, { listings: publicListings })
      } catch {
        return send(response, 500, { error: 'Could not load seller listings.' })
      }
    }
    if (route === '/listings' && method === 'POST') {
      let input
      try { input = await readBody(request, 6_000_000) } catch { return send(response, 400, { error: 'The product details or photo are too large.' }) }
      const name = String(input.name || '').trim().slice(0, 100)
      const category = String(input.category || '')
      const description = String(input.description || '').trim().slice(0, 600)
      const condition = String(input.condition || '')
      const price = Number(input.price)
      const image = String(input.image || '')
      if (!name || !['Books', 'Stationery', 'Other'].includes(category) || !['New', 'Like new', 'Good', 'Fair'].includes(condition) || !Number.isFinite(price) || price <= 0 || price > 10_000_000 || !/^data:image\/webp;base64,[\w+/]+=*$/.test(image)) {
        return send(response, 400, { error: 'Check the product name, category, condition, price, and photo.' })
      }
      const listing = { id: `seller-${randomBytes(12).toString('hex')}`, name, author: `${condition} · Listed by ${user.name}`, category, type: 'Community listing', price: Math.round(price), rating: 'New', badge: 'NEW LISTING', image, imageIsUrl: true, tone: 'blue', description, condition, sellerName: user.name, sellerId: user.id, interestedUserIds: [], createdAt: new Date().toISOString(), isSellerListing: true, interestCount: 0, interestedByMe: false }
      try {
        const listings = await readListings()
        listings.unshift(listing)
        await saveListings(listings)
        const publicListing = { ...listing }
        delete publicListing.interestedUserIds
        delete publicListing.sellerId
        return send(response, 201, { listing: { ...publicListing, listedByMe: true } })
      } catch {
        return send(response, 500, { error: 'Could not save this listing. Please try again.' })
      }
    }
    if (interestMatch && method === 'POST') {
      try {
        const listings = await readListings()
        const listing = listings.find((entry) => entry.id === interestMatch[1])
        if (!listing) return send(response, 404, { error: 'This listing is no longer available.' })
        if (listing.sellerId === user.id) return send(response, 403, { error: 'You cannot register interest in your own listing.' })
        const current = Array.isArray(listing.interestedUserIds) ? listing.interestedUserIds : []
        listing.interestedUserIds = current.includes(user.id) ? current.filter((id) => id !== user.id) : [...current, user.id]
        await saveListings(listings)
        const publicListing = { ...listing }
        delete publicListing.interestedUserIds
        delete publicListing.sellerId
        const interestedUserIds = listing.interestedUserIds
        return send(response, 200, { listing: { ...publicListing, interestCount: interestedUserIds.length, interestedByMe: interestedUserIds.includes(user.id), listedByMe: false } })
      } catch {
        return send(response, 500, { error: 'Could not update customer interest. Please try again.' })
      }
    }
    response.setHeader('Allow', route === '/listings' ? 'GET, POST' : 'POST')
    return send(response, 405, { error: 'Method not allowed.' })
  }

  if (!['/login', '/register', '/logout', '/me'].includes(route)) {
    return send(response, 404, { error: 'Authentication route not found.' })
  }
  if (method === 'OPTIONS') {
    response.statusCode = 204
    return response.end()
  }
  if ((route === '/login' || route === '/register') && method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return send(response, 405, { error: 'Method not allowed.' })
  }
  if ((route === '/logout' && method !== 'POST') || (route === '/me' && method !== 'GET')) {
    response.setHeader('Allow', route === '/me' ? 'GET' : 'POST')
    return send(response, 405, { error: 'Method not allowed.' })
  }
  if (['/login', '/register', '/logout'].includes(route)) {
    const origin = request.headers.origin
    const host = request.headers.host
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) return send(response, 403, { error: 'Request origin was not accepted.' })
      } catch {
        return send(response, 403, { error: 'Request origin was not accepted.' })
      }
    }
  }
  if (['/login', '/register'].includes(route) && limited(request)) {
    return send(response, 429, { error: 'Too many attempts. Please wait a little and try again.' })
  }

  const cookies = parseCookies(request.headers.cookie)
  if (route === '/me') {
    const user = sessions.get(cookies[sessionCookie])
    return send(response, 200, { user: user ? safeUser(user) : null })
  }
  if (route === '/logout') {
    sessions.delete(cookies[sessionCookie])
    setSessionCookie(request, response, '', 0)
    return send(response, 200, { ok: true })
  }

  let input
  try {
    input = await readBody(request)
  } catch {
    return send(response, 400, { error: 'Please check the details and try again.' })
  }
  const name = String(input.name || '').trim().replace(/[<>]/g, '').slice(0, 80)
  const mobile = String(input.mobile || '').replace(/[\s().-]/g, '')
  if (!name) return send(response, 400, { error: 'Please enter your name.' })
  if (!/^\+[1-9]\d{7,14}$/.test(mobile)) return send(response, 400, { error: 'Enter your mobile number with country code, for example +91 98765 43210.' })

  try {
    const users = await readUsers()
    let user
    if (route === '/register') {
      if (users.some((entry) => entry.mobile === mobile)) return send(response, 409, { error: 'An account with this mobile number already exists. Sign in instead.' })
      user = { id: randomBytes(16).toString('hex'), name, mobile, createdAt: new Date().toISOString() }
      users.push(user)
      await saveUsers(users)
    } else {
      user = users.find((entry) => entry.mobile === mobile && entry.name.toLowerCase() === name.toLowerCase())
      if (!user) return send(response, 401, { error: 'We could not find an account with that name and mobile number. Check them or create an account.' })
    }

    const token = randomBytes(32).toString('hex')
    sessions.set(token, user)
    setSessionCookie(request, response, token, sessionDuration / 1000)
    return send(response, 200, { user: safeUser(user) })
  } catch {
    return send(response, 500, { error: 'We could not complete that request. Please try again.' })
  }
}
