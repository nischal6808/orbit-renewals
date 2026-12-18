# Orbit verification record

The AI assistant checked the application locally and on GitHub Pages on 18 December 2026. Local Chrome tests used Playwright to serve the prepared files from a simulated project subdirectory. The live checks below used the public HTTPS site.

## Automated calculations

Run `npm test` from the project folder. The 13 tests passed. They cover month-end clamping, leap day recovery, due-today handling, future starts, year transitions, local calendar dates, half-open payment intervals, rounding, paused items, annual forecasts, input validation, duplicate records and sample totals.

## Browser checks completed in Chrome

| Check | Observed result |
| --- | --- |
| Delay the JSON response, return HTTP 503, then retry | Loading, error and retry states appeared. The retry loaded the dashboard. |
| Add a service with blank fields, an invalid price or past date | The form displayed errors. A valid $12 monthly entry changed the monthly average from $165.41 to $177.41 and survived reload. |
| Search, filter and update a record | The test found a case-insensitive name, changed the cycle and category, paused and resumed tracking, cleared filters and exercised sorting. |
| Delete a service | Cancelling kept the item. Confirming removed it. |
| Change the budget to $100 | The dashboard reported an over-budget amount. |
| Choose a 12-month forecast | Twelve buttons were present. Enter opened the first breakdown and Escape returned focus to its point. |
| Open reminders | Three upcoming items appeared in the first seven days of the sample. |
| Use the calendar and reload Insights | Month controls, day selection, reset to month and a direct route reload worked. |
| Save settings | The display name and dark theme persisted through a reload. Restoring the sample returned the light theme. |
| Supply unreadable stored data | The application offered restoration and required confirmation. |
| Test widths of 320, 390, 768, 1024 and 1440 CSS pixels | All five routes rendered without horizontal document overflow. The service form opened at every width. |
| Open the standalone HTML edition | Chrome loaded the forecast and navigated to the twelve subscriptions offline. |

The initial Settings check identified that the display name field was absent. The full Settings form was enabled and the flow was rerun successfully. An initial December test expectation was corrected after adding the six sample charges individually.

## Live GitHub Pages checks

[Open the tested dashboard](https://nischal6808.github.io/orbit-renewals/) or [inspect the deployment files](https://github.com/nischal6808/orbit-renewals/tree/main/docs). The application build was added in commit `18ac29d`. Later uploads added source files, tests and documentation.

| Action | Result on the public site |
| --- | --- |
| Load the dashboard | The first visit loaded the sample data and displayed a $165.41 monthly average for 11 active plans. |
| Submit an empty form | Both the missing name and invalid price were flagged. |
| Add a temporary $12 per month plan | The average rose to $177.41. The list showed 13 plans. |
| Search, edit and reload | A name search returned one match. The edited price of $8.50 survived reloading the subscriptions route. |
| Delete the temporary record | The count returned to 12 and the average returned to $165.41. |
| Compare calendar months | The remaining December charges totalled $113.45. January 2027 showed $221.73. |
| Inspect the forecast | A 12-month selection reached November 2027. Enter opened the May breakdown of $296.73, including a $164.99 annual renewal. Escape closed it. |
| Check navigation at 390 and 1440 pixels | All five views opened at both viewport sizes without horizontal page overflow. |

The response delay and HTTP 503 were simulated locally. Testing did not involve bank accounts, actual provider billing, physical phones or a screen reader. A fresh Vite installation was not verified because registry access was unavailable during the build.
