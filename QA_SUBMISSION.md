# QA Assessment Submission

Prepared by **Destine April Fortaliza** for the PH Payroll Calculator assessment.

## Deliverables

- [`TEST_PLAN.md`](TEST_PLAN.md) — scope, risks, test design, and manual execution matrix
- [`API_TEST_REPORT.md`](API_TEST_REPORT.md) — endpoint coverage and representative evidence
- [`BUG_REPORT.md`](BUG_REPORT.md) — reproducible defects with severity, impact, and evidence
- [`e2e-tests/playwright/tests/payroll.spec.js`](e2e-tests/playwright/tests/payroll.spec.js) — maintainable UI/API regression coverage

## Run the application

```bash
docker compose up --build -d
```

## Run the Playwright suite

```bash
cd e2e-tests
npm install
npx playwright install chromium
npx playwright test --config=playwright/playwright.config.js
```

Confirmed unresolved defects are annotated with Playwright `test.fail()`. Their assertions describe the required behavior, while the annotation records that the current build is expected to fail those checks. An unexpected pass means the defect may be fixed and the annotation should be reviewed.

## Approach

I prioritized payroll data integrity, invalid-input handling, and API contract behavior before broad UI coverage. I used the supplied rules as the test oracle, exercised the application through both user-facing workflows and direct API calls, and automated the stable critical paths and boundaries.

I also validated the starter assumptions instead of treating them as confirmed findings. The claimed ₱250,000 tax defect was not reproducible and is documented as a passing boundary check rather than a bug.

## Verification results

- Playwright: **21/21 completed successfully**, including seven acknowledged expected-failure checks linked to six open defects.
- Django backend: **22/23 passed**. The only failure is the existing missing-employee test, which independently confirms BUG-003 (HTTP 200 returned instead of HTTP 404).
