# QA Bug Report — YAHSHUA Payroll Calculator

**Tester:** James Francis H. Paraon Jr.  
**Date:** September 19, 2026
## Overview

This document summarizes the confirmed bugs identified during functional, payroll, UI, and API testing of the YAHSHUA application.

**Total confirmed bugs: 5**

---

## BUG-001 — Dashboard Average Monthly Salary Card Misaligned

**Area:** Dashboard  
**Type:** UI / Layout  
**Severity:** Low

### Description
The **Average Monthly Salary** card is not aligned consistently with the other dashboard statistic cards. The salary value/content appears positioned differently from the surrounding cards.

### Precondition
- User is logged in.
- Dashboard contains employee salary statistics.

### Steps to Reproduce
1. Navigate to the Dashboard.
2. Locate the **Average Monthly Salary** card.
3. Compare its content alignment with the other statistic cards.

### Expected Result
The Average Monthly Salary card content should be aligned consistently with the other dashboard statistic cards.

### Actual Result
The Average Monthly Salary card content is misaligned compared with the other cards.

### Impact
Creates an inconsistent dashboard layout.

### Screenshot

<img src="./screenshots/bug-001.png" alt="Dashboard average monthly salary card misaligned" width="800">

---

## BUG-002 — Duplicate Email Error Displays Raw JSON

**Area:** Employee Form  
**Type:** UI / Validation  
**Severity:** Low

### Description
When creating an employee using an email address that already exists, the application displays the backend validation response as raw JSON instead of a user-friendly error message.

### Precondition
- An employee already exists with the email address being used.

### Steps to Reproduce
1. Navigate to the Employee Form.
2. Enter an email address that is already registered.
3. Fill in the other required fields.
4. Submit the form.

### Expected Result
A clear, user-friendly validation message should indicate that the email address is already in use.

### Actual Result
The application displays the validation response as raw JSON, such as:

```text

"email":["employee with this email already exists."]

```


### Screenshot

<img src="./screenshots/bug-002.png" alt="Duplicate email validation error" width="800">




### API Observation
The duplicate-email request returned **400 Bad Request**, which is appropriate for invalid input. The issue is the way the validation error is displayed in the UI, not the HTTP status code.

### Impact
The error is difficult for users to understand and exposes backend response formatting.

---

## BUG-003 — Negative Salary Accepted in Payroll

**Area:** Payroll Calculator

**Type:** Validation / Calculation  

**Severity:** Medium

### Description
The payroll form accepts a negative salary value. The resulting **Basic Salary** and **Net Pay** are displayed as negative amounts.

### Precondition
- An employee is available for payroll generation.

### Steps to Reproduce
1. Navigate to Calculator.
2. Select an employee.
3. Enter a negative salary, such as **-₱10,000**, in Override Salary.
4. Calculate the payroll.
5. Review the payroll results.

### Expected Result
Negative salary values should be rejected with a clear validation message, and payroll should not be generated using a negative salary.

### Actual Result
The negative salary is accepted. Basic Salary and Net Pay are displayed as negative values.

### Impact
Allows invalid salary data to be processed and can result in invalid payroll records.

### Screenshot

<img src="./screenshots/bug-003.png" alt="Negative salary accepted in payroll" width="800">

---

## BUG-004 — Calculate Payroll Returns HTTP 200 for Nonexistent Employee

**Area:** API / Payroll Calculator

**Type:** API / HTTP Status

**Severity:** Medium

### Description

The calculate-payroll API returns HTTP 200 OK when a nonexistent employee ID is provided instead of returning HTTP 404 Not Found.

### Precondition

- The payroll API is available.

### Steps to Reproduce

1. Send a POST request to /api/calculate-payroll/.

2. Use a nonexistent employee ID, such as 99999.

3. Include valid period_month and period_year values.

4. Observe the HTTP response status.

### Expected Result

The API should return HTTP 404 Not Found because the specified employee does not exist.

### Actual Result

The API returns HTTP 200 OK with an error message indicating that the employee does not exist.

### API Response

```json

{
"error": "Employee with id=99999 does not exist."
}

```

---

### Impact

Returning HTTP 200 for a nonexistent employee can make the request appear successful to API clients even though the requested employee was not found.

## BUG-005 — Very Large Salary Causes Payroll Calculation Error

**Area:** Payroll Calculator

**Type:** Validation / Calculation

**Severity:** Medium

### Description

Entering a very large salary value causes a calculation error when generating payroll.

### Precondition

- An employee is available for payroll generation.

### Steps to Reproduce

1. Navigate to Calculator.

2. Select an employee.

3. Enter **₱1,000,000,000** as the Override Salary.

4. Calculate the payroll.

5. Observe the result.

### Expected Result

The application should either process the value correctly or reject it with a clear validation message.

### Actual Result

The payroll calculation fails when a very large salary value is entered.

### Impact

Prevents payroll generation for the entered salary value and does not provide a clear explanation to the user.

### Screenshot

<img src="./screenshots/bug-004.png" alt="Very large salary causes payroll calculation error" width="800">



---

# API Testing Findings

The API testing requirement included:

- `/api/employees/`
- `/api/calculate-payroll/`
- `/api/payroll-history/`
- `/api/tax-brackets/`

Observed API responses:

| Operation | Method | Status | Result |
|---|---|---:|---|
| Get tax brackets | GET | 200 OK | Pass |
| Update existing employee | PUT | 200 OK | Pass |
| Delete employee | DELETE | 204 No Content | Pass |
| Duplicate employee email | POST/Update | 400 Bad Request | Pass |


### Additional Invalid/Missing Data Tests

Additional API tests were performed against the `calculate-payroll` endpoint to verify handling of missing and invalid request data:

- Missing `employee_id` → expected 400 Bad Request
- Invalid `employee_id` (`"abc"`) → expected 400 Bad Request
- Missing `period_month` → expected 400 Bad Request
- Invalid `period_month` (`13`) → expected 400 Bad Request
- Missing `period_year` → expected 400 Bad Request
- Invalid `period_year` (`"abc"`) → expected 400 Bad Request

These tests were used to verify that the API validates required fields and rejects invalid input values.

### API Status-Code Assessment

Most of the tested API responses returned appropriate HTTP status codes.

The **400 Bad Request** response for a duplicate email is appropriate because the submitted data violates email uniqueness validation.

The **204 No Content** response after a successful DELETE is appropriate.

The **200 OK** response for a successful PUT update and GET request is appropriate.

However, the `calculate-payroll` endpoint returns **200 OK** when a nonexistent employee ID is provided. The response contains an error indicating that the employee does not exist. This should return **404 Not Found** instead and is documented as **BUG-004**.

---

# Payroll Calculation Testing

Multiple salary boundary and representative income-tax values were tested.

The tested income-tax calculations matched the supplied TRAIN Law tax table, including values around:

- ₱250,000 annual threshold
- ₱400,000 annual threshold
- ₱800,000 annual threshold
- ₱2,000,000 annual threshold
- ₱8,000,000 annual threshold

Representative tests such as:

- ₱100,000/month → **₱16,875.00 monthly tax**
- ₱200,000/month → **₱43,541.67 monthly tax**
- ₱700,000/month → **₱195,208.33 monthly tax**

matched the expected calculations.

**No confirmed income-tax calculation bug was identified.**

---

# Summary of Confirmed Bugs

| ID | Area | Issue | Severity |
|---|---|---|---|
| BUG-001 | Dashboard | Average Monthly Salary card is misaligned | Low |
| BUG-002 | Employee Form | Duplicate email error displays raw JSON | Low |
| BUG-003 | Payroll | Negative salary is accepted and produces negative Basic Salary/Net Pay | Medium |
| BUG-004 | API / Payroll | Calculate Payroll returns HTTP 200 for a nonexistent employee | Medium |
| BUG-005 | Payroll | Very large salary causes calculation error | Medium |

## Overall Result

**5 confirmed bugs identified.**

No confirmed bugs were identified in the tested income-tax calculations.

One confirmed API HTTP status-code bug was identified: the calculate-payroll endpoint returns HTTP 200 OK instead of HTTP 404 Not Found when a nonexistent employee is requested.
