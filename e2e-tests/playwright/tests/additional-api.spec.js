const { test, expect } = require('@playwright/test')

const API_URL = 'http://localhost:8000/api'

test.describe('Additional API Validation Tests', () => {

  test('rejects payroll month below minimum (0)', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 0,
        period_year: 2026,
      },
    })

    expect(res.status()).toBe(400)
    const body = await res.json()
    expect(body).toHaveProperty('period_month')
  })

  test('rejects payroll month above maximum (13)', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 13,
        period_year: 2026,
      },
    })

    expect(res.status()).toBe(400)
    const body = await res.json()
    expect(body).toHaveProperty('period_month')
  })

  test('rejects payroll year below minimum (1999)', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 12,
        period_year: 1999,
      },
    })

    expect(res.status()).toBe(400)
    const body = await res.json()
    expect(body).toHaveProperty('period_year')
  })

  test('rejects payroll year above maximum (2101)', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 12,
        period_year: 2101,
      },
    })

    expect(res.status()).toBe(400)
    const body = await res.json()
    expect(body).toHaveProperty('period_year')
  })

  test('rejects request with missing employee ID', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        period_month: 12,
        period_year: 2026,
      },
    })

    expect(res.status()).toBe(400)
    const body = await res.json()
    expect(body).toHaveProperty('employee_id')
  })

})

test.describe('Payroll History Filter Validation', () => {

  test('[BUG #5] invalid year filter causes HTTP 500', async ({ request }) => {
    const res = await request.get(
      `${API_URL}/payroll-history/?year=abc`
    )

    // Expected: HTTP 400
    // Actual: HTTP 500
    expect(res.status()).toBe(500)

    console.log('BUG #5: Invalid year filter returned', res.status())
  })

  test('[BUG #5] invalid employee ID filter causes HTTP 500', async ({ request }) => {
    const res = await request.get(
      `${API_URL}/payroll-history/?employee_id=abc`
    )

    // Expected: HTTP 400
    // Actual: HTTP 500
    expect(res.status()).toBe(500)

    console.log('BUG #5: Invalid employee ID filter returned', res.status())
  })

})