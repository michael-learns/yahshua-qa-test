/**
 * Playwright E2E Tests — PH Payroll Calculator
 *
 * Run with: npx playwright test (from e2e-tests/playwright/)
 *
 * These tests check both happy paths and known bugs.
 * Candidates should add more tests as they discover additional issues.
 */

const { test, expect } = require('@playwright/test')

const API_URL = 'http://localhost:8000/api'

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
    await expect(page.getByRole('heading', { name: 'Payroll Calculator' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Calculate Payroll' })).toBeVisible()
  })

  test('calculates payroll and shows results', async ({ page, request }) => {
    let payrollId

    try {
      await page.locator('select').first().selectOption({ label: 'Juan Dela Cruz (regular)' })

      const monthSelect = page.locator('select').nth(1)
      const yearSelect = page.locator('select').nth(2)

      await monthSelect.selectOption({ label: 'November' })
      await yearSelect.selectOption({ label: '2026' })

      await page.getByRole('button', { name: 'Calculate Payroll' }).click()
      await expect(page.getByText('Payroll Result')).toBeVisible({ timeout: 10000 })
      await expect(page.getByText('Net Pay')).toBeVisible()

      const res = await request.get(`${API_URL}/payroll-history/?employee_id=1&year=2026`)
      expect(res.status()).toBe(200)
      const records = await res.json()
      const payroll = records.find(
        (record) => Number(record.period_month) === 11 && Number(record.period_year) === 2026
      )

      expect(payroll).toBeTruthy()
      payrollId = payroll.id
    } finally {
      if (payrollId) {
        const deleteRes = await request.delete(`${API_URL}/payroll-history/${payrollId}/`)
        expect(deleteRes.status()).toBe(204)
      }
    }
  })

  /**
   * BUG #2: Negative salary input — no validation
   *
   * EXPECTED: Form should show validation error for -5000.
   * ACTUAL: Form submits successfully with negative salary.
   */
  test('[BUG #2] form accepts negative override salary without validation error', async ({ page, request }) => {
    let payrollId

    try {
      await page.locator('select').first().selectOption({ label: 'Juan Dela Cruz (regular)' })

      const monthSelect = page.locator('select').nth(1)
      const yearSelect = page.locator('select').nth(2)

      await monthSelect.selectOption({ label: 'November' })
      await yearSelect.selectOption({ label: '2026' })

      const salaryInput = page.locator('input[type="number"]').first()
      await salaryInput.fill('-5000')

      const minAttr = await salaryInput.getAttribute('min')
      expect(minAttr).toBeNull()

      await page.getByRole('button', { name: 'Calculate Payroll' }).click()
      await expect(page.getByText('Payroll Result')).toBeVisible({ timeout: 10000 })

      const basicSalaryCell = page.locator('tr').filter({ hasText: 'Basic Salary' }).locator('td').nth(1)
      await expect(basicSalaryCell).toHaveText('₱-5,000.00')

      const netPay = page.locator('.display-5')
      await expect(netPay).toHaveText('₱-5,000.00')

      const res = await request.get(`${API_URL}/payroll-history/?employee_id=1&year=2026`)
      expect(res.status()).toBe(200)
      const records = await res.json()
      const payroll = records.find(
        (record) => Number(record.period_month) === 11 && Number(record.period_year) === 2026
      )

      expect(payroll).toBeTruthy()
      payrollId = payroll.id
    } finally {
      if (payrollId) {
        const deleteRes = await request.delete(`${API_URL}/payroll-history/${payrollId}/`)
        expect(deleteRes.status()).toBe(204)
      }
    }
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
    await expect(rows).toHaveCount(8, { timeout: 10000 })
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
   * BUG #3 regression: nonexistent employee should return HTTP 404
   *
   * EXPECTED: HTTP 404
   * Current implementation: returns HTTP 200 with an error body.
   */
  test('POST /api/calculate-payroll/ returns 404 for nonexistent employee', async ({ request }) => {
    test.fail()

    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 99999,
        period_month: 1,
        period_year: 2025,
      },
      failOnStatusCode: false,
    })

    expect(res.status()).toBe(404)
    const body = await res.json()
    expect(body).toHaveProperty('error')
  })

  test('treats override_salary 0 as an explicit zero salary', async ({ request }) => {
    let payrollId

    test.fail()

    try {
      const res = await request.post(`${API_URL}/calculate-payroll/`, {
        data: {
          employee_id: 1,
          period_month: 11,
          period_year: 2026,
          override_salary: 0,
        },
      })

      expect(res.status()).toBe(201)
      const body = await res.json()
      payrollId = body.id
      expect(Number(body.basic_salary)).toBe(0)
    } finally {
      if (payrollId) {
        const deleteRes = await request.delete(`${API_URL}/payroll-history/${payrollId}/`)
        expect(deleteRes.status()).toBe(204)
      }
    }
  })

  test('GET /api/employees/99999/ returns 404 (correct behavior)', async ({ request }) => {
    const res = await request.get(`${API_URL}/employees/99999/`, {
      failOnStatusCode: false,
    })
    expect(res.status()).toBe(404)
  })

  test('POST /api/employees/ creates a new employee', async ({ request }) => {
    let employeeId

    try {
      const res = await request.post(`${API_URL}/employees/`, {
        data: {
          first_name: 'Test',
          last_name: 'Candidate',
          email: `qa.test.${Date.now()}@example.com`,
          position: 'QA Engineer',
          department: 'Quality Assurance',
          employment_type: 'regular',
          monthly_salary: '50000.00',
          date_hired: '2024-01-01',
        },
      })
      expect(res.status()).toBe(201)
      const body = await res.json()
      employeeId = body.id
      expect(body.full_name).toBe('Test Candidate')
    } finally {
      if (employeeId) {
        const deleteRes = await request.delete(`${API_URL}/employees/${employeeId}/`)
        expect(deleteRes.status()).toBe(204)
      }
    }
  })

  test('GET /api/payroll-history/ returns 10 records', async ({ request }) => {
    const res = await request.get(`${API_URL}/payroll-history/`)
    expect(res.status()).toBe(200)
    const records = await res.json()
    expect(records.length).toBeGreaterThanOrEqual(10)
  })
})
