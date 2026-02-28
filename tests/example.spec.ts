// example.spec.ts
import { test } from '../src/fixtures/healingTest';
import { expect } from '@playwright/test';

test('login', async ({ hPage }) => {
  await hPage.goto('https://practicetestautomation.com/practice-test-login/');

  await hPage.locator("css=input[name='username']").fill('tom');
  await hPage.locator("css=input[name='password']").fill('secret');

  await hPage.locator("css=button#sign-in").click();

  // await expect(hPage).toHaveURL(/dashboard/);
});