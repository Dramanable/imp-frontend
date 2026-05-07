/**
 * e2e – LinkedIn Post Generator
 * Conforme au cahier des charges Impalia.
 *
 * Ordre des tests pensé comme un scénario de démo vidéo :
 *   1. Chargement en dark mode (comportement par défaut)
 *   2. Bascule langue FR → EN → FR
 *   3. Bascule dark ↔ light
 *   4. Validation inline : soumission vide
 *   5. Validation inline : ton personnalisé requis
 *   6. Génération complète (happy path) avec streaming visible  ← vidéo démo principale
 *   7. Bouton copier – post LinkedIn
 *   8. Bouton copier – note d'intention
 *   9. Nouveau post (reset)
 *  10. Raccourci Ctrl+Entrée
 */

import { test, expect, type Page } from '@playwright/test';

// ─── Données de démo réalistes ───────────────────────────────────────────────

const COMPANY =
  'TechFlow est une PME française spécialisée dans la transformation numérique des PME industrielles. ' +
  'Fondée en 2018 par des ingénieurs issus du secteur manufacturier, elle accompagne ses clients avec une approche ' +
  'pragmatique centrée sur la valeur ajoutée immédiate. Ses solutions couvrent la digitalisation des processus de ' +
  'production, l\'intégration ERP/MES et la mise en place d\'outils de pilotage en temps réel. ' +
  'TechFlow compte 45 collaborateurs et sert plus de 80 clients en France et en Belgique.';

const BRIEF =
  'Annonce de recrutement : nous cherchons un ingénieur DevOps senior pour renforcer notre équipe infrastructure cloud. ' +
  'Poste en CDI, télétravail partiel possible, basé à Lyon.';

const BRIEF_2 =
  "Retour d'expérience client : Metalux, fabricant de pièces aéronautiques, a réduit ses délais de production de 30 % " +
  'grâce à notre solution de pilotage en temps réel.';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Pause visible pour que la vidéo soit lisible. */
const pause = (ms = 800) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Tape un texte caractère par caractère avec délai pour l'effet démo.
 * NE PAS utiliser sur les longs textes (> 200 chars) à cause du slowMo.
 */
async function typeSlowly(page: Page, selector: string, text: string) {
  const el = page.locator(selector);
  await el.click();
  await el.fill('');
  await el.pressSequentially(text, { delay: 14 });
}

/**
 * Clique sur le label qui enveloppe un radio caché (sr-only).
 * Nécessaire car Playwright ne peut pas cliquer directement sur un input sr-only
 * quand un <span> intercède.
 */
async function clickToneLabel(page: Page, value: string) {
  await page.locator(`label:has(input[value="${value}"])`).click();
}

// ─── Suite ────────────────────────────────────────────────────────────────────

test.describe('Générateur de post LinkedIn – démo complète', () => {

  // ── 1. Chargement initial : dark mode par défaut ──────────────────────────

  test('1 · chargement en dark mode par défaut', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // L'en-tête est visible
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Le wrapper racine porte la classe "dark" dès le premier rendu
    await expect(page.locator('div.dark')).toBeVisible();

    // Champs exigés par le cahier des charges
    await expect(page.locator('#companyDesc')).toBeVisible();
    await expect(page.locator('#brief')).toBeVisible();
    await expect(page.locator('input[type="radio"][value="professional"]')).toBeAttached();
    await expect(page.getByRole('button', { name: /générer/i })).toBeVisible();

    // Panneau résultat : placeholder idle visible
    await expect(page.getByText(/votre post apparaîtra ici/i)).toBeVisible();

    await pause(1200);
  });

  // ── 2. Bascule de langue FR → EN → FR ────────────────────────────────────

  test('2 · bascule de langue FR ↔ EN', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.getByRole('heading', { level: 1 })).toContainText(/générateur/i);
    await pause(600);

    await page.getByRole('button', { name: 'EN' }).click();
    await pause(800);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/linkedin post generator/i);
    await expect(page.getByRole('button', { name: /generate/i })).toBeVisible();

    await page.getByRole('button', { name: 'FR' }).click();
    await pause(600);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/générateur/i);
  });

  // ── 3. Bascule dark ↔ light ───────────────────────────────────────────────

  test('3 · bascule dark / light mode', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('div.dark')).toBeVisible();
    await pause(700);

    await page.getByRole('button', { name: /clair/i }).click();
    await pause(800);
    await expect(page.locator('div.dark')).toHaveCount(0);

    await page.getByRole('button', { name: /sombre/i }).click();
    await pause(700);
    await expect(page.locator('div.dark')).toBeVisible();
  });

  // ── 4. Validation : soumission avec champs vides ──────────────────────────

  test('4 · validation — soumission vide affiche les erreurs', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await pause(500);

    await page.getByRole('button', { name: /générer/i }).click();
    await pause(600);

    const errors = page.locator('[role="alert"]');
    await expect(errors.first()).toBeVisible();
    await expect(errors.first()).toContainText(/obligatoire/i);

    await pause(800);
  });

  // ── 5. Validation : ton personnalisé requis ───────────────────────────────

  test('5 · validation — ton personnalisé vide affiche une erreur', async ({ page }) => {
    test.setTimeout(90_000);

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // fill() pour le long texte (évite le timeout dû au slowMo)
    await page.locator('#companyDesc').fill(COMPANY);
    await pause(300);
    await page.locator('#brief').fill(BRIEF);
    await pause(400);

    // Clique sur le label "Personnalisé" (input sr-only)
    await clickToneLabel(page, 'custom');
    await pause(500);
    await expect(page.locator('#customTone')).toBeVisible();

    await page.getByRole('button', { name: /générer/i }).click();
    await pause(600);

    await expect(page.locator('[role="alert"]').first()).toContainText(/ton/i);
    await pause(800);
  });

  // ── 6. Happy path : génération complète ──────────────────────────────────

  test('6 · génération complète — happy path', async ({ page }) => {
    test.setTimeout(120_000);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await pause(1200);

    // ── Étape 1 : description d'entreprise
    await page.locator('#companyDesc').click();
    await pause(300);
    await page.locator('#companyDesc').fill(COMPANY);
    // Scroll + highlight pour montrer le contenu saisi
    await page.locator('#companyDesc').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    await pause(1200);

    // ── Étape 2 : brief (typeSlowly pour l'effet démo)
    await page.locator('#brief').click();
    await pause(300);
    await typeSlowly(page, '#brief', BRIEF);
    await pause(1000);

    // ── Étape 3 : exploration du sélecteur de ton
    await clickToneLabel(page, 'inspiring');
    await pause(700);
    await clickToneLabel(page, 'professional');
    await pause(1000);

    // ── Étape 4 : clic sur Générer — l'app scrolle automatiquement vers les résultats
    await page.getByRole('button', { name: /générer/i }).click();
    // Laisser le temps à l'app de scroller (auto-scroll déclenché dans handleSubmit)
    await pause(1500);

    // ── Étape 5 : regarder le streaming se construire en direct (visible dans la vidéo)
    await pause(5000); // streaming visible pendant 5s

    // ── Étape 6 : attente fin du streaming
    const copyPostBtn = page.getByTestId('copy-post');
    await expect(copyPostBtn).toBeEnabled({ timeout: 90_000 });
    await pause(2000); // pause pour lire le post complet

    // ── Étape 7 : vérifications cahier des charges
    const postRegion = page.getByRole('region', { name: /post linkedin généré/i });
    await expect(postRegion).not.toBeEmpty();
    const postText = await postRegion.innerText();
    expect(postText.trim().length).toBeLessThanOrEqual(1300);

    // ── Étape 8 : scroll vers la note d'intention
    const noteRegion = page.getByRole('region', { name: /note d.intention|note éditoriale/i });
    await expect(noteRegion).not.toBeEmpty();
    await noteRegion.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    await pause(3000); // lecture de la note

    await pause(1000);
  });

  // ── 7. Copier le post LinkedIn ────────────────────────────────────────────

  test('7 · copier le post LinkedIn', async ({ page }) => {
    test.setTimeout(120_000);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('#companyDesc').fill(COMPANY);
    await page.locator('#brief').fill(BRIEF);
    await page.getByRole('button', { name: /générer/i }).click();

    const copyBtn = page.getByTestId('copy-post');
    await expect(copyBtn).toBeEnabled({ timeout: 90_000 });
    await pause(600);

    await copyBtn.click();
    await pause(300);

    // Le bouton passe en état "Copié !"
    await expect(copyBtn).toContainText(/copié/i, { timeout: 3_000 });

    // Le toast de confirmation apparaît
    await expect(page.locator('[role="status"][aria-live="assertive"]')).toBeVisible();
    await pause(1500);
  });

  // ── 8. Copier la note d'intention ─────────────────────────────────────────

  test("8 · copier la note d'intention", async ({ page }) => {
    test.setTimeout(120_000);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('#companyDesc').fill(COMPANY);
    await page.locator('#brief').fill(BRIEF_2);
    await clickToneLabel(page, 'casual');
    await pause(400);
    await page.getByRole('button', { name: /générer/i }).click();

    const copyNoteBtn = page.getByTestId('copy-note');
    await expect(copyNoteBtn).toBeVisible({ timeout: 90_000 });
    await pause(600);

    await copyNoteBtn.click();
    await pause(300);
    await expect(copyNoteBtn).toContainText(/copié/i, { timeout: 3_000 });
    await pause(1200);
  });

  // ── 9. Réinitialisation (nouveau post) ───────────────────────────────────

  test('9 · reset — nouveau post', async ({ page }) => {
    test.setTimeout(120_000);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('#companyDesc').fill(COMPANY);
    await page.locator('#brief').fill(BRIEF);
    await page.getByRole('button', { name: /générer/i }).click();

    const copyBtn = page.getByRole('button', { name: /copier/i }).first();
    await expect(copyBtn).toBeEnabled({ timeout: 90_000 });
    await pause(700);

    // Clique sur le bouton de réinitialisation
    await page.getByRole('button', { name: /réessayer|nouveau|reset/i }).click();
    await pause(600);

    // Le placeholder idle réapparaît
    await expect(page.getByText(/votre post apparaîtra ici/i)).toBeVisible();
    await expect(page.locator('#companyDesc')).toBeEnabled();
    await pause(800);
  });

  // ── 10. Raccourci clavier Ctrl+Entrée ─────────────────────────────────────

  test('10 · raccourci Ctrl+Entrée déclenche la validation', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await pause(500);

    await page.locator('#companyDesc').click();
    await pause(300);

    await page.keyboard.press('Control+Enter');
    await pause(600);

    await expect(page.locator('[role="alert"]').first()).toBeVisible();
    await pause(800);
  });
});
