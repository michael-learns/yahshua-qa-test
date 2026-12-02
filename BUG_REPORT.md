# Bug Report — PH Payroll Calculator

## 1. Testing Overview

| Field | Details |
|---|---|
| Application | PH Payroll Calculator |
| Tested by | Joshua Balista |
| Position Applied For | System Quality Assurance Analyst |
| Testing Date | December 2, 2026 |
| Environment | macOS, Docker, Chromium |
| Frontend | Vue.js |
| Backend | Django REST Framework |
| Testing Tools | Playwright, curl, Browser DevTools, Python |
| Testing Approach | Manual Exploratory, API, Automated, Boundary Value, and Negative Testing |

## 2. Executive Summary

The PH Payroll Calculator was evaluated through manual exploratory testing, API testing, automated testing, and source code review.

Four functional and API defects were confirmed, including two additional defects beyond those documented in the application source code.

A total of 32 Playwright automated tests were executed successfully, including nine additional test cases. Defect-reproduction tests intentionally verify observed incorrect behavior.

## 3. Defect Summary

| Bug ID | Title | Severity | Status |
|---|---|---|---|
| BUG-01 | Incorrect income tax threshold calculation | N/A | Not Reproducible |
| BUG-02 | Negative salary accepted without validation | High | Confirmed |
| BUG-03 | HTTP 200 returned for nonexistent employee | Medium | Confirmed |
| BUG-04 | Zero salary override silently ignored | High | Confirmed |
| BUG-05 | Invalid payroll history filters cause HTTP 500 | Medium | Confirmed |

## 4. Detailed Bug Reports

### BUG-02 — Negative Salary Accepted Without Validation

**Severity:** High

**Priority:** High

**Status:** Confirmed

**Affected Module:** Payroll Calculator

**Affected Endpoint:** POST /api/calculate-payroll/

**Precondition:** At least one active employee exists.

**Steps to Reproduce:**

1. Open the PH Payroll Calculator.
2. Navigate to the Payroll Calculator module.
3. Select an active employee.
4. Select a payroll month and year.
5. Enter -5000 in the override salary field.
6. Click Calculate Payroll.
7. Observe the calculated basic salary and net pay.

**Expected Result:**

The application should reject negative salary values and display an appropriate validation error. No invalid payroll record should be created.

**Actual Result:**

The application accepts the negative salary and generates a payroll record with a negative basic salary and net pay of -₱5,000.00.

**Evidence:**

![Negative salary accepted](evidence/BUG-02-negative-salary.png)

Automated test response excerpt:

```json
{
  "employee_id": 1,
  "employee_name": "Juan Dela Cruz",
  "basic_salary": "-5000.00",
  "income_tax": "0.00",
  "total_deductions": "0.00",
  "net_pay": "-5000.00"
}
```

**Impact:**

Invalid payroll records can be stored in the database, compromising financial accuracy and payroll data integrity.

**Technical Finding:**

The salary input does not enforce a minimum value, and the backend override salary serializer does not define a minimum salary validation rule.

**Recommendation:**

Implement frontend and backend salary validation to prevent negative salary values from being processed or stored.

---

### BUG-03 — HTTP 200 Returned for Nonexistent Employee

**Severity:** Medium

**Priority:** Medium

**Status:** Confirmed

**Affected Module:** Payroll Calculation API

**Affected Endpoint:** POST /api/calculate-payroll/

**Steps to Reproduce:**

1. Send a POST request to `/api/calculate-payroll/`.
2. Provide the following request payload:

```json
{
  "employee_id": 99999,
  "period_month": 1,
  "period_year": 2025
}
```

3. Observe the HTTP response status and response body.

**Expected Result:**

The API should return HTTP 404 Not Found because the specified employee does not exist.

**Actual Result:**

The API returns HTTP 200 OK despite providing an error response.

**Evidence:**

HTTP status: 200 OK

```json
{
  "error": "Employee with id=99999 does not exist."
}
```

**Impact:**

Client applications may incorrectly interpret unsuccessful payroll requests as successful operations, resulting in unreliable error handling and integrations.

**Technical Finding:**

The `calculate_payroll` view returns `HTTP_200_OK` when handling the `Employee.DoesNotExist` exception.

**Recommendation:**

Return HTTP 404 Not Found when the requested employee does not exist.

---

### BUG-04 — Zero Salary Override Silently Ignored

**Severity:** High

**Priority:** High

**Status:** Confirmed

**Discovery:** Additional defect

**Affected Module:** Payroll Calculator

**Affected Endpoint:** POST /api/calculate-payroll/

**Precondition:** Select an employee with a registered salary greater than zero.

**Steps to Reproduce:**

1. Open the Payroll Calculator module.
2. Select an active employee.
3. Select a payroll month and year.
4. Enter 0 in the override salary field.
5. Click Calculate Payroll.
6. Observe the resulting basic salary and net pay.

**Expected Result:**

The application should either honor the explicitly entered zero salary or reject it with an appropriate validation message, depending on the applicable business rules.

**Actual Result:**

The application silently ignores the zero salary override and uses the employee's registered monthly salary instead.

**Evidence:**

![Zero salary override ignored](evidence/BUG-04-zero-salary-override.png)

Automated test evidence:

```json
{
  "requested_salary": 0,
  "registered_salary": "25000.00",
  "actual_salary": "25000.00",
  "net_pay": "22650.00"
}
```

**Impact:**

An explicitly entered salary may be replaced without notifying the user, potentially resulting in incorrect payroll calculations and unintended payments.

**Technical Finding:**

The following expression in `views.py` treats zero as a falsy value:

```python
basic_salary = data.get('override_salary') or employee.monthly_salary
```

Consequently, the registered salary is used instead of the submitted zero value.

**Recommendation:**

Explicitly distinguish a missing or null salary override from a zero salary value. Apply the appropriate salary validation based on confirmed business requirements.

---

### BUG-05 — Invalid Payroll History Filters Cause HTTP 500

**Severity:** Medium

**Priority:** Medium

**Status:** Confirmed

**Discovery:** Additional defect

**Affected Module:** Payroll History API

**Affected Endpoint:** GET /api/payroll-history/

**Steps to Reproduce:**

1. Send a GET request to `/api/payroll-history/?year=abc`.
2. Observe the HTTP response status.
3. Send another GET request to `/api/payroll-history/?employee_id=abc`.
4. Observe the HTTP response status.

**Expected Result:**

The API should validate the query parameters and return HTTP 400 Bad Request with an appropriate validation message.

**Actual Result:**

Both requests return HTTP 500 Internal Server Error.

**Evidence:**

| Request | Expected Status | Actual Status |
|---|---|---|
| GET /api/payroll-history/?year=abc | 400 | 500 |
| GET /api/payroll-history/?employee_id=abc | 400 | 500 |

Both scenarios were reproduced using curl and Playwright automated API tests.

**Impact:**

Invalid query parameters cause unhandled server-side errors, reducing API reliability and preventing proper client-side error handling.

**Technical Finding:**

The payroll history view passes query parameters directly into Django database filters without validating their data types.

**Recommendation:**

Validate employee ID and year query parameters before executing database queries. Return HTTP 400 for invalid values.

## 5. Non-Reproducible Defect

### BUG-01 — Incorrect Income Tax Threshold Calculation

**Status:** Not Reproducible

**Affected Module:** Income Tax Calculator

The source code identifies a potential defect involving the use of the greater-than-or-equal-to operator at the ₱250,000 annual income threshold.

Direct boundary value testing was performed against the `calculate_annual_income_tax()` function inside the Docker backend environment.

| Annual Income | Expected Tax | Actual Tax | Result |
|---|---|---|---|
| ₱249,999.00 | ₱0.00 | ₱0.00 | PASS |
| ₱250,000.00 | ₱0.00 | ₱0.00 | PASS |
| ₱250,001.00 | ₱0.15 | ₱0.15 | PASS |

Although the condition includes exactly ₱250,000, the calculated excess income is zero, resulting in zero tax.

**Conclusion:**

The documented defect could not be reproduced under the tested boundary conditions. It is therefore excluded from the confirmed defect count.

## 6. Additional Observation

### Future-Dated Payroll Calculations

The application permits payroll calculations for future periods, including December 2029.

The backend explicitly accepts payroll years between 2000 and 2100. Since the assessment requirements do not prohibit future-dated payroll calculations, this behavior is not classified as a confirmed defect.

**Recommendation:**

Clarify whether future payroll periods should be supported for planning purposes or restricted according to operational business requirements.

## 7. Testing Results

| Metric | Result |
|---|---|
| Total Playwright Tests | 32 |
| Passed | 32 |
| Failed | 0 |
| Additional Automated Tests | 9 |
| Confirmed Defects | 4 |
| Newly Discovered Defects | 2 |
| Non-Reproducible Defects | 1 |
| Tax Boundary Scenarios Passed | 3/3 |
| Contribution Calculation Scenarios Passed | 7/7 |

Passing defect-reproduction tests indicate that the reported incorrect behavior was successfully reproduced, not that the defects have been resolved.

## 8. Conclusion

The application successfully performs several core payroll calculations according to the assessment's reference formulas. However, improvements are necessary in salary input validation, API error handling, and payroll data integrity.

The confirmed defects should be addressed according to their severity and priority, followed by regression testing to verify that the issues have been resolved without introducing new defects.

The application source code was not modified to resolve the identified defects.

Calculation verification was based on the payroll rules provided in the assessment instructions and does not constitute independent statutory compliance certification.