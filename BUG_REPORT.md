# Bug Report

This report documents the defects that are currently confirmed and reproducible from the existing application behavior, Playwright regression tests, and backend validation tests.

The 250,000 annual tax-boundary case is not included as an active defect because the current implementation and test evidence show that the exact boundary check passes and is already covered by the backend unit test `test_exactly_250000_should_be_exempt`.

---

## BUG #2 — Negative override salary accepted

- Title: BUG #2 — Negative override salary accepted
- Severity: Medium

### Steps to Reproduce

1. Open the Payroll Calculator.
2. Select employee `Juan Dela Cruz (regular)`.
3. Set the pay period to November 2026.
4. Enter override salary `-5000`.
5. Click `Calculate Payroll`.

### Expected Result

- The application should reject the negative salary before calculation and persistence.
- A validation error should be shown and no payroll record should be created.

### Actual Result

- The form submits successfully.
- Basic Salary displays `₱-5,000.00`.
- Net Pay displays `₱-5,000.00`.
- The salary input has no `min` attribute to prevent negative values.

### Evidence

- Playwright regression test reproduces the issue in `e2e-tests/playwright/tests/payroll.spec.js`.
- The resulting payroll record was confirmed in the payroll-history API and then cleaned up after the test run.

---

## BUG #3 — Nonexistent employee returns HTTP 200 instead of HTTP 404

- Title: BUG #3 — Nonexistent employee returns HTTP 200 instead of HTTP 404
- Severity: Medium

### Steps to Reproduce (BUG #3)

1. Send `POST /api/calculate-payroll/` with `employee_id: 99999`.
2. Use `period_month: 1` and `period_year: 2025`.

### Expected Result (BUG #3)

- The API should return HTTP 404.
- The response should include an error body indicating the employee does not exist.

### Actual Result (BUG #3)

- The API returns HTTP 200.
- The response body still includes an error message stating the employee does not exist.

### Evidence (BUG #3)

- Confirmed by the Playwright API regression test in `e2e-tests/playwright/tests/payroll.spec.js`.
- Confirmed by the backend test `test_calculate_payroll_missing_employee_should_return_404`.

---

## BUG #4 — Explicit override_salary of 0 is ignored

- Title: BUG #4 — Explicit override_salary of 0 is ignored
- Severity: Medium

### Steps to Reproduce (BUG #4)

1. POST to `/api/calculate-payroll/` for an existing employee.
2. Use `override_salary: 0`.
3. Choose a non-seeded payroll period such as November 2026.

### Expected Result (BUG #4)

- The API should accept the explicit zero override.
- The response should return HTTP 201.
- `basic_salary` should be `0`.

### Actual Result (BUG #4)

- The application falls back to the employee's regular salary instead.
- `basic_salary` is returned as `25000` instead of `0`.

### Evidence (BUG #4)

- Confirmed by the Playwright regression test for the zero-override defect in `e2e-tests/playwright/tests/payroll.spec.js`.
- The created payroll record was confirmed through the payroll-history API and cleaned up afterward.
