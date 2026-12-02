const { test, expect } = require('@playwright/test')

const API_URL = 'http://localhost:8000/api'

test.describe('Payroll Calculation and Data Integrity', () => {

  test('[BUG #4] zero salary override is silently ignored', async ({ request }) => {
    const employeeRes = await request.get(`${API_URL}/employees/1/`)
    expect(employeeRes.status()).toBe(200)

    const employee = await employeeRes.json()

    const res = await request.post(`${API_URL}/calculate-payroll/`, {
      data: {
        employee_id: 1,
        period_month: 1,
        period_year: 2099,
        override_salary: 0,
      },
    })

    expect(res.status()).toBe(201)

    const body = await res.json()

    try {
      expect(Number(body.basic_salary)).toBe(
        Number(employee.monthly_salary)
      )

      expect(Number(body.basic_salary)).not.toBe(0)

      console.log('BUG #4: Zero salary override ignored:', {
        requested_salary: 0,
        registered_salary: employee.monthly_salary,
        actual_salary: body.basic_salary,
        net_pay: body.net_pay,
      })
    } finally {
      const deleteRes = await request.delete(
        `${API_URL}/payroll-history/${body.id}/`
      )

      expect(deleteRes.status()).toBe(204)
    }
  })

})

test('calculates deductions and net pay for a 50000 salary', async ({ request }) => {
  const res = await request.post(`${API_URL}/calculate-payroll/`, {
    data: {
      employee_id: 1,
      period_month: 2,
      period_year: 2099,
      override_salary: 50000,
    },
  })

  expect(res.status()).toBe(201)

  const body = await res.json()

  try {
    expect(Number(body.basic_salary)).toBe(50000)
    expect(Number(body.sss_employee)).toBe(900)
    expect(Number(body.philhealth_employee)).toBe(1250)
    expect(Number(body.pagibig_employee)).toBe(200)
    expect(Number(body.income_tax)).toBe(5208.33)
    expect(Number(body.total_deductions)).toBe(7558.33)
    expect(Number(body.net_pay)).toBe(42441.67)

    console.log('Payroll calculation verified:', {
      basic_salary: body.basic_salary,
      total_deductions: body.total_deductions,
      net_pay: body.net_pay,
    })
  } finally {
    const deleteRes = await request.delete(
      `${API_URL}/payroll-history/${body.id}/`
    )

    expect(deleteRes.status()).toBe(204)
  }
})