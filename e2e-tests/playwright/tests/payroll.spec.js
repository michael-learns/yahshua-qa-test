const { test, expect } = require('@playwright/test')

const API_URL = process.env.API_URL || 'http://localhost:8000/api'

function employeePayload(overrides = {}) {
  const unique = `${Date.now()}-${Math.floor(Math.random() * 100000)}`
  return {
    first_name: 'Automation',
    last_name: 'Candidate',
    email: `qa.${unique}@example.com`,
    position: 'QA Engineer',
    department: 'Quality Assurance',
    employment_type: 'regular',
    monthly_salary: '50000.00',
    date_hired: '2024-01-01',
    ...overrides,
  }
}

async function createEmployee(request, overrides = {}) {
  const response = await request.post(`${API_URL}/employees/`, {
    data: employeePayload(overrides),
  })
  expect(response.status()).toBe(201)
  return response.json()
}

async function deletePayrollRecord(request, id) {
  if (!id) return
  const response = await request.delete(`${API_URL}/payroll-history/${id}/`)
  expect([204, 404]).toContain(response.status())
}

async function deleteEmployee(request, id) {
  if (!id) return
  const response = await request.delete(`${API_URL}/employees/${id}/`)
  expect([204, 404]).toContain(response.status())
}

test.describe('UI smoke and critical journeys', () => {
  test('dashboard renders live system summary', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
    await expect(page.getByText('API Online', { exact: true })).toBeVisible()
    await expect(page.getByText('Active Employees', { exact: true })).toBeVisible()
    await expect(page.getByText('Payroll Records', { exact: true })).toBeVisible()
  })

  test('primary navigation opens every application area', async ({ page }) => {
    await page.goto('/')

    const destinations = [
      ['Employees', /\/employees$/],
      ['Calculator', /\/calculate$/],
      ['History', /\/history$/],
      ['Tax Info', /\/tax-info$/],
      ['Dashboard', /\/$/],
    ]

    for (const [name, expectedUrl] of destinations) {
      await page.getByRole('link', { name, exact: true }).click()
      await expect(page).toHaveURL(expectedUrl)
    }
  })

  test('employee directory displays seeded business data', async ({ page }) => {
    await page.goto('/employees')

    await expect(page.getByRole('heading', { name: 'Employees' })).toBeVisible()
    await expect(page.getByText('Juan Dela Cruz', { exact: true })).toBeVisible()
    await expect(page.getByText('Ana Garcia', { exact: true })).toBeVisible()
    expect(await page.locator('tbody tr').count()).toBeGreaterThanOrEqual(5)
  })

  test('payroll can be calculated and displayed for an active employee', async ({ page, request }) => {
    await page.goto('/calculate')
    const selects = page.locator('select')
    await selects.nth(0).selectOption('1')
    await selects.nth(1).selectOption('11')
    await selects.nth(2).selectOption('2029')
    await page.getByRole('button', { name: 'Calculate Payroll' }).click()

    await expect(page.getByRole('heading', { name: /Payroll Result — Juan Dela Cruz/ })).toBeVisible()
    await expect(page.getByText('Net Pay', { exact: true })).toBeVisible()

    const historyResponse = await request.get(`${API_URL}/payroll-history/?employee_id=1&year=2029`)
    const records = await historyResponse.json()
    const createdRecord = records.find(record => record.period_month === 11)
    await deletePayrollRecord(request, createdRecord?.id)
  })

  test('history filter limits the table to the selected year', async ({ page }) => {
    await page.goto('/history')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await page.locator('select').selectOption('2025')

    const rows = page.locator('tbody tr')
    await expect(rows).toHaveCount(8)
    await expect(rows.first()).toContainText('2025')
  })

  test('tax reference shows all configured contribution sections', async ({ page }) => {
    await page.goto('/tax-info')

    await expect(page.getByText('TRAIN Law Income Tax Brackets (2023)', { exact: true })).toBeVisible()
    await expect(page.getByText('₱0 – ₱250,000', { exact: true })).toBeVisible()
    await expect(page.getByText('0%', { exact: true })).toBeVisible()
    await expect(page.getByText('SSS Contributions', { exact: true })).toBeVisible()
    await expect(page.getByText('PhilHealth', { exact: true })).toBeVisible()
    await expect(page.getByText('Pag-IBIG / HDMF', { exact: true })).toBeVisible()
  })
})

test.describe('API contract and business rules', () => {
  test('health endpoint returns an operational status', async ({ request }) => {
    const response = await request.get(`${API_URL}/health/`)
    expect(response.status()).toBe(200)
    await expect(response).toBeOK()
    expect(await response.json()).toMatchObject({ status: 'ok' })
  })

  test('employee lifecycle supports create, read, update, list, and soft delete', async ({ request }) => {
    const employee = await createEmployee(request)

    const getResponse = await request.get(`${API_URL}/employees/${employee.id}/`)
    expect(getResponse.status()).toBe(200)
    expect((await getResponse.json()).email).toBe(employee.email)

    const updateResponse = await request.put(`${API_URL}/employees/${employee.id}/`, {
      data: { position: 'Senior QA Engineer' },
    })
    expect(updateResponse.status()).toBe(200)
    expect((await updateResponse.json()).position).toBe('Senior QA Engineer')

    await deleteEmployee(request, employee.id)

    const listResponse = await request.get(`${API_URL}/employees/`)
    const activeEmployees = await listResponse.json()
    expect(activeEmployees.some(item => item.id === employee.id)).toBe(false)
  })

  test('duplicate employee email is rejected with a validation response', async ({ request }) => {
    const payload = employeePayload()
    const firstResponse = await request.post(`${API_URL}/employees/`, { data: payload })
    expect(firstResponse.status()).toBe(201)
    const employee = await firstResponse.json()

    const duplicateResponse = await request.post(`${API_URL}/employees/`, { data: payload })
    expect(duplicateResponse.status()).toBe(400)
    expect(await duplicateResponse.json()).toHaveProperty('email')

    await deleteEmployee(request, employee.id)
  })

  test('payroll calculation persists a balanced result in history', async ({ request }) => {
    const employee = await createEmployee(request)
    const calculationResponse = await request.post(`${API_URL}/calculate-payroll/`, {
      data: { employee_id: employee.id, period_month: 1, period_year: 2028 },
    })

    expect(calculationResponse.status()).toBe(201)
    const calculation = await calculationResponse.json()
    expect(Number(calculation.net_pay)).toBe(
      Number(calculation.basic_salary) - Number(calculation.total_deductions),
    )

    const historyResponse = await request.get(
      `${API_URL}/payroll-history/?employee_id=${employee.id}&year=2028`,
    )
    expect(historyResponse.status()).toBe(200)
    const history = await historyResponse.json()
    expect(history).toHaveLength(1)
    expect(history[0].id).toBe(calculation.id)

    await deletePayrollRecord(request, calculation.id)
    await deleteEmployee(request, employee.id)
  })

  test('salary boundaries apply the documented contribution floors and ceilings', async ({ request }) => {
    const employee = await createEmployee(request)
    const cases = [
      {
        month: 2,
        salary: '5000.00',
        expected: { sss_employee: '225.00', philhealth_employee: '250.00', pagibig_employee: '100.00' },
      },
      {
        month: 3,
        salary: '300000.00',
        expected: { sss_employee: '900.00', philhealth_employee: '2500.00', pagibig_employee: '200.00' },
      },
    ]

    for (const testCase of cases) {
      const response = await request.post(`${API_URL}/calculate-payroll/`, {
        data: {
          employee_id: employee.id,
          period_month: testCase.month,
          period_year: 2028,
          override_salary: testCase.salary,
        },
      })
      expect(response.status()).toBe(201)
      const result = await response.json()
      expect(result).toMatchObject(testCase.expected)
      await deletePayrollRecord(request, result.id)
    }

    await deleteEmployee(request, employee.id)
  })

  test('tax-exempt boundary represented by two-decimal monthly salary returns zero tax', async ({ request }) => {
    const employee = await createEmployee(request)
    const response = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: employee.id,
        period_month: 4,
        period_year: 2028,
        override_salary: '20833.33',
      },
    })

    expect(response.status()).toBe(201)
    const result = await response.json()
    expect(result.income_tax).toBe('0.00')

    await deletePayrollRecord(request, result.id)
    await deleteEmployee(request, employee.id)
  })

  test('invalid required fields and period boundaries return HTTP 400', async ({ request }) => {
    const invalidPayloads = [
      {},
      { employee_id: 1, period_month: 0, period_year: 2026 },
      { employee_id: 1, period_month: 13, period_year: 2026 },
      { employee_id: 1, period_month: 1, period_year: 1999 },
      { employee_id: 1, period_month: 1, period_year: 2101 },
    ]

    for (const payload of invalidPayloads) {
      const response = await request.post(`${API_URL}/calculate-payroll/`, { data: payload })
      expect(response.status()).toBe(400)
    }
  })

  test('tax-brackets endpoint exposes all six documented TRAIN brackets', async ({ request }) => {
    const response = await request.get(`${API_URL}/tax-brackets/`)
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.brackets).toHaveLength(6)
    expect(body.brackets[0]).toMatchObject({ min: 0, max: 250000, rate: 0 })
  })
})

test.describe('Confirmed defects — expected failures until fixed', () => {
  test('BUG-001: UI must reject a negative override salary', async ({ page }) => {
    test.fail(true, 'BUG-001: the override field has no non-negative constraint')

    await page.goto('/calculate')
    const salaryInput = page.locator('input[type="number"]')
    await salaryInput.fill('-5000')
    expect(await salaryInput.evaluate(element => element.checkValidity())).toBe(false)
  })

  test('BUG-001: API must reject a negative override salary', async ({ request }) => {
    test.fail(true, 'BUG-001: negative payroll is persisted with negative net pay')

    const response = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 5,
        period_year: 2029,
        override_salary: '-5000.00',
      },
    })
    const body = await response.json()
    await deletePayrollRecord(request, body.id)
    expect(response.status()).toBe(400)
  })

  test('BUG-002: a zero override must not fall back to the stored salary', async ({ request }) => {
    test.fail(true, 'BUG-002: a valid zero override is treated as a falsy missing value')

    const response = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 6,
        period_year: 2029,
        override_salary: '0.00',
      },
    })
    const body = await response.json()
    await deletePayrollRecord(request, body.id)
    expect(body.basic_salary).toBe('0.00')
  })

  test('BUG-003: missing employee must return HTTP 404', async ({ request }) => {
    test.fail(true, 'BUG-003: API currently returns HTTP 200 with an error body')

    const response = await request.post(`${API_URL}/calculate-payroll/`, {
      data: { employee_id: 99999, period_month: 1, period_year: 2026 },
    })
    expect(response.status()).toBe(404)
  })

  test('BUG-004: invalid history filters must return a controlled HTTP 400 response', async ({ request }) => {
    test.fail(true, 'BUG-004: invalid numeric query values cause HTTP 500')

    const response = await request.get(`${API_URL}/payroll-history/?year=abc`)
    expect(response.status()).toBe(400)
    expect(response.headers()['content-type']).toContain('application/json')
  })

  test('BUG-005: employee API must reject a negative monthly salary', async ({ request }) => {
    test.fail(true, 'BUG-005: server-side salary validation is missing')

    const response = await request.post(`${API_URL}/employees/`, {
      data: employeePayload({ monthly_salary: '-1.00' }),
    })
    const body = await response.json()
    if (response.status() === 201) await deleteEmployee(request, body.id)
    expect(response.status()).toBe(400)
  })

  test('BUG-006: seeded history must respect the documented SSS ceiling', async ({ request }) => {
    test.fail(true, 'BUG-006: seeded ₱25,000 payroll record exceeds the ₱900 employee SSS maximum')

    const response = await request.get(`${API_URL}/payroll-history/1/`)
    expect(response.status()).toBe(200)
    const record = await response.json()
    expect(record.sss_employee).toBe('900.00')
    expect(record.sss_employer).toBe('1900.00')
  })

})
