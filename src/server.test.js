const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const app = require('./server')

let server
let baseUrl

before(async () => {
  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
})

test('health endpoint reports the API as available', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok', service: 'wayfare-api' })
})

test('search returns matching buses and rejects invalid journey dates', async () => {
  const results = await fetch(`${baseUrl}/api/buses/search?from=Bengaluru&to=Chennai&date=2026-12-30&passengers=1`)
  assert.equal(results.status, 200)
  assert.equal((await results.json()).length, 3)

  const invalidDate = await fetch(`${baseUrl}/api/buses/search?from=Bengaluru&to=Chennai&date=2026-02-30&passengers=1`)
  assert.equal(invalidDate.status, 400)
})

test('every catalog bus uses an available local Indian bus photo', async () => {
  const response = await fetch(`${baseUrl}/api/buses`)
  assert.equal(response.status, 200)
  const catalog = await response.json()
  assert.ok(catalog.length > 0)
  const photoPaths = new Set()
  const publicImagesPath = path.resolve(__dirname, '../../frontend/public')
  for (const bus of catalog) {
    assert.match(bus.image, /^\/images\/india-bus-[a-z0-9-]+\.jpg$/)
    assert.ok(fs.existsSync(path.join(publicImagesPath, bus.image.slice(1))), `Missing local photo ${bus.image}`)
    photoPaths.add(bus.image)
  }
  assert.ok(photoPaths.size >= 8, 'Catalog should use a variety of bus photos')
})

test('booking locks seats and remains pending payment', async () => {
  const payload = {
    busId: 'wf-101',
    journeyDate: '2026-12-30',
    seats: ['S20'],
    passengers: [{ name: 'Test Passenger' }],
  }
  const created = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })
  assert.equal(created.status, 201)
  const booking = await created.json()
  assert.equal(booking.status, 'PENDING_PAYMENT')

  const seatsResponse = await fetch(`${baseUrl}/api/buses/wf-101/seats`)
  const seats = await seatsResponse.json()
  assert.equal(seats.find((seat) => seat.number === 'S20').status, 'unavailable')

  const duplicate = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })
  assert.equal(duplicate.status, 409)
})

test('admin dashboard requires sign-in and returns protected summary data', async () => {
  const originalEnv = {
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH,
    JWT_SECRET: process.env.JWT_SECRET,
  }
  process.env.ADMIN_EMAIL = 'admin@example.test'
  process.env.ADMIN_PASSWORD_HASH = await require('bcryptjs').hash('test-password', 4)
  process.env.JWT_SECRET = 'test-only-jwt-secret'
  try {
    const unauthorized = await fetch(`${baseUrl}/api/admin/summary`)
    assert.equal(unauthorized.status, 401)

    const login = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.test', password: 'test-password' }),
    })
    assert.equal(login.status, 200)
    const { token } = await login.json()

    const response = await fetch(`${baseUrl}/api/admin/summary`, {
      headers: { authorization: `Bearer ${token}` },
    })
    assert.equal(response.status, 200)
    const summary = await response.json()
    assert.equal(summary.totalBuses, 15)
    assert.equal(summary.totalRoutes, 7)
    assert.equal(summary.pendingBookings, 1)

    const adminOptions = { headers: { authorization: `Bearer ${token}` } }
    const seatResponse = await fetch(`${baseUrl}/api/admin/buses/wf-101/seats`, adminOptions)
    const seatList = await seatResponse.json()
    assert.equal(seatList.find((seat) => seat.number === 'S05').status, 'AVAILABLE')
    const blocked = await fetch(`${baseUrl}/api/admin/buses/wf-101/seats/S05`, {
      method: 'PATCH',
      headers: { ...adminOptions.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'BLOCKED' }),
    })
    assert.equal(blocked.status, 200)
    const publicSeatResponse = await fetch(`${baseUrl}/api/buses/wf-101/seats`)
    assert.equal((await publicSeatResponse.json()).find((seat) => seat.number === 'S05').status, 'unavailable')
    const reopened = await fetch(`${baseUrl}/api/admin/buses/wf-101/seats/S05`, {
      method: 'PATCH',
      headers: { ...adminOptions.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'AVAILABLE' }),
    })
    assert.equal(reopened.status, 200)
    const takenSeat = await fetch(`${baseUrl}/api/admin/buses/wf-101/seats/S03`, {
      method: 'PATCH',
      headers: { ...adminOptions.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'BLOCKED' }),
    })
    assert.equal(takenSeat.status, 409)

    const createdBus = await fetch(`${baseUrl}/api/admin/buses`, {
      method: 'POST',
      headers: { ...adminOptions.headers, 'content-type': 'application/json' },
      body: JSON.stringify({
        operator: 'Test Transit',
        type: 'AC Seater',
        from: 'Mysuru',
        to: 'Bengaluru',
        departure: '08:00',
        arrival: '11:00',
        duration: '3h',
        price: 500,
        seatsAvailable: 12,
      }),
    })
    assert.equal(createdBus.status, 201)
    const createdBusData = await createdBus.json()
    assert.equal(createdBusData.image, '/images/india-bus-srs-volvo.jpg')
    const updatedBus = await fetch(`${baseUrl}/api/admin/buses/${createdBusData.id}`, {
      method: 'PATCH',
      headers: { ...adminOptions.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ departure: '09:00' }),
    })
    assert.equal((await updatedBus.json()).departure, '09:00')
    const removedBus = await fetch(`${baseUrl}/api/admin/buses/${createdBusData.id}`, {
      method: 'DELETE',
      headers: adminOptions.headers,
    })
    assert.equal(removedBus.status, 204)

    const createdBooking = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        busId: 'wf-102',
        journeyDate: '2026-12-31',
        seats: ['S05'],
        passengers: [{ name: 'Admin Test Passenger' }],
        documents: [{ name: 'Identity proof' }],
      }),
    })
    const booking = await createdBooking.json()
    const prematureConfirmation = await fetch(`${baseUrl}/api/admin/bookings/${booking.reference}/status`, {
      method: 'PATCH',
      headers: { ...adminOptions.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'CONFIRMED' }),
    })
    assert.equal(prematureConfirmation.status, 409)
    const paid = await fetch(`${baseUrl}/api/bookings/${booking.reference}/pay`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ method: 'UPI' }),
    })
    assert.equal(paid.status, 200)
    const confirmedSeatResponse = await fetch(`${baseUrl}/api/buses/wf-102/seats`)
    assert.equal((await confirmedSeatResponse.json()).find((seat) => seat.number === 'S05').status, 'unavailable')

    const verified = await fetch(`${baseUrl}/api/admin/bookings/${booking.reference}/documents/Identity%20proof`, {
      method: 'PATCH',
      headers: { ...adminOptions.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'VERIFIED' }),
    })
    assert.equal((await verified.json()).documents[0].status, 'VERIFIED')

    const support = await fetch(`${baseUrl}/api/admin/support`, adminOptions)
    assert.equal((await support.json()).find((item) => item.reference === booking.reference).status, 'OPEN')
    const resolvedSupport = await fetch(`${baseUrl}/api/admin/support/${booking.reference}`, {
      method: 'PATCH',
      headers: { ...adminOptions.headers, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'RESOLVED' }),
    })
    assert.equal((await resolvedSupport.json()).status, 'RESOLVED')

    const refund = await fetch(`${baseUrl}/api/admin/bookings/${booking.reference}/refund`, {
      method: 'POST',
      headers: adminOptions.headers,
    })
    assert.equal((await refund.json()).status, 'REFUNDED')
    const repeatedRefund = await fetch(`${baseUrl}/api/admin/bookings/${booking.reference}/refund`, {
      method: 'POST',
      headers: adminOptions.headers,
    })
    assert.equal(repeatedRefund.status, 409)
    const reopenedSeatResponse = await fetch(`${baseUrl}/api/buses/wf-102/seats`)
    assert.equal((await reopenedSeatResponse.json()).find((seat) => seat.number === 'S05').status, 'available')
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})
