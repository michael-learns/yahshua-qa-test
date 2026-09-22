# Bug Report — PH Payroll Calculator

**Tester:** Destine April Fortaliza

**Environment:** macOS, Chromium, Docker, frontend `localhost:3000`, API `localhost:8000`

**Build:** `7c5f867`

**Execution date:** 22 September 2026

## Summary

| ID | Severity | Area | Title | Status |
|---|---|---|---|---|
| BUG-001 | High | UI / API | Negative salary override is accepted and persisted as negative payroll | Open |
| BUG-002 | High | API / Calculation | Zero salary override is silently replaced by stored employee salary | Open |
| BUG-003 | Medium | API | Payroll calculation returns HTTP 200 for nonexistent employee | Open |
| BUG-004 | High | API / Error handling | Malformed history filters return HTTP 500 and Django debug output | Open |
| BUG-005 | High | API / Employee data | Employee API accepts and persists a negative monthly salary | Open |
| BUG-006 | High | Data integrity | Seeded payroll history exceeds documented SSS contribution ceiling | Open |

---

## BUG-001 — Negative salary override is accepted and persisted as negative payroll

**Severity:** High

**Area:** Payroll Calculator UI and `POST /api/calculate-payroll/`

### Preconditions

- Employee `Juan Dela Cruz` is active.
- Application and API are running.

### Steps to reproduce

1. Open `/calculate`.
2. Select `Juan Dela Cruz`.
3. Enter `-5000` in **Override Salary**.
4. Click **Calculate Payroll**.

API equivalent:

```json
{"employee_id":1,"period_month":9,"period_year":2026,"override_salary":-5000}
```

### Expected result

The UI blocks submission and the API returns HTTP 400 with a clear salary validation error. No history record is created.

### Actual result

The UI renders a payroll result and the API returns HTTP 201. A record is persisted with `basic_salary: -5000.00` and `net_pay: -5000.00`.

### Evidence

```text
Basic Salary  ₱-5,000.00
Net Pay       ₱-5,000.00
```

```json
{"basic_salary":"-5000.00","total_deductions":"0.00","net_pay":"-5000.00"}
```

### Impact

Invalid payroll can be presented to the user and permanently stored, affecting history and downstream reporting.

---

## BUG-002 — Zero salary override is silently replaced by stored employee salary

**Severity:** High

**Area:** `POST /api/calculate-payroll/`

### Steps to reproduce

1. Submit a payroll request for employee `1` with a valid period.
2. Set `override_salary` to `0` or `0.00`.
3. Inspect the response and history record.

```json
{"employee_id":1,"period_month":10,"period_year":2026,"override_salary":0}
```

### Expected result

Because zero salary is allowed elsewhere in the product, the calculation uses `0.00` and returns zero contributions and net pay.

### Actual result

The response uses the employee's stored salary of `25000.00`, producing deductions and net pay for ₱25,000.

### Evidence

```json
{"basic_salary":"25000.00","income_tax":"625.00","total_deductions":"2350.00","net_pay":"22650.00"}
```

### Impact

A valid zero override produces a materially incorrect payroll amount without warning, creating a silent financial-data error.

---

## BUG-003 — Payroll calculation returns HTTP 200 for nonexistent employee

**Severity:** Medium

**Area:** `POST /api/calculate-payroll/`

### Steps to reproduce

1. Submit a valid payroll payload using `employee_id: 99999`.
2. Inspect the HTTP status and body.

### Expected result

HTTP 404 Not Found with a JSON error body.

### Actual result

HTTP 200 OK with an error body.

### Evidence

```http
HTTP/1.1 200 OK

{"error":"Employee with id=99999 does not exist."}
```

### Impact

API consumers may interpret the request as successful, skip error handling, or record misleading success metrics.

---

## BUG-004 — Malformed history filters return HTTP 500 and Django debug output

**Severity:** High

**Area:** `GET /api/payroll-history/`

### Steps to reproduce

1. Request `/api/payroll-history/?year=abc`.
2. Repeat with `/api/payroll-history/?employee_id=abc`.
3. Inspect the status and content type.

### Expected result

HTTP 400 with a controlled JSON error explaining that the filter must be numeric.

### Actual result

Both requests return HTTP 500 with an HTML Django debug page and stack/context information.

### Evidence

```text
HTTP/1.1 500 Internal Server Error
Content-Type: text/html; charset=utf-8
ValueError: Field 'period_year' expected a number but got 'abc'.
```

### Impact

Malformed client input becomes a server failure. With debug enabled, the response also discloses internal framework, path, configuration, and traceback details.

---

## BUG-005 — Employee API accepts and persists a negative monthly salary

**Severity:** High

**Area:** `POST /api/employees/`

### Steps to reproduce

1. Create an employee through the API.
2. Set `monthly_salary` to `-1.00`.
3. Inspect the response and employee list.

### Expected result

HTTP 400 with a field-level validation error; no employee is created.

### Actual result

HTTP 201 and an active employee is created with `monthly_salary: -1.00`.

### Evidence

```json
{"full_name":"Negative Salary","monthly_salary":"-1.00","is_active":true}
```

### Impact

The UI's `min=0` control can be bypassed through the API, allowing invalid master data that can later produce invalid payroll.

---

## BUG-006 — Seeded payroll history exceeds documented SSS contribution ceiling

**Severity:** High

**Area:** Payroll history data

### Steps to reproduce

1. Request `/api/payroll-history/1/`.
2. Note the employee salary and SSS contributions.
3. Compare them with the supplied rule: employee share is capped at approximately ₱900 and employer share at ₱1,900 using the ₱20,000 MSC ceiling.

### Expected result

For a ₱25,000 monthly salary, `sss_employee` is `900.00` and `sss_employer` is `1900.00`.

### Actual result

The record contains `sss_employee: 1125.00` and `sss_employer: 2375.00`.

### Evidence

```json
{"employee_name":"Juan Dela Cruz","basic_salary":"25000.00","sss_employee":"1125.00","sss_employer":"2375.00"}
```

### Impact

Historical payroll data contradicts the product's own reference rules and the live calculator, reducing trust in totals, deductions, and reports.

---

## Observation not filed as a defect

The starter suite labels the ₱250,000 annual tax boundary as a known bug. It was not reproducible. Both the API-representable boundary (`20833.33` monthly) and the direct annual calculation return zero tax. Reporting it as confirmed would be a false positive, so it remains a passing regression check instead.
