/**
 * Playwright E2E Tests — PH Payroll Calculator
 *
 * Run with: npx playwright test (from e2e-tests/)
 *
 * These tests check both happy paths and known bugs.
 * Candidates should add more tests as they discover additional issues.
 */

const { test, expect, request } = require('@playwright/test')

const BASE_URL = 'http://localhost:3000'
const API_URL = 'http://localhost:8000/api'
async function deleteNewPayrollRecords(request, existingIds) {
  const res = await request.get(`${API_URL}/payroll-history/`)
  const records = await res.json()

  const newRecords = records.filter(
    record => !existingIds.includes(record.id)
  )

  for (const record of newRecords) {
    const deleteRes = await request.delete(
      `${API_URL}/payroll-history/${record.id}/`
    )

    expect(deleteRes.status()).toBe(204)
  }
}

test.describe('Dashboard', () => {
  test('loads and shows API status as Online', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByText('Online')).toBeVisible()
})

  test('shows employee count', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Active Employees')).toBeVisible()
  })
})

test.describe('Employee List', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/employees')
  })

  test('displays 5 employees from sample data', async ({ page }) => {
    const rows = page.locator('table tbody tr')
    await expect(rows).toHaveCount(5)
  })

  test('shows Juan Dela Cruz', async ({ page }) => {
    await expect(page.getByText('Juan Dela Cruz')).toBeVisible()
  })

  test('shows Ana Garcia as contractual', async ({ page }) => {
    await expect(page.getByText('Ana Garcia')).toBeVisible()
    await expect(page.getByText('contractual')).toBeVisible()
  })

  test('can open add employee form', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Employee' }).click()
    await expect(page.getByText('Add New Employee')).toBeVisible()
  })
})

test.describe('Payroll Calculator', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/calculate')
  })

  test('shows calculator form', async ({ page }) => {
    await expect(
  page.getByRole('heading', { name: 'Payroll Calculator' })
).toBeVisible()
    await expect(page.getByRole('button', { name: 'Calculate Payroll' })).toBeVisible()
  })

  test('calculates payroll and shows results', async ({ page }) => {
  const beforeRes = await page.request.get(`${API_URL}/payroll-history/`)
  const beforeRecords = await beforeRes.json()
  const existingIds = beforeRecords.map(record => record.id)

  await page.locator('select').first().selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Calculate Payroll' }).click()

  await expect(page.getByText('Payroll Result')).toBeVisible({
    timeout: 10000,
  })
  await expect(page.getByText('Net Pay')).toBeVisible()

  await deleteNewPayrollRecords(page.request, existingIds)
})

  /**
   * BUG #2: Negative salary input — no validation
   *
   * EXPECTED: Form should show validation error for -5000.
   * ACTUAL: Form submits successfully with negative salary.
   */
  test('[BUG #2] form accepts negative override salary without validation error', async ({ page }) => {
  const beforeRes = await page.request.get(`${API_URL}/payroll-history/`)
  const beforeRecords = await beforeRes.json()
  const existingIds = beforeRecords.map(record => record.id)

  await page.locator('select').first().selectOption({ index: 1 })

  const salaryInput = page.locator('input[type="number"]').first()
  await salaryInput.fill('-5000')

  const minAttr = await salaryInput.getAttribute('min')
  expect(minAttr).toBeNull()

  await page.getByRole('button', { name: 'Calculate Payroll' }).click()

  await expect(page.getByText('Payroll Result')).toBeVisible({
    timeout: 10000,
  })

  const historyRes = await page.request.get(`${API_URL}/payroll-history/`)
  const records = await historyRes.json()

  const negativeRecord = records.find(
    record =>
      !existingIds.includes(record.id) &&
      Number(record.basic_salary) < 0
  )

  expect(negativeRecord).toBeTruthy()
  expect(Number(negativeRecord.basic_salary)).toBe(-5000)
  expect(Number(negativeRecord.net_pay)).toBe(-5000)

    console.log('BUG #2: Negative payroll record created:', negativeRecord)

  await deleteNewPayrollRecords(page.request, existingIds)
  })
})

test.describe('Payroll History', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/history')
  })

  test('displays 10 payroll records from fixtures', async ({ page }) => {
    const rows = page.locator('table tbody tr')
    await expect(rows).toHaveCount(10, { timeout: 10000 })
  })

  test('shows employee names in history', async ({ page }) => {
    await expect(page.getByText('Juan Dela Cruz').first()).toBeVisible()
  })

  test('can filter by year', async ({ page }) => {
  await page.locator('select').selectOption('2025')

  const rows = page.locator('table tbody tr')

  await expect.poll(async () => {
    return await rows.count()
    }, { timeout: 10000 }).toBeGreaterThan(0)
  })
})

test.describe('Tax Info', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tax-info')
  })

  test('shows TRAIN Law tax table', async ({ page }) => {
    await expect(page.getByText('TRAIN Law Income Tax Brackets')).toBeVisible()
  })

  test('shows tax-exempt bracket', async ({ page }) => {
    await expect(page.getByText('₱0 – ₱250,000')).toBeVisible()
    await expect(page.getByText('0%', { exact: true })).toBeVisible()
  })

  test('shows all three contribution sections', async ({ page }) => {
    await expect(page.getByText('SSS Contributions')).toBeVisible()
    await expect(page.getByText('PhilHealth')).toBeVisible()
    await expect(page.getByText('Pag-IBIG / HDMF')).toBeVisible()
  })
})

test.describe('API Tests', () => {
  test('GET /api/health/ returns 200', async ({ request }) => {
    const res = await request.get(`${API_URL}/health/`)
    expect(res.status()).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('ok')
  })

  test('GET /api/employees/ returns 5 employees', async ({ request }) => {
    const res = await request.get(`${API_URL}/employees/`)
    expect(res.status()).toBe(200)
    const employees = await res.json()
    expect(employees).toHaveLength(5)
  })

  test('GET /api/tax-brackets/ returns brackets array', async ({ request }) => {
    const res = await request.get(`${API_URL}/tax-brackets/`)
    expect(res.status()).toBe(200)
    const body = await res.json()
    expect(body.brackets).toHaveLength(6)
  })

  /**
 * Tax boundary verification
 *
 * Monthly salary: ₱20,833.33
 * Annual equivalent: ₱249,999.96
 * EXPECTED: income_tax = 0.00
 *
 * Note: This tests just below the ₱250,000 annual threshold,
 * not the exact boundary.
 */

test('income_tax is zero just below the annual 250,000 threshold', async ({ request }) => {
  const res = await request.post(`${API_URL}/calculate-payroll/`, {
    data: {
      employee_id: 1,
      period_month: 12,
      period_year: 2099,
      override_salary: 20833.33,
    },
  })

  expect([200, 201]).toContain(res.status())

  const body = await res.json()

  try {
    expect(Number(body.income_tax)).toBe(0)

    console.log(
      'Income tax for annual salary of 249,999.96:',
      body.income_tax
    )
  } finally {
    // Remove the payroll record created by this test
    if (body.id) {
      const deleteRes = await request.delete(
        `${API_URL}/payroll-history/${body.id}/`
      )

      expect(deleteRes.status()).toBe(204)
    }
  }
})

  /**
   * BUG #3: Wrong HTTP status for missing employee
   *
   * EXPECTED: HTTP 404
   * ACTUAL: HTTP 200
   */
  test('[BUG #3] calculate-payroll returns 200 (not 404) for nonexistent employee', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 99999,
        period_month: 1,
        period_year: 2025,
      },
      failOnStatusCode: false,
    })
    // BUG CONFIRMED: status is 200 instead of 404
    expect(res.status()).toBe(200) // Should be 404 — this passing confirms Bug #3
    const body = await res.json()
    expect(body).toHaveProperty('error')
    console.log('BUG #3: Got status', res.status(), 'expected 404. Body:', body)
  })

  test('GET /api/employees/99999/ returns 404 (correct behavior)', async ({ request }) => {
    const res = await request.get(`${API_URL}/employees/99999/`, {
      failOnStatusCode: false,
    })
    expect(res.status()).toBe(404)
  })

  test('POST /api/employees/ creates a new employee', async ({ request }) => {
  const email = `qa.test.${Date.now()}@example.com`

  const res = await request.post(`${API_URL}/employees/`, {
    data: {
      first_name: 'Test',
      last_name: 'Candidate',
      email,
      position: 'QA Engineer',
      department: 'Quality Assurance',
      employment_type: 'regular',
      monthly_salary: '50000.00',
      date_hired: '2024-01-01',
    },
  })

  expect(res.status()).toBe(201)

  const body = await res.json()
  expect(body.full_name).toBe('Test Candidate')

  // Clean up the employee created by this test
  const deleteRes = await request.delete(
    `${API_URL}/employees/${body.id}/`
  )

  expect(deleteRes.status()).toBe(204)
})

  test('GET /api/payroll-history/ returns 10 records', async ({ request }) => {
    const res = await request.get(`${API_URL}/payroll-history/`)
    expect(res.status()).toBe(200)
    const records = await res.json()
    expect(records.length).toBeGreaterThanOrEqual(10)
  })
})
