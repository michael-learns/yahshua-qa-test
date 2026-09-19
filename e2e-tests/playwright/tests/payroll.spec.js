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

test.describe('Dashboard', () => {
  test('loads and shows API status as Online', async ({ page }) => {
   await page.goto(BASE_URL) // Changed from '/' because the page appeared blank when running the test.
                             // Applied the same change to the other tests.

   await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

    await expect(page.getByText('Online')).toBeVisible()
  })

  test('shows employee count', async ({ page }) => {
    await page.goto(BASE_URL)
    await expect(page.getByText('Active Employees')).toBeVisible()
  })
})

test.describe('Employee List', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/employees`)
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

  // Make sure I am checking the "contractual" value specifically for Ana Garcia.

  const anaRow = page.getByRole('row', {
    name: /Ana Garcia ana\.garcia@company/
  })

  await expect(anaRow.getByText('contractual')).toBeVisible()
  })

  test('can open add employee form', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Employee' }).click()
    await expect(page.getByText('Add New Employee')).toBeVisible()
  })

  // BUG-001: "Dashboard Average Monthly Salary Card Misaligned" is a visual alignment issue, 
  // so I left it as a manual test instead of adding visual regression testing.


})



test.describe('Payroll Calculator', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/calculate`)
  })

  test('shows calculator form', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Payroll Calculator' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Calculate Payroll' })).toBeVisible()
  })

  test('calculates payroll and shows results', async ({ page, request }) => {
    // Select the first employee (Juan Dela Cruz)
    await page.locator('select').first().selectOption({ index: 1 })
    await page.getByRole('button', { name: 'Calculate Payroll' }).click()
    await expect(page.getByText('Payroll Result')).toBeVisible({ timeout: 10000 })
    await expect(page.getByText('Net Pay')).toBeVisible()

     // Clean up the payroll record created by this test
  const historyRes = await request.get(`${API_URL}/payroll-history/`)
  const records = await historyRes.json()
  const testRecord = records.find(
    record => record.employee_id === 1
  )

  if (testRecord) {
    await request.delete(`${API_URL}/payroll-history/${testRecord.id}/`)
  }

  // I noticed that using the calculator also creates a payroll record in Payroll History.
  // Since this test is only checking that the calculation works, I don't want it to
  // leave an extra record behind and affect the other tests.
  // So I clean up the payroll record created by this test.

  })

// BUG 2: Duplicate Email Error Displays Raw JSON
// Check that duplicate email validation is shown properly to the user.

test('[BUG-002] duplicate email displays raw JSON error', async ({ page }) => {
  await page.goto(`${BASE_URL}/employees`)

  await page.getByRole('button', { name: '+ Add Employee' }).click()

  await page.getByRole('textbox').nth(0).fill('Ronald')
  await page.getByRole('textbox').nth(1).fill('Burgos')
  await page.locator('input[type="email"]').fill('juan.delacruz@company.ph')
  await page.getByRole('textbox').nth(3).fill('Engineer')
  await page.getByRole('textbox').nth(4).fill('Engineering')
  await page.getByRole('spinbutton').fill('8000')
  await page.locator('input[type="date"]').fill('2026-09-21')

  await page.getByRole('button', { name: 'Add Employee' }).click()

  await expect(
    page.getByText('{"email":["employee with this')
  ).toBeVisible()
})

  /**
   * BUG #3: Negative salary input — no validation
   * EXPECTED: Form should show validation error for -5000.
   * ACTUAL: Form submits successfully with negative salary.
   */
 test('[BUG #3] form accepts negative override salary without validation error', async ({ page, request }) => {
    await page.locator('select').first().selectOption({ index: 1 })
    const salaryInput = page.locator('input[type="number"]').first()
    await salaryInput.fill('-5000')

    // Check that there is no min attribute preventing negative input
    const minAttr = await salaryInput.getAttribute('min')
    expect(minAttr).toBeNull() // BUG CONFIRMED: min attribute is missing

    // Form submits without client-side error
    await page.getByRole('button', { name: 'Calculate Payroll' }).click()
    await page.waitForTimeout(2000)
    // Candidates: document what happens after submission


    // Find the payroll record created by this test
  const historyRes = await request.get(`${API_URL}/payroll-history/`)
  const records = await historyRes.json()

  const testRecord = records.find(
    record => record.basic_salary === '-5000.00'
  )

  // Clean up test data
  if (testRecord) {
    await request.delete(`${API_URL}/payroll-history/${testRecord.id}/`)
  }
  })


  // BUG-005: Very large salary causes payroll calculation error
test('[BUG-005] very large salary causes calculation error', async ({ page }) => {
  await page.goto(`${BASE_URL}/calculate`)

  await page.getByRole('combobox').first().selectOption('3')
  await page.getByRole('combobox').nth(1).selectOption('4')

  const salaryInput = page.getByRole('spinbutton', {
    name: "Leave blank to use employee's",
  })

  await salaryInput.fill('1000000000')

  await page.getByRole('button', { name: 'Calculate Payroll' }).click()

  await expect(page.getByText('Calculation failed.')).toBeVisible()
})

})

test.describe('Payroll History', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/history`)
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

   // I changed this to check that the first row is visible because
   // toBeGreaterThan(0) is not a valid Playwright locator assertion.
    
   await expect(rows.first()).toBeVisible()            
  })
})

test.describe('Tax Info', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/tax-info`)
  })

  test('shows TRAIN Law tax table', async ({ page }) => {
    await expect(page.getByText('TRAIN Law Income Tax Brackets')).toBeVisible()
  })

  test('shows tax-exempt bracket', async ({ page }) => {
    await expect(page.getByText('₱0 – ₱250,000')).toBeVisible()

    // I used exact matching because "0%" can match other percentage values on the page.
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

 
test('income_tax is zero for annual salary of approximately 250,000', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 7,
        period_year: 2025,
        override_salary: 20833.33,
      },
    })
    expect([200, 201]).toContain(res.status())
    const body = await res.json()
    console.log('Income tax for ~250k annual salary:', body.income_tax)
   
    expect(Number(body.income_tax)).toBe(0)  // Verify ₱250,000 annual income is tax-exempt


    // Clean up test data
    const historyRes = await request.get(`${API_URL}/payroll-history/`)
    const records = await historyRes.json()

    const testRecord = records.find(
      record => record.basic_salary === '20833.33'
)

    if (testRecord) {
      await request.delete(`${API_URL}/payroll-history/${testRecord.id}/`)
}


  })

  /**
   * BUG #4: Wrong HTTP status for missing employee
   *
   * EXPECTED: HTTP 404
   * ACTUAL: HTTP 200
   */
  test('[BUG #4] calculate-payroll returns 200 (not 404) for nonexistent employee', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 99999,
        period_month: 1,
        period_year: 2025,
      },
      failOnStatusCode: false,
    })
    // BUG CONFIRMED: status is 200 instead of 404
    expect(res.status()).toBe(200) // Should be 404 — this passing confirms Bug #4
    const body = await res.json()
    expect(body).toHaveProperty('error')
    console.log('BUG #4: Got status', res.status(), 'expected 404. Body:', body)
  })

  test('GET /api/employees/99999/ returns 404 (correct behavior)', async ({ request }) => {
    const res = await request.get(`${API_URL}/employees/99999/`, {
      failOnStatusCode: false,
    })
    expect(res.status()).toBe(404)
  })

  test('POST /api/employees/ creates a new employee', async ({ request }) => {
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
    expect(body.full_name).toBe('Test Candidate')

     // Clean up test data
  await request.delete(`${API_URL}/employees/${body.id}/`)
  
  })

  test('GET /api/payroll-history/ returns 10 records', async ({ request }) => {
    const res = await request.get(`${API_URL}/payroll-history/`)
    expect(res.status()).toBe(200)
    const records = await res.json()
    expect(records.length).toBeGreaterThanOrEqual(10)
  })


   /**
   * API TEST: Missing employee_id
   *
   * We are checking how the API handles a request when the required
   * employee_id field is not provided.
   *
   * EXPECTED: HTTP 400 because employee_id is required.
   */
  test('calculate-payroll rejects missing employee_id', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        period_month: 1,
        period_year: 2025,
      },
      failOnStatusCode: false,
    })

    expect(res.status()).toBe(400)

    const body = await res.json()
    console.log('Missing employee_id response:', body)
  })


 
   /**
   * API TEST: Invalid employee_id
   *
   * Checks how the API handles a non-numeric employee_id.
   *
   * EXPECTED: HTTP 400
   */
  test('calculate-payroll rejects invalid employee_id', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 'abc',
        period_month: 1,
        period_year: 2025,
      },
      failOnStatusCode: false,
    })

    expect(res.status()).toBe(400)

    const body = await res.json()
    console.log('Invalid employee_id response:', body)
  })


  /**
   * API TEST: Missing period_month
   *
   * Checks how the API handles a payroll request without period_month.
   *
   * EXPECTED: HTTP 400
   */
  test('calculate-payroll rejects missing period_month', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_year: 2025,
      },
      failOnStatusCode: false,
    })

    expect(res.status()).toBe(400)

    const body = await res.json()
    console.log('Missing period_month response:', body)
  })


  /**
   * API TEST: Invalid period_month
   *
   * Checks whether the API rejects a month outside the valid 1-12 range.
   *
   * EXPECTED: HTTP 400
   */
  test('calculate-payroll rejects invalid period_month', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 13,
        period_year: 2025,
      },
      failOnStatusCode: false,
    })

    expect(res.status()).toBe(400)

    const body = await res.json()
    console.log('Invalid period_month response:', body)
  })


  /**
   * API TEST: Missing period_year
   *
   * Checks how the API handles a payroll request without period_year.
   *
   * EXPECTED: HTTP 400
   */
  test('calculate-payroll rejects missing period_year', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 1,
      },
      failOnStatusCode: false,
    })

    expect(res.status()).toBe(400)

    const body = await res.json()
    console.log('Missing period_year response:', body)
  })


  /**
   * API TEST: Invalid period_year
   *
   * Checks how the API handles a non-numeric period_year.
   *
   * EXPECTED: HTTP 400
   */
  test('calculate-payroll rejects invalid period_year', async ({ request }) => {
    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 1,
        period_year: 'abc',
      },
      failOnStatusCode: false,
    })

    expect(res.status()).toBe(400)

    const body = await res.json()
    console.log('Invalid period_year response:', body)
  })


})
