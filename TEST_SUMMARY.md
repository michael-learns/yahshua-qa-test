# Test Summary — PH Payroll Calculator

## 1. Project Overview

| Field | Details |
|---|---|
| Application | PH Payroll Calculator |
| QA Analyst | Joshua Balista |
| Assessment | System Quality Assurance Analyst Operational Test |
| Company | YAHSHUA Outsourcing Worldwide, Inc. |
| Testing Date | December 2, 2026 |
| Branch | qa-operational-test |

## 2. Testing Objectives

- Verify the functionality of the application's core payroll modules.
- Validate API endpoints, response data, and HTTP status codes.
- Identify defects through manual exploratory and automated testing.
- Verify payroll calculations against the assessment's reference formulas.
- Develop maintainable automated tests covering happy paths and edge cases.
- Document confirmed defects with reproducible steps and supporting evidence.

## 3. Testing Environment

| Component | Details |
|---|---|
| Operating System | macOS |
| Browser | Chromium |
| Frontend | Vue.js |
| Backend | Django REST Framework |
| Database | SQLite |
| Containerization | Docker and Docker Compose |
| Automation Framework | Playwright |
| Programming Languages | JavaScript and Python |
| API Testing Tool | curl and Playwright APIRequestContext |
| Version Control | Git and GitHub |
| Frontend URL | http://localhost:3000 |
| Backend URL | http://localhost:8000/api |

## 4. Testing Methodology

### Manual Exploratory Testing

Manual exploratory testing was conducted to evaluate application functionality, user interface behavior, input validation, and unexpected user scenarios.

### API Testing

API endpoints were tested using curl and Playwright to verify response status codes, response bodies, input validation, and data integrity.

### Automated Testing

Playwright was used for browser-based end-to-end testing and automated API testing. Existing starter tests were reviewed and improved, and nine additional test cases were implemented.

### Boundary Value Analysis

Values immediately below, at, and above relevant boundaries were evaluated, including income tax thresholds, payroll periods, salary values, and contribution limits.

### Negative Testing

Invalid and missing inputs were submitted to evaluate the application's validation and error-handling behavior.

### Source Code Review

Backend serializers, views, and calculation modules were reviewed to investigate potential defects and understand application behavior.

## 5. Manual Exploratory Testing Coverage

| Module | Scenarios Evaluated |
|---|---|
| Dashboard | Page loading, API status, employee statistics |
| Employee List | Employee information and employee creation form |
| Payroll Calculator | Default salary, salary override, negative salary, zero salary, missing employee selection, future payroll periods |
| Payroll History | Record display and filtering |
| Tax Information | Income tax brackets and statutory contribution information |

### Confirmed Manual Testing Findings

| Scenario | Result |
|---|---|
| Negative salary override | FAIL — BUG-02 |
| Zero salary override | FAIL — BUG-04 |
| Future-dated payroll calculation | Accepted — Business rule clarification |

## 6. API Testing Coverage

| Method | Endpoint | Coverage |
|---|---|---|
| GET | /api/health/ | API availability and response status |
| GET | /api/employees/ | Employee records and response data |
| GET | /api/employees/{id}/ | Existing and nonexistent employees |
| POST | /api/employees/ | Employee creation |
| DELETE | /api/employees/{id}/ | Test employee cleanup |
| POST | /api/calculate-payroll/ | Payroll calculation, salary overrides, invalid periods, missing employee ID, nonexistent employee |
| GET | /api/payroll-history/ | Record retrieval and invalid filter parameters |
| DELETE | /api/payroll-history/{id}/ | Test payroll record cleanup |
| GET | /api/tax-brackets/ | Tax bracket response structure |

### API Validation Results

| Scenario | Expected | Actual | Result |
|---|---|---|---|
| Payroll month: 0 | HTTP 400 | HTTP 400 | PASS |
| Payroll month: 13 | HTTP 400 | HTTP 400 | PASS |
| Payroll year: 1999 | HTTP 400 | HTTP 400 | PASS |
| Payroll year: 2101 | HTTP 400 | HTTP 400 | PASS |
| Missing employee ID | HTTP 400 | HTTP 400 | PASS |
| Nonexistent employee during payroll calculation | HTTP 404 | HTTP 200 | FAIL |
| Invalid payroll history year filter | HTTP 400 | HTTP 500 | FAIL |
| Invalid payroll history employee filter | HTTP 400 | HTTP 500 | FAIL |
| Zero salary override | Honor input or reject explicitly | Default salary substituted | FAIL |

## 7. Automated Test Coverage

### Test File Organization

| Test File | Description | Test Count |
|---|---|---|
| payroll.spec.js | Existing UI and API tests, reviewed and improved | 23 |
| additional-api.spec.js | Additional API validation and defect reproduction tests | 7 |
| payroll-calculations.spec.js | Payroll calculation accuracy and salary override defect reproduction | 2 |
| **Total** | | **32** |

### Additional Automated Test Cases

| Test ID | Description | Result |
|---|---|---|
| AUTO-01 | Reject payroll month below minimum | PASS |
| AUTO-02 | Reject payroll month above maximum | PASS |
| AUTO-03 | Reject payroll year below minimum | PASS |
| AUTO-04 | Reject payroll year above maximum | PASS |
| AUTO-05 | Reject missing employee ID | PASS |
| AUTO-06 | Reproduce HTTP 500 for invalid year filter | PASS — Defect reproduced |
| AUTO-07 | Reproduce HTTP 500 for invalid employee ID filter | PASS — Defect reproduced |
| AUTO-08 | Reproduce ignored zero salary override | PASS — Defect reproduced |
| AUTO-09 | Verify payroll deductions and net pay for a ₱50,000 salary | PASS |

### Automated Test Execution Summary

| Metric | Result |
|---|---|
| Total Tests | 32 |
| Passed | 32 |
| Failed | 0 |
| Pass Rate | 100% |
| Additional Tests Implemented | 9 |
| Minimum Required Tests | 5 |

**Important:** Defect-reproduction tests intentionally assert the observed incorrect behavior. Their passing status confirms successful defect reproduction and does not indicate that the underlying application defects have been resolved.

## 8. Payroll Calculation Verification

### Income Tax Boundary Testing

Direct calculation checks were executed inside the Docker backend environment.

| Annual Income | Expected Tax | Actual Tax | Result |
|---|---|---|---|
| ₱249,999.00 | ₱0.00 | ₱0.00 | PASS |
| ₱250,000.00 | ₱0.00 | ₱0.00 | PASS |
| ₱250,001.00 | ₱0.15 | ₱0.15 | PASS |

The documented tax threshold defect was not reproduced.

### Employee Contribution Verification

| Monthly Salary | SSS | PhilHealth | Pag-IBIG | Result |
|---|---|---|---|---|
| ₱3,249.99 | ₱135.00 | ₱250.00 | ₱65.00 | PASS |
| ₱3,250.00 | ₱157.50 | ₱250.00 | ₱65.00 | PASS |
| ₱8,000.00 | ₱360.00 | ₱250.00 | ₱160.00 | PASS |
| ₱10,000.00 | ₱450.00 | ₱250.00 | ₱200.00 | PASS |
| ₱50,000.00 | ₱900.00 | ₱1,250.00 | ₱200.00 | PASS |
| ₱100,000.00 | ₱900.00 | ₱2,500.00 | ₱200.00 | PASS |
| ₱120,000.00 | ₱900.00 | ₱2,500.00 | ₱200.00 | PASS |

### Complete Payroll Calculation

Monthly basic salary: ₱50,000.00

| Component | Expected | Actual | Result |
|---|---|---|---|
| SSS Employee | ₱900.00 | ₱900.00 | PASS |
| PhilHealth Employee | ₱1,250.00 | ₱1,250.00 | PASS |
| Pag-IBIG Employee | ₱200.00 | ₱200.00 | PASS |
| Income Tax | ₱5,208.33 | ₱5,208.33 | PASS |
| Total Deductions | ₱7,558.33 | ₱7,558.33 | PASS |
| Net Pay | ₱42,441.67 | ₱42,441.67 | PASS |

## 9. Defect Summary

| Bug ID | Description | Severity | Status |
|---|---|---|---|
| BUG-01 | Income tax threshold calculation | N/A | Not Reproducible |
| BUG-02 | Negative salary accepted without validation | High | Confirmed |
| BUG-03 | Incorrect HTTP status for nonexistent employee | Medium | Confirmed |
| BUG-04 | Zero salary override silently ignored | High | Confirmed |
| BUG-05 | Invalid payroll history filters cause HTTP 500 | Medium | Confirmed |

Detailed reproduction steps, technical findings, recommendations, and supporting evidence are available in [BUG_REPORT.md](BUG_REPORT.md).

## 10. Test Organization and Maintainability

The automated test suite incorporates the following practices:

- Descriptive test names and logical test grouping.
- Separate files for additional API and payroll calculation tests.
- Explicit assertions for HTTP status codes and response data.
- Playwright auto-retrying assertions for asynchronous UI behavior.
- Boundary value and negative test coverage.
- Unique test employee email addresses.
- Cleanup of test-generated payroll records and deactivation of test employees.
- Screenshot and trace generation through Playwright configuration.
- Preservation of application source code without defect fixes.

### Database Record Count Verification

| Record Type | Initial Count | Final Count |
|---|---|---|
| Active Employees | 5 | 5 |
| Payroll Records | 10 | 10 |

The original active employee and payroll record counts were restored after testing. Employee cleanup uses the application's soft-delete functionality.

## 11. Test Execution Instructions

### Start the Application

From the repository root:

```bash
docker compose up --build -d
```

Verify that both containers are running:

```bash
docker compose ps
```

### Install Testing Dependencies

```bash
cd e2e-tests
npm ci
npx playwright install chromium
```

### Run All Playwright Tests

```bash
npx playwright test --config=playwright/playwright.config.js
```

### Run Additional API Tests

```bash
npx playwright test --config=playwright/playwright.config.js additional-api.spec.js
```

### Run Payroll Calculation Tests

```bash
npx playwright test --config=playwright/playwright.config.js payroll-calculations.spec.js
```

### View HTML Test Report

```bash
npx playwright show-report
```

## 12. Scope and Limitations

- Payroll calculations were evaluated against the reference rules provided in the assessment instructions.
- Current statutory compliance was not independently certified.
- Performance, load, comprehensive security, and cross-browser compatibility testing were outside the tested scope.
- Future-dated payroll behavior requires further business rule clarification.
- Confirmed defects remain unresolved because the assessment focuses on testing and documentation rather than application development.
- Matching database record counts does not establish complete database equivalence.
- Defect-reproduction assertions should be updated to verify expected behavior after the corresponding defects are resolved.

## 13. Conclusion

The assessment was conducted through manual exploratory testing, API testing, automated testing, boundary value analysis, negative testing, and source code review.

A total of 32 Playwright tests passed, including nine additional automated tests. Four defects were confirmed, two of which were additional discoveries. One documented defect was independently verified and found to be non-reproducible.

The application demonstrates functional payroll calculations according to the assessment's reference formulas. However, salary input validation and API error handling require improvements to ensure reliable payroll processing and data integrity.

The testing deliverables are organized to support defect reproduction, developer investigation, and future regression testing.