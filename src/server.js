require('dotenv').config()

const crypto = require('node:crypto')
const express = require('express')
const cors = require('cors')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const app = express()
const port = Number(process.env.PORT) || 4000
const holdDurationMs = 10 * 60 * 1000
const origins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.disable('x-powered-by')
app.use(cors({ origin: origins }))
app.use(express.json({ limit: '100kb' }))

const buses = [
  {
    id: 'wf-101',
    operator: 'Coastline Travels',
    type: 'Volvo Multi-Axle Sleeper',
    from: 'Bengaluru',
    to: 'Chennai',
    departure: '21:45',
    arrival: '05:30',
    duration: '7h 45m',
    price: 1249,
    rating: 4.8,
    seatsAvailable: 12,
    amenities: ['Wi-Fi', 'AC', 'Blanket'],
    accent: 'teal',
    image: '/images/india-bus-srs-volvo.jpg',
  },
  {
    id: 'wf-102',
    operator: 'Indigo Roadlines',
    type: 'Premium AC Seater',
    from: 'Bengaluru',
    to: 'Chennai',
    departure: '22:30',
    arrival: '06:15',
    duration: '7h 45m',
    price: 899,
    rating: 4.6,
    seatsAvailable: 8,
    amenities: ['Wi-Fi', 'AC', 'Charging'],
    accent: 'blue',
    image: '/images/india-bus-rubi-volvo.jpg',
  },
  {
    id: 'wf-103',
    operator: 'Southern Star',
    type: 'AC Sleeper (2 + 1)',
    from: 'Bengaluru',
    to: 'Chennai',
    departure: '23:10',
    arrival: '06:40',
    duration: '7h 30m',
    price: 1099,
    rating: 4.7,
    seatsAvailable: 15,
    amenities: ['AC', 'Blanket', 'Water'],
    accent: 'orange',
    image: '/images/india-bus-wbstc-1.jpg',
  },
  {
    id: 'wf-104',
    operator: 'Tamil Nadu Express',
    type: 'Volvo AC Sleeper',
    from: 'Chennai',
    to: 'Coimbatore',
    departure: '21:30',
    arrival: '06:15',
    duration: '8h 45m',
    price: 1399,
    rating: 4.9,
    seatsAvailable: 18,
    amenities: ['Wi-Fi', 'AC', 'Blanket', 'Charging'],
    accent: 'teal',
    image: '/images/india-bus-wbstc-2.jpg',
  },
  {
    id: 'wf-105',
    operator: 'Redline Holidays',
    type: 'Multi-Axle AC Seater',
    from: 'Chennai',
    to: 'Coimbatore',
    departure: '22:15',
    arrival: '05:45',
    duration: '7h 30m',
    price: 999,
    rating: 4.7,
    seatsAvailable: 14,
    amenities: ['AC', 'Recliner', 'Charging'],
    accent: 'blue',
    image: '/images/india-bus-ashwamedh-volvo.jpg',
  },
  {
    id: 'wf-106',
    operator: 'Orange Travels',
    type: 'Bharat Benz Sleeper',
    from: 'Hyderabad',
    to: 'Bengaluru',
    departure: '20:45',
    arrival: '05:30',
    duration: '8h 45m',
    price: 1499,
    rating: 4.8,
    seatsAvailable: 16,
    amenities: ['Wi-Fi', 'AC', 'Blanket', 'Water'],
    accent: 'orange',
    image: '/images/india-bus-hyderabad-volvo.jpg',
  },
  {
    id: 'wf-107',
    operator: 'Deccan Roadways',
    type: 'Premium AC Seater',
    from: 'Hyderabad',
    to: 'Bengaluru',
    departure: '23:00',
    arrival: '07:15',
    duration: '8h 15m',
    price: 1099,
    rating: 4.6,
    seatsAvailable: 11,
    amenities: ['AC', 'Charging', 'Reading Light'],
    accent: 'teal',
    image: '/images/india-bus-shivneri.jpg',
  },
  {
    id: 'wf-108',
    operator: 'Mumbai Vikas',
    type: 'Volvo AC Sleeper',
    from: 'Mumbai',
    to: 'Pune',
    departure: '05:30',
    arrival: '09:00',
    duration: '3h 30m',
    price: 699,
    rating: 4.7,
    seatsAvailable: 20,
    amenities: ['AC', 'Blanket', 'Charging'],
    accent: 'red',
    image: '/images/india-bus-bijoyatra.jpg',
  },
  {
    id: 'wf-109',
    operator: 'Pune Darshan',
    type: 'Luxury AC Seater',
    from: 'Mumbai',
    to: 'Pune',
    departure: '18:30',
    arrival: '22:00',
    duration: '3h 30m',
    price: 549,
    rating: 4.5,
    seatsAvailable: 13,
    amenities: ['AC', 'Wi-Fi', 'Charging'],
    accent: 'blue',
    image: '/images/india-bus-ashwamedh-scania.jpg',
  },
  {
    id: 'wf-110',
    operator: 'Rajasthan Royals',
    type: 'Volvo Multi-Axle Sleeper',
    from: 'Delhi',
    to: 'Jaipur',
    departure: '22:00',
    arrival: '03:30',
    duration: '5h 30m',
    price: 899,
    rating: 4.8,
    seatsAvailable: 17,
    amenities: ['Wi-Fi', 'AC', 'Blanket'],
    accent: 'orange',
    image: '/images/india-bus-scania-shivneri.jpg',
  },
  {
    id: 'wf-111',
    operator: 'Pink City Express',
    type: 'Premium AC Seater',
    from: 'Delhi',
    to: 'Jaipur',
    departure: '06:45',
    arrival: '12:00',
    duration: '5h 15m',
    price: 649,
    rating: 4.6,
    seatsAvailable: 22,
    amenities: ['AC', 'Charging', 'Water'],
    accent: 'pink',
    image: '/images/india-bus-srs-volvo.jpg',
  },
  {
    id: 'wf-112',
    operator: 'Kerala Express',
    type: 'Scania AC Sleeper',
    from: 'Kochi',
    to: 'Bengaluru',
    departure: '20:30',
    arrival: '06:00',
    duration: '9h 30m',
    price: 1599,
    rating: 4.9,
    seatsAvailable: 10,
    amenities: ['Wi-Fi', 'AC', 'Blanket', 'CCTV'],
    accent: 'green',
    image: '/images/india-bus-rubi-volvo.jpg',
  },
  {
    id: 'wf-113',
    operator: 'Malabar Coaches',
    type: 'AC Multi-Axle Seater',
    from: 'Kochi',
    to: 'Bengaluru',
    departure: '21:15',
    arrival: '06:45',
    duration: '9h 30m',
    price: 1199,
    rating: 4.7,
    seatsAvailable: 19,
    amenities: ['AC', 'Recliner', 'Charging'],
    accent: 'blue',
    image: '/images/india-bus-wbstc-1.jpg',
  },
  {
    id: 'wf-114',
    operator: 'Coromandel Travels',
    type: 'Luxury AC Seater',
    from: 'Chennai',
    to: 'Pondicherry',
    departure: '07:00',
    arrival: '10:30',
    duration: '3h 30m',
    price: 449,
    rating: 4.5,
    seatsAvailable: 24,
    amenities: ['AC', 'Charging', 'Water'],
    accent: 'yellow',
    image: '/images/india-bus-hyderabad-volvo.jpg',
  },
  {
    id: 'wf-115',
    operator: 'East Coast Roadlines',
    type: 'AC Semi-Sleeper',
    from: 'Chennai',
    to: 'Pondicherry',
    departure: '17:30',
    arrival: '21:00',
    duration: '3h 30m',
    price: 499,
    rating: 4.6,
    seatsAvailable: 15,
    amenities: ['AC', 'Wi-Fi', 'Recliner'],
    accent: 'teal',
    image: '/images/india-bus-bijoyatra.jpg',
  },
]

const initiallyBookedSeats = new Set(['S03', 'S06', 'S12', 'S17'])
const holds = new Map()
const bookings = new Map()
const users = new Map()
const refunds = new Map()
const adminBlockedSeats = new Map()
const supportStatuses = new Map()

function requireAdmin(req, res, next) {
  const secret = process.env.JWT_SECRET
  if (!secret) return res.status(503).json({ message: 'Admin authentication is not configured.' })

  const [scheme, token] = (req.get('authorization') || '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Admin sign-in is required.' })
  }
  try {
    const claims = jwt.verify(token, secret)
    if (claims.role !== 'admin') return res.status(403).json({ message: 'Admin access is required.' })
    return next()
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: 'Admin session is invalid or expired. Sign in again.' })
    }
    return next(error)
  }
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function getUnavailableSeats(busId) {
  const unavailable = new Set(initiallyBookedSeats)
  for (const seat of adminBlockedSeats.get(busId) || []) unavailable.add(seat)
  for (const booking of bookings.values()) {
    if (booking.busId === busId && !['CANCELLED', 'REFUND_PROCESSED'].includes(booking.status)) {
      if (booking.status === 'CONFIRMED') {
        for (const seat of booking.seats) unavailable.add(seat)
      }
    }
  }
  const now = Date.now()
  for (const [seatKey, hold] of holds.entries()) {
    if (hold.expiresAt <= now) {
      holds.delete(seatKey)
    } else if (hold.busId === busId) {
      unavailable.add(hold.seat)
    }
  }
  return unavailable
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'wayfare-api' })
})

app.get('/api/buses', (_req, res) => {
  res.json(buses)
})

app.post('/api/admin/login', async (req, res, next) => {
  const { email, password } = req.body || {}
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, JWT_SECRET } = process.env
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH || !JWT_SECRET) {
    return res.status(503).json({ message: 'Set ADMIN_EMAIL, ADMIN_PASSWORD_HASH, and JWT_SECRET in the backend environment.' })
  }
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required.' })
  }
  try {
    const emailMatches = email.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()
    const passwordMatches = await bcrypt.compare(password, ADMIN_PASSWORD_HASH)
    if (!emailMatches || !passwordMatches) {
      return res.status(401).json({ message: 'Invalid email or password.' })
    }
    const token = jwt.sign({ role: 'admin', email: ADMIN_EMAIL }, JWT_SECRET, { expiresIn: '8h' })
    return res.json({ token, expiresIn: 28800 })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/auth/register', async (req, res, next) => {
  const { name, email, password } = req.body || {}
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim()
    || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'Name, a valid email, and a 6-character password are required.' })
  }
  const normalizedEmail = email.trim().toLowerCase()
  if (users.has(normalizedEmail)) return res.status(409).json({ message: 'An account already exists for this email.' })
  try {
    const passwordHash = await bcrypt.hash(password, 10)
    users.set(normalizedEmail, { name: name.trim(), email: normalizedEmail, passwordHash })
    const token = jwt.sign({ role: 'user', email: normalizedEmail }, process.env.JWT_SECRET || 'wayfare-demo-secret', { expiresIn: '24h' })
    return res.status(201).json({ token, user: { name: name.trim(), email: normalizedEmail } })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {}
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required.' })
  }
  const normalizedEmail = email.trim().toLowerCase()
  const user = users.get(normalizedEmail)
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password.' })
  }
  const token = jwt.sign({ role: 'user', email: normalizedEmail }, process.env.JWT_SECRET || 'wayfare-demo-secret', { expiresIn: '24h' })
  return res.json({ token, user: { name: user.name, email: user.email } })
})

app.get('/api/admin/summary', requireAdmin, (_req, res) => {
  const routeKeys = new Set(buses.map((bus) => `${bus.from.toLowerCase()}|${bus.to.toLowerCase()}`))
  const allBookings = Array.from(bookings.values())
  res.json({
    totalBuses: buses.length,
    totalRoutes: routeKeys.size,
    totalBookings: allBookings.length,
    pendingBookings: allBookings.filter((booking) => booking.status === 'PENDING_PAYMENT').length,
    confirmedBookings: allBookings.filter((booking) => booking.status === 'CONFIRMED').length,
    revenue: allBookings.filter((booking) => booking.status === 'CONFIRMED').reduce((total, booking) => total + booking.amount, 0),
  })
})

app.get('/api/admin/buses', requireAdmin, (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : ''
  const results = buses.filter((bus) =>
    !query || `${bus.operator} ${bus.type} ${bus.from} ${bus.to}`.toLowerCase().includes(query),
  )
  res.json(results)
})

app.get('/api/admin/bookings', requireAdmin, (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : ''
  const results = Array.from(bookings.values()).filter((booking) =>
    !query || `${booking.reference} ${booking.busId} ${booking.journeyDate} ${booking.status} ${booking.passengers.map((person) => person.name).join(' ')}`.toLowerCase().includes(query),
  )
  res.json(results)
})

app.get('/api/admin/routes', requireAdmin, (_req, res) => {
  const routeMap = new Map()
  for (const bus of buses) {
    const key = `${bus.from.toLowerCase()}|${bus.to.toLowerCase()}`
    const route = routeMap.get(key) || { from: bus.from, to: bus.to, schedules: 0, operators: [] }
    route.schedules += 1
    if (!route.operators.includes(bus.operator)) route.operators.push(bus.operator)
    routeMap.set(key, route)
  }
  res.json(Array.from(routeMap.values()))
})

app.post('/api/admin/buses', requireAdmin, (req, res) => {
  const { operator, type, from, to, departure, arrival, duration, price, seatsAvailable } = req.body || {}
  if ([operator, type, from, to, departure, arrival, duration].some((value) =>
    typeof value !== 'string' || !value.trim(),
  ) || !Number.isFinite(price) || price <= 0
    || !Number.isInteger(seatsAvailable) || seatsAvailable < 1 || seatsAvailable > 20) {
    return res.status(400).json({ message: 'Provide operator, bus type, route, schedule, a positive fare, and 1–20 available seats.' })
  }
  const bus = {
    id: `wf-${crypto.randomBytes(3).toString('hex')}`,
    operator: operator.trim(),
    type: type.trim(),
    from: from.trim(),
    to: to.trim(),
    departure: departure.trim(),
    arrival: arrival.trim(),
    duration: duration.trim(),
    price,
    rating: 4.5,
    seatsAvailable,
    amenities: [],
    accent: 'teal',
    image: '/images/india-bus-srs-volvo.jpg',
  }
  buses.push(bus)
  return res.status(201).json(bus)
})

app.patch('/api/admin/buses/:busId', requireAdmin, (req, res) => {
  const bus = buses.find((item) => item.id === req.params.busId)
  if (!bus) return res.status(404).json({ message: 'Bus not found.' })

  const updates = req.body || {}
  const textFields = ['operator', 'type', 'from', 'to', 'departure', 'arrival', 'duration']
  for (const field of textFields) {
    if (field in updates && (typeof updates[field] !== 'string' || !updates[field].trim())) {
      return res.status(400).json({ message: `${field} must be a non-empty string.` })
    }
  }
  if ('price' in updates && (!Number.isFinite(updates.price) || updates.price <= 0)) {
    return res.status(400).json({ message: 'Fare must be a positive number.' })
  }
  if ('seatsAvailable' in updates
    && (!Number.isInteger(updates.seatsAvailable) || updates.seatsAvailable < 1 || updates.seatsAvailable > 20)) {
    return res.status(400).json({ message: 'Available seats must be between 1 and 20.' })
  }

  for (const field of textFields) {
    if (field in updates) bus[field] = updates[field].trim()
  }
  if ('price' in updates) bus.price = updates.price
  if ('seatsAvailable' in updates) bus.seatsAvailable = updates.seatsAvailable
  return res.json(bus)
})

app.delete('/api/admin/buses/:busId', requireAdmin, (req, res) => {
  const busIndex = buses.findIndex((item) => item.id === req.params.busId)
  if (busIndex < 0) return res.status(404).json({ message: 'Bus not found.' })
  if (Array.from(bookings.values()).some((booking) =>
    booking.busId === req.params.busId && booking.status !== 'CANCELLED',
  ) || Array.from(holds.values()).some((hold) =>
    hold.busId === req.params.busId && hold.expiresAt > Date.now(),
  )) {
    return res.status(409).json({ message: 'This bus has active bookings or seat holds and cannot be removed.' })
  }
  buses.splice(busIndex, 1)
  adminBlockedSeats.delete(req.params.busId)
  return res.status(204).end()
})

app.get('/api/admin/buses/:busId/seats', requireAdmin, (req, res) => {
  const bus = buses.find((item) => item.id === req.params.busId)
  if (!bus) return res.status(404).json({ message: 'Bus not found.' })
  const blocked = adminBlockedSeats.get(bus.id) || new Set()
  const now = Date.now()
  const activeHolds = new Set(Array.from(holds.values())
    .filter((hold) => hold.busId === bus.id && hold.expiresAt > now)
    .map((hold) => hold.seat))
  const confirmedSeats = new Set(Array.from(bookings.values())
    .filter((booking) => booking.busId === bus.id && booking.status === 'CONFIRMED')
    .flatMap((booking) => booking.seats))
  return res.json(Array.from({ length: 20 }, (_, index) => {
    const number = `S${String(index + 1).padStart(2, '0')}`
    const status = initiallyBookedSeats.has(number) || confirmedSeats.has(number) ? 'BOOKED'
      : activeHolds.has(number) ? 'HELD'
        : blocked.has(number) ? 'BLOCKED' : 'AVAILABLE'
    return { number, status }
  }))
})

app.patch('/api/admin/buses/:busId/seats/:seatNumber', requireAdmin, (req, res) => {
  const bus = buses.find((item) => item.id === req.params.busId)
  if (!bus) return res.status(404).json({ message: 'Bus not found.' })
  const { seatNumber } = req.params
  if (!/^S(?:0[1-9]|1\d|20)$/.test(seatNumber)) {
    return res.status(400).json({ message: 'Seat number is invalid.' })
  }
  const { status } = req.body || {}
  if (!['AVAILABLE', 'BLOCKED'].includes(status)) {
    return res.status(400).json({ message: 'Seat status must be AVAILABLE or BLOCKED.' })
  }
  const unavailable = getUnavailableSeats(bus.id)
  const blocked = adminBlockedSeats.get(bus.id) || new Set()
  if (status === 'BLOCKED' && unavailable.has(seatNumber) && !blocked.has(seatNumber)) {
    return res.status(409).json({ message: 'Booked or held seats cannot be blocked.' })
  }
  if (status === 'BLOCKED') blocked.add(seatNumber)
  else blocked.delete(seatNumber)
  adminBlockedSeats.set(bus.id, blocked)
  return res.json({ number: seatNumber, status })
})

app.get('/api/admin/support', requireAdmin, (_req, res) => {
  const queue = Array.from(bookings.values()).map((booking) => ({
    reference: booking.reference,
    issue: booking.status === 'PENDING_PAYMENT'
      ? 'Payment or seat hold assistance' : 'Booking confirmation',
    status: supportStatuses.get(booking.reference) || 'OPEN',
  }))
  return res.json(queue)
})

app.patch('/api/admin/support/:reference', requireAdmin, (req, res) => {
  if (!bookings.has(req.params.reference)) return res.status(404).json({ message: 'Booking not found.' })
  const { status } = req.body || {}
  if (!['OPEN', 'RESOLVED'].includes(status)) {
    return res.status(400).json({ message: 'Support status must be OPEN or RESOLVED.' })
  }
  supportStatuses.set(req.params.reference, status)
  return res.json({ reference: req.params.reference, status })
})

app.patch('/api/admin/bookings/:reference/status', requireAdmin, (req, res) => {
  const booking = bookings.get(req.params.reference)
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  const { status } = req.body || {}
  if (!['PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ message: 'Invalid booking status.' })
  }
  if (status === 'CONFIRMED' && !booking.payment) {
    return res.status(409).json({ message: 'A booking cannot be confirmed before payment is completed.' })
  }
  booking.status = status
  if (status === 'CANCELLED') {
    for (const seat of booking.seats) holds.delete(`${booking.busId}:${seat}`)
  }
  return res.json(booking)
})

app.patch('/api/admin/bookings/:reference/documents/:documentName', requireAdmin, (req, res) => {
  const booking = bookings.get(req.params.reference)
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  const document = (booking.documents || []).find((item) =>
    item.name.toLowerCase() === decodeURIComponent(req.params.documentName).toLowerCase(),
  )
  if (!document) return res.status(404).json({ message: 'Document not found.' })
  const { status } = req.body || {}
  if (!['PENDING', 'VERIFIED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ message: 'Invalid document status.' })
  }
  document.status = status
  return res.json(booking)
})

app.post('/api/admin/bookings/:reference/refund', requireAdmin, (req, res) => {
  const booking = bookings.get(req.params.reference)
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  if (!booking.payment) return res.status(400).json({ message: 'This booking has no completed payment to refund.' })
  if (refunds.has(booking.reference)) return res.status(409).json({ message: 'This booking has already been refunded.' })
  const refund = { reference: booking.reference, amount: booking.amount, status: 'REFUNDED', refundedAt: new Date().toISOString() }
  refunds.set(booking.reference, refund)
  booking.payment.status = 'REFUNDED'
  booking.status = 'REFUND_PROCESSED'
  return res.json(refund)
})

app.get('/api/buses/search', (req, res) => {
  const { from, to, date, passengers } = req.query
  if (typeof from !== 'string' || typeof to !== 'string' || !from.trim() || !to.trim()) {
    return res.status(400).json({ message: 'Departure and destination are required.' })
  }
  if (typeof date !== 'string' || !isValidDate(date)) {
    return res.status(400).json({ message: 'A valid journey date is required (YYYY-MM-DD).' })
  }
  const passengerCount = typeof passengers === 'string'
    ? Number.parseInt(passengers, 10)
    : Number.NaN
  if (!Number.isInteger(passengerCount) || passengerCount < 1 || passengerCount > 6) {
    return res.status(400).json({ message: 'Passenger count must be between 1 and 6.' })
  }

  const matches = buses.filter((bus) =>
    bus.from.toLowerCase() === from.trim().toLowerCase()
      && bus.to.toLowerCase() === to.trim().toLowerCase()
      && bus.seatsAvailable >= passengerCount,
  )
  return res.json(matches)
})

app.get('/api/buses/:busId/seats', (req, res) => {
  const bus = buses.find((item) => item.id === req.params.busId)
  if (!bus) return res.status(404).json({ message: 'Bus not found.' })

  const unavailable = getUnavailableSeats(bus.id)
  const seats = Array.from({ length: 20 }, (_, index) => {
    const number = `S${String(index + 1).padStart(2, '0')}`
    return { number, status: unavailable.has(number) ? 'unavailable' : 'available' }
  })
  return res.json(seats)
})

app.post('/api/bookings', (req, res) => {
  const { busId, journeyDate, seats, passengers, documents } = req.body || {}
  const bus = buses.find((item) => item.id === busId)
  if (!bus) return res.status(404).json({ message: 'Bus not found.' })
  if (typeof journeyDate !== 'string' || !isValidDate(journeyDate)) {
    return res.status(400).json({ message: 'A valid journey date is required (YYYY-MM-DD).' })
  }
  if (!Array.isArray(seats) || seats.length < 1 || seats.length > 6
    || seats.some((seat) => typeof seat !== 'string' || !/^S(?:0[1-9]|1\d|20)$/.test(seat))
    || new Set(seats).size !== seats.length) {
    return res.status(400).json({ message: 'Choose between 1 and 6 unique valid seats.' })
  }
  if (!Array.isArray(passengers) || passengers.length !== seats.length
    || passengers.some((passenger) => !passenger || typeof passenger.name !== 'string' || !passenger.name.trim())) {
    return res.status(400).json({ message: 'Provide one passenger name for each selected seat.' })
  }

  const unavailable = getUnavailableSeats(bus.id)
  const alreadyTaken = seats.find((seat) => unavailable.has(seat))
  if (alreadyTaken) {
    return res.status(409).json({ message: `Seat ${alreadyTaken} is no longer available. Please choose another seat.` })
  }

  const reference = `WF${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  const expiresAt = Date.now() + holdDurationMs
  for (const seat of seats) {
    holds.set(`${bus.id}:${seat}`, { busId: bus.id, seat, reference, expiresAt })
  }
  const booking = {
    reference,
    busId: bus.id,
    journeyDate,
    seats,
    passengers: passengers.map(({ name }) => ({ name: name.trim() })),
    amount: bus.price * seats.length,
    status: 'PENDING_PAYMENT',
    holdExpiresAt: new Date(expiresAt).toISOString(),
    documents: Array.isArray(documents)
      ? documents.filter((document) => document && typeof document.name === 'string')
        .map((document) => ({ name: document.name.trim(), status: 'PENDING' }))
      : [],
    payment: null,
  }
  bookings.set(reference, booking)
  return res.status(201).json(booking)
})

app.post('/api/bookings/:reference/documents', (req, res) => {
  const booking = bookings.get(req.params.reference)
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  const { documents } = req.body || {}
  if (!Array.isArray(documents) || !documents.length) {
    return res.status(400).json({ message: 'Add at least one document.' })
  }
  booking.documents = documents
    .filter((document) => document && typeof document.name === 'string')
    .map((document) => ({ name: document.name.trim(), status: 'PENDING' }))
  return res.json(booking)
})

app.post('/api/bookings/:reference/pay', (req, res) => {
  const booking = bookings.get(req.params.reference)
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  if (Date.parse(booking.holdExpiresAt) <= Date.now()) {
    return res.status(410).json({ message: 'The seat hold has expired. Please search and book again.' })
  }
  const { method } = req.body || {}
  if (!['UPI', 'CARD', 'NETBANKING'].includes(method)) {
    return res.status(400).json({ message: 'Choose a supported payment method.' })
  }
  booking.status = 'CONFIRMED'
  booking.payment = {
    method,
    amount: booking.amount,
    status: 'PAID',
    paidAt: new Date().toISOString(),
  }
  for (const seat of booking.seats) holds.delete(`${booking.busId}:${seat}`)
  return res.json(booking)
})

app.get('/api/bookings/:reference', (req, res) => {
  const booking = bookings.get(req.params.reference)
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  if (Date.parse(booking.holdExpiresAt) <= Date.now() && booking.status === 'PENDING_PAYMENT') {
    for (const seat of booking.seats) holds.delete(`${booking.busId}:${seat}`)
  }
  return res.json(booking)
})

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` })
})

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ message: 'Request body must be valid JSON.' })
  }
  console.error(error)
  return res.status(500).json({ message: 'An unexpected server error occurred.' })
})

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Wayfare API listening on http://localhost:${port}`)
  })
}

module.exports = app
