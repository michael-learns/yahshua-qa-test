# API Test Report

Base URL: `http://localhost:8000/api`

## Endpoint coverage

| Endpoint | Methods tested | Coverage | Result |
|---|---|---|---|
| `/health/` | GET | Service status and response body | Pass |
| `/employees/` | GET, POST | List, valid create, duplicate email, negative salary, invalid fields | Pass with BUG-005 |
| `/employees/{id}/` | GET, PUT, DELETE | Detail, update, soft delete, unknown ID | Pass |
| `/calculate-payroll/` | POST | Happy path, persistence, missing fields, invalid periods, salary boundaries, zero/negative override, unknown employee | Pass with BUG-001, BUG-002, BUG-003 |
| `/payroll-history/` | GET | Full list, employee filter, year filter, invalid filter types | Pass with BUG-004 and BUG-006 |
| `/payroll-history/{id}/` | GET, DELETE | Detail, deletion, unknown ID | Pass |
| `/tax-brackets/` | GET | Response schema, bracket count, tax-exempt bracket | Pass |

## Representative responses

### Negative payroll is persisted

```http
POST /api/calculate-payroll/
Content-Type: application/json

{"employee_id":1,"period_month":9,"period_year":2026,"override_salary":-5000}
```

Observed: `201 Created`

```json
{"basic_salary":"-5000.00","total_deductions":"0.00","net_pay":"-5000.00"}
```

### Zero override is ignored

Requesting `"override_salary": 0` returned:

```json
{"basic_salary":"25000.00","income_tax":"625.00","net_pay":"22650.00"}
```

### Unknown employee uses success status

Observed: `200 OK`

```json
{"error":"Employee with id=99999 does not exist."}
```

### Invalid history query is unhandled

`GET /api/payroll-history/?year=abc` returns `500 Internal Server Error` with an HTML Django debug page instead of a controlled JSON validation response.

### Tax boundary verified

An override of `20833.33` returns:

```json
{"basic_salary":"20833.33","income_tax":"0.00"}
```

## Automation strategy

The Playwright suite asserts the desired API contract. Confirmed unresolved defects use `test.fail()` with their defect IDs. This keeps the required behavior explicit, allows the build to complete with only acknowledged failures, and reports an unexpected pass when a defect has been fixed and its annotation should be removed.
