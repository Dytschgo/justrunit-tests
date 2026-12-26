# JustRunIt deployment smoke tests

These checks use a browser and ordinary HTTP requests against a running deployment. They cover service health, anonymous session behavior, and the sign-in screen at desktop and mobile viewport sizes. They never sign in or submit a form.

The GitHub Actions workflow runs on this repository's main branch, daily and on demand. Set the `JRI_TEST_ORIGIN` Actions secret to the HTTPS origin of the deployment to check. Workflow output contains check names and fixed failure messages. Browser traces and screenshots are disabled.

To run against a local instance, start it separately and run the following with Node.js 24.

```sh
npm ci
npx playwright install chromium
JRI_TEST_ORIGIN=http://127.0.0.1:3000 npm test
```

Run the unit, connector, and authenticated browser suites from the application checkout.
