import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'.',testMatch:['plan50-phase3.spec.ts','plan50-final-corrections.spec.ts'],workers:1,timeout:60000,
  outputDir:'../../test-results/plan50-phase3',reporter:'list',
  use:{baseURL:'http://127.0.0.1:5173',headless:true,
    launchOptions:{executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'},
    screenshot:'only-on-failure'},
});
