# QA Test Plan — PH Payroll Calculator

**Prepared by:** Destine April Fortaliza

**Test date:** 22 September 2026

**Timebox:** 4 hours

**Build:** `7c5f867` (`main`)

**Environment:** macOS, Chromium, Docker Desktop, Vue 3 frontend, Django REST API

## Objective

Evaluate whether the application can maintain accurate employee and payroll records, enforce the supplied Philippine payroll rules, reject invalid input, and expose predictable REST behavior.

## Scope and priorities

1. **Payroll accuracy and data integrity** — salary overrides, contribution floors/ceilings, deductions, net pay, and persisted history.
2. **Input validation** — negative, zero, missing, malformed, and out-of-range values at both UI and API layers.
3. **REST behavior** — status codes, response formats, CRUD lifecycle, filtering, and missing resources.
4. **Critical user journeys** — dashboard, employee directory, payroll calculation, history, tax reference, and navigation.
5. **Regression coverage** — stable Playwright checks for core UI and API behavior.

Authentication, authorization, production infrastructure, load testing, and verification against payroll rules outside the assessment's supplied reference are out of scope.

## Test design

- Equivalence partitions: valid positive salary, zero, and negative salary.
- Boundary values: contribution floors/ceilings, month `0/1/12/13`, year `1999/2000/2100/2101`, and the tax-exempt boundary.
- State transitions: employee create/update/delete and payroll create/history/delete.
- Negative API testing: missing resources, missing fields, duplicate data, and malformed filter values.
- Data consistency: displayed payroll figures versus the supplied rules and persisted records.

## Manual execution summary

| ID | Area | Scenario | Expected | Result |
|---|---|---|---|---|
| UI-01 | Dashboard | Load dashboard with API available | Summary cards and `API Online` display | Pass |
| UI-02 | Navigation | Open all primary routes | Correct route and page render | Pass |
| UI-03 | Employees | View seeded employees | Active employees render in table | Pass |
| UI-04 | Employees | Open/cancel add employee form | Form opens and closes without mutation | Pass |
| UI-05 | Calculator | Calculate seeded employee payroll | Result and net pay render | Pass |
| UI-06 | Calculator | Submit `-5000` override | Validation prevents submission | **Fail — BUG-001** |
| UI-07 | History | Filter by 2025 | Only 2025 records display | Pass |
| UI-08 | Tax Info | Review tax/contribution references | Six brackets and three contribution sections display | Pass |
| API-01 | Employees | List active employees | HTTP 200 JSON array | Pass |
| API-02 | Employees | Valid create/read/update/delete lifecycle | Correct 201/200/204 responses | Pass |
| API-03 | Employees | Duplicate email | HTTP 400 with field error | Pass |
| API-04 | Employees | Create employee with salary `-1` | HTTP 400 | **Fail — BUG-005** |
| API-05 | Payroll | Valid calculation | HTTP 201, balanced net pay, history persisted | Pass |
| API-06 | Payroll | Missing required fields | HTTP 400 | Pass |
| API-07 | Payroll | Months `0` and `13` | HTTP 400 | Pass |
| API-08 | Payroll | Years `1999` and `2101` | HTTP 400 | Pass |
| API-09 | Payroll | Negative override | HTTP 400 and no record | **Fail — BUG-001** |
| API-10 | Payroll | Zero override | Calculation uses `0.00` | **Fail — BUG-002** |
| API-11 | Payroll | Unknown employee | HTTP 404 | **Fail — BUG-003** |
| API-12 | Payroll | Salary below PhilHealth floor | Employee contribution is ₱250 | Pass |
| API-13 | Payroll | Salary above contribution ceilings | SSS ₱900, PhilHealth ₱2,500, Pag-IBIG ₱200 | Pass |
| API-14 | Payroll | ₱20,833.33 monthly tax boundary | Income tax is ₱0.00 | Pass |
| API-15 | History | Valid employee/year filters | HTTP 200 filtered array | Pass |
| API-16 | History | `year=abc` | Controlled HTTP 400 JSON error | **Fail — BUG-004** |
| API-17 | History | `employee_id=abc` | Controlled HTTP 400 JSON error | **Fail — BUG-004** |
| API-18 | History | Review seeded ₱25,000 payroll | SSS stays within ₱900/₱1,900 ceilings | **Fail — BUG-006** |
| API-19 | Tax Info | Fetch tax brackets | HTTP 200 with six brackets | Pass |
| API-20 | Health | Fetch health endpoint | HTTP 200 with `status=ok` | Pass |

## Risk assessment

- **Highest risk:** invalid salaries and inaccurate persisted deductions can directly corrupt payroll amounts.
- **High risk:** unhandled filter input produces server errors and, in debug mode, exposes internal diagnostic information.
- **Medium risk:** incorrect REST status codes may cause clients to treat failed calculations as successful.

## Exit criteria

- All requested endpoint groups exercised.
- Critical happy paths verified.
- Boundary and invalid-data cases executed.
- Each confirmed defect is reproducible and linked to an automated expected-failure check.
- Passing regression checks complete without unexpected failures.

## Test note: tax boundary false positive

The starter comments identify exactly ₱250,000 annual income as a defect. Execution did not reproduce it: ₱20,833.33 monthly (₱249,999.96 annually) returned `income_tax: 0.00`, and the direct calculation at ₱250,000 also evaluates to zero because the excess is zero. It is therefore not included as a confirmed defect. The automated suite preserves the boundary as a passing regression test.
