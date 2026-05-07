import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  workers: 1,
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on',
    permissions: ['clipboard-read', 'clipboard-write'],
    // Enregistre la vidéo de chaque test (format webm → converti en mp4 par scripts/make-demo.sh)
    video: {
      mode: 'on',
      size: { width: 1440, height: 900 },
    },
    viewport: { width: 1440, height: 900 },
    // Mode headed (via xvfb-run) pour que l'API clipboard fonctionne correctement
    headless: false,
    // Ralentit les interactions pour que la vidéo soit lisible en démo
    launchOptions: {
      slowMo: 60,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Démarre le serveur de dev automatiquement ; le proxy Vite transmet /api → localhost:3000
  webServer: {
    command: 'pnpm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
