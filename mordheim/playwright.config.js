import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  use: { browserName: 'chromium' },
  webServer: {
    command: 'npm run build && node tests/server.js',
    url: 'http://127.0.0.1:4173/mordheim-tracker/',
    reuseExistingServer: false
  }
});
