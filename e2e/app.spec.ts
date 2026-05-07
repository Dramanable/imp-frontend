import { test, expect } from '@playwright/test';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Attends que le backend soit disponible ; skip le test sinon (CI sans backend). */
async function waitForBackend(page: import('@playwright/test').Page): Promise<boolean> {
  try {
    const res = await page.request.get('http://localhost:3000/api/v1/health', { timeout: 3_000 });
    return res.ok();
  } catch {
    return false;
  }
}

// ─── Suite principale ──────────────────────────────────────────────────────────

test.describe('LinkedIn Post Generator – demo e2e', () => {

  test.beforeEach(async ({ page }) => {
    // Toujours démarrer en dark mode (localStorage vide → défaut dark)
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/light/);
  });

  // ── 1. Chargement initial ────────────────────────────────────────────────────

  test('affiche le titre et le formulaire en dark mode', async ({ page }) => {
    // Le wrapper racine doit avoir la classe "dark"
    await expect(page.locator('div.dark')).toBeVisible();

    // Le titre H1 est présent
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Les champs obligatoires sont présents
    await expect(page.locator('#companyDesc')).toBeVisible();
    await expect(page.locator('#brief')).toBeVisible();

    // Le bouton de soumission est présent
    await expect(page.getByRole('button', { name: /générer|generate/i })).toBeVisible();
  });

  // ── 2. Toggle dark / light ───────────────────────────────────────────────────

  test('bascule entre dark et light mode', async ({ page }) => {
    const root = page.locator('div.dark, div:not(.dark)').first();

    // État initial : dark
    await expect(page.locator('div.dark')).toBeVisible();

    // Clique sur le bouton de bascule (aria-label contient "clair" ou "light")
    const toggleBtn = page.getByRole('button', { name: /clair|light/i });
    await toggleBtn.click();

    // Doit passer en light
    await expect(page.locator('div.dark')).toHaveCount(0);

    // Re-clique pour revenir en dark
    await page.getByRole('button', { name: /sombre|dark/i }).click();
    await expect(page.locator('div.dark')).toBeVisible();

    void root; // utilisé pour éviter le warning lint
  });

  // ── 3. Validation inline ─────────────────────────────────────────────────────

  test('affiche les erreurs de validation si soumission vide', async ({ page }) => {
    // Soumet le formulaire vide
    await page.getByRole('button', { name: /générer|generate/i }).click();

    // Au moins un message d'erreur doit apparaître
    const errors = page.locator('[role="alert"]');
    await expect(errors.first()).toBeVisible();
  });

  // ── 4. Changement de langue ───────────────────────────────────────────────────

  test('bascule la langue FR → EN', async ({ page }) => {
    // Clique sur le bouton EN
    await page.getByRole('button', { name: 'EN' }).click();

    // Le titre doit changer
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/linkedin post generator/i);

    // Repasse en FR
    await page.getByRole('button', { name: 'FR' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/générateur/i);
  });

  // ── 5. Compteurs de caractères ────────────────────────────────────────────────

  test('met à jour le compteur de caractères de la description', async ({ page }) => {
    const textarea = page.locator('#companyDesc');
    const sampleText = 'Test description entreprise';

    await textarea.fill(sampleText);

    // Le compteur doit afficher la bonne longueur
    const counter = page.locator('span.tabular-nums').first();
    await expect(counter).toContainText(String(sampleText.length));
  });

  // ── 6. Génération complète (requiert backend) ────────────────────────────────

  test('génère un post LinkedIn complet', async ({ page }) => {
    const backendUp = await waitForBackend(page);
    if (!backendUp) {
      test.skip();
      return;
    }

    // Remplit le formulaire
    await page.locator('#companyDesc').fill(
      'TechFlow est une PME française spécialisée dans la transformation numérique des PME industrielles. ' +
      'Fondée en 2018, elle accompagne ses clients avec une approche pragmatique, centrée sur la valeur ajoutée immédiate.'
    );

    await page.locator('#brief').fill(
      'Annonce de recrutement : nous cherchons un ingénieur DevOps senior pour renforcer notre équipe infrastructure.'
    );

    // Sélectionne le ton "Professionnel"
    await page.getByRole('radio', { name: /professionnel|professional/i }).click();

    // Soumet le formulaire
    await page.getByRole('button', { name: /générer|generate/i }).click();

    // Attend la fin de la génération (le bouton "Copier" ou le résultat doit apparaître)
    await expect(
      page.getByRole('button', { name: /copier|copy/i }).first()
    ).toBeVisible({ timeout: 60_000 });

    // Le résultat contient du texte
    const postOutput = page.locator('[data-testid="post-output"], pre, .prose').first();
    await expect(postOutput).not.toBeEmpty();
  });

  // ── 7. Raccourci clavier Ctrl+Entrée ────────────────────────────────────────

  test('déclenche la validation avec Ctrl+Entrée (formulaire vide)', async ({ page }) => {
    await page.locator('form').focus();
    await page.keyboard.press('Control+Enter');

    // Des erreurs de validation doivent s'afficher
    await expect(page.locator('[role="alert"]').first()).toBeVisible();
  });
});
