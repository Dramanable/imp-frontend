/**
 * demo-prod – Enregistrement vidéo de démo sur l'URL de production
 * URL : https://test-imp.a3s-securite.com/
 *
 * Usage :
 *   xvfb-run -a pnpm exec playwright test --config playwright.prod.config.ts
 */

import { test, expect, type Page } from '@playwright/test';

const COMPANY =
  'TechFlow est une PME française spécialisée dans la transformation numérique des PME industrielles. ' +
  'Fondée en 2018 par des ingénieurs issus du secteur manufacturier, elle accompagne ses clients avec une approche ' +
  'pragmatique centrée sur la valeur ajoutée immédiate. Ses solutions couvrent la digitalisation des processus de ' +
  'production, l\'intégration ERP/MES et la mise en place d\'outils de pilotage en temps réel. ' +
  'TechFlow compte 45 collaborateurs et sert plus de 80 clients en France et en Belgique.';

const BRIEF =
  'Annonce de recrutement : nous cherchons un ingénieur DevOps senior pour renforcer notre équipe infrastructure cloud. ' +
  'Poste en CDI, télétravail partiel possible, basé à Lyon.';

const pause = (ms = 800) => new Promise<void>((r) => setTimeout(r, ms));

async function typeSlowly(page: Page, selector: string, text: string) {
  const el = page.locator(selector);
  await el.click();
  await el.fill('');
  await el.pressSequentially(text, { delay: 14 });
}

async function clickToneLabel(page: Page, value: string) {
  await page.locator(`label:has(input[value="${value}"])`).click();
}

test('démo complète — production', async ({ page }) => {
  test.setTimeout(180_000);

  await page.goto('https://test-imp.a3s-securite.com/');
  await page.waitForLoadState('networkidle');
  await pause(1500);

  // ── 1 : description d'entreprise
  await page.locator('#companyDesc').click();
  await pause(300);
  await page.locator('#companyDesc').fill(COMPANY);
  await page.locator('#companyDesc').evaluate((el) =>
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }),
  );
  await pause(1500);

  // ── 2 : brief (typewriter pour l'effet démo)
  await page.locator('#brief').click();
  await pause(300);
  await typeSlowly(page, '#brief', BRIEF);
  await pause(1200);

  // ── 3 : exploration des tons
  await clickToneLabel(page, 'inspiring');
  await pause(700);
  await clickToneLabel(page, 'professional');
  await pause(1000);

  // ── 4 : clic Générer — l'app scrolle automatiquement vers les résultats
  await page.getByRole('button', { name: /générer/i }).click();
  await pause(1500);

  // ── 5 : regarder le streaming se construire (~5s visibles avant la fin)
  await pause(5000);

  // ── 6 : attente fin du streaming
  const copyPostBtn = page.getByTestId('copy-post');
  await expect(copyPostBtn).toBeEnabled({ timeout: 120_000 });
  await pause(2500);

  // ── 7 : vérifier post non vide
  const postRegion = page.getByRole('region', { name: /post linkedin généré/i });
  await expect(postRegion).not.toBeEmpty();

  // ── 8 : scroll vers la note d'intention
  const noteRegion = page.getByRole('region', { name: /note d.intention|note éditoriale/i });
  await expect(noteRegion).not.toBeEmpty();
  await noteRegion.evaluate((el) =>
    el.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  );
  await pause(3500);

  await pause(1000);
});
