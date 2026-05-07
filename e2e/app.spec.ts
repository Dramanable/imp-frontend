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
 *   6. Génération complète (happy path) avec streaming visible
 *   7. Bouton copier – post LinkedIn
 *   8. Bouton copier – note d'intention
 *   9. Nouveau post (reset)
 *  10. Raccourci Ctrl+Entrée
 */

import { test, expect, type Page } from '@playwright/test';

// ─── Données de démo réalistes ──────────────────────────────────────────────

const COMPANY = `TechFlow est une PME française spécialisée dans la transformation numérique des PME industrielles. Fondée en 2018 par des ingénieurs issus du secteur manufacturier, elle accompagne ses clients avec une approche pragmatique centrée sur la valeur ajoutée immédiate. Ses solutions couvrent la digitalisation des processus de production, l'intégration ERP/MES et la mise en place d'outils de pilotage en temps réel. TechFlow compte 45 collaborateurs et sert plus de 80 clients en France et en Belgique.`;

const BRIEF = `Annonce de recrutement : nous cherchons un ingénieur DevOps senior pour renforcer notre équipe infrastructure cloud. Poste en CDI, télétravail partiel possible, basé à Lyon.`;

const BRIEF_2 = `Retour d'expérience client : Metalux, fabricant de pièces aéronautiques, a réduit ses délais de production de 30 % grâce à notre solution de pilotage en temps réel.`;

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Pause visible (pour que la vidéo soit lisible). */
const pause = (ms = 800) => new Promise((r) => setTimeout(r, ms));

/** Tape un texte caractère par caractère avec délai pour l'effet démo. */
async function typeSlowly(page: Page, selector: string, text: string) {
  const el = page.locator(selector);
  await el.click();
  await el.fill('');
  await el.pressSequentially(text, { delay: 18 });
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

    // Les 4 champs principaux du cahier des charges sont présents
    await expect(page.locator('#companyDesc')).toBeVisible(); // description d'entreprise
    await expect(page.locator('#brief')).toBeVisible();       // brief
    // Sélecteur de ton : au moins un radio "Professionnel"
    await expect(page.locator('input[type="radio"][value="professional"]')).toBeAttached();
    // Bouton de génération
    await expect(page.getByRole('button', { name: /générer/i })).toBeVisible();

    // Panneau résultat : placeholder idle visible
    await expect(page.getByText(/votre post apparaîtra ici/i)).toBeVisible();

    await pause(1200);
  });

  // ── 2. Bascule de langue FR → EN → FR ────────────────────────────────────

  test('2 · bascule de langue FR ↔ EN', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Vérifie l'état initial français
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/générateur/i);
    await pause(600);

    // Passe en anglais
    await page.getByRole('button', { name: 'EN' }).click();
    await pause(800);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/linkedin post generator/i);
    await expect(page.getByRole('button', { name: /generate/i })).toBeVisible();

    // Repasse en français
    await page.getByRole('button', { name: 'FR' }).click();
    await pause(600);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/générateur/i);
  });

  // ── 3. Bascule dark ↔ light ───────────────────────────────────────────────

  test('3 · bascule dark / light mode', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Départ en dark
    await expect(page.locator('div.dark')).toBeVisible();
    await pause(700);

    // Passe en light
    const toggleBtn = page.getByRole('button', { name: /clair/i });
    await toggleBtn.click();
    await pause(800);
    await expect(page.locator('div.dark')).toHaveCount(0);

    // Revient en dark
    await page.getByRole('button', { name: /sombre/i }).click();
    await pause(700);
    await expect(page.locator('div.dark')).toBeVisible();
  });

  // ── 4. Validation : soumission avec champs vides ──────────────────────────

  test('4 · validation — soumission vide affiche les erreurs', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await pause(500);

    // Clique directement sur Générer sans rien remplir
    await page.getByRole('button', { name: /générer/i }).click();
    await pause(600);

    // Des erreurs « Ce champ est obligatoire » doivent apparaître
    const errors = page.locator('[role="alert"]');
    await expect(errors.first()).toBeVisible();
    await expect(errors.first()).toContainText(/obligatoire/i);

    // Le bouton doit avoir animé (shake) mais rester actif
    await expect(page.getByRole('button', { name: /générer/i })).toBeVisible();
    await pause(800);
  });

  // ── 5. Validation : ton personnalisé requis ───────────────────────────────

  test('5 · validation — ton personnalisé vide affiche une erreur', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Remplit les champs requis
    await typeSlowly(page, '#companyDesc', COMPANY);
    await typeSlowly(page, '#brief', BRIEF);
    await pause(400);

    // Sélectionne "Personnalisé"
    await page.locator('input[type="radio"][value="custom"]').click();
    await pause(500);
    // Le champ de saisie libre apparaît
    await expect(page.locator('#customTone')).toBeVisible();

    // Soumet sans remplir le ton
    await page.getByRole('button', { name: /générer/i }).click();
    await pause(600);

    await expect(page.locator('[role="alert"]').first()).toContainText(/ton/i);
    await pause(800);
  });

  // ── 6. Happy path : génération complète ──────────────────────────────────
  // (Ce test produit la vidéo de démo principale)

  test('6 · génération complète — happy path', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await pause(1000);

    // ── Étape 1 : description d'entreprise ──
    await page.locator('#companyDesc').click();
    await pause(300);
    await typeSlowly(page, '#companyDesc', COMPANY);
    await pause(700);

    // ── Étape 2 : brief ──
    await page.locator('#brief').click();
    await pause(300);
    await typeSlowly(page, '#brief', BRIEF);
    await pause(700);

    // ── Étape 3 : sélection du ton ──
    // Met en avant le sélecteur de ton en cliquant sur "Inspirant"
    await page.locator('input[type="radio"][value="inspiring"]').click();
    await pause(600);
    // Puis revient sur "Professionnel" pour la démo
    await page.locator('input[type="radio"][value="professional"]').click();
    await pause(800);

    // ── Étape 4 : génération ──
    await page.getByRole('button', { name: /générer/i }).click();

    // Attend que le spinner apparaisse
    await expect(page.locator('[role="status"]').filter({ hasText: /génération/i })).toBeVisible({
      timeout: 5_000,
    });
    await pause(400);

    // Attend la fin du streaming (le bouton Copier devient actif)
    const copyPostBtn = page.getByRole('button', { name: /copier/i }).first();
    await expect(copyPostBtn).toBeEnabled({ timeout: 60_000 });
    await pause(1000);

    // ── Vérifications conformes au cahier des charges ──

    // Le post LinkedIn est affiché (région aria "Post LinkedIn généré")
    const postRegion = page.getByRole('region', { name: /post linkedin généré/i });
    await expect(postRegion).not.toBeEmpty();

    // Le post fait ≤ 1 300 caractères (exigence cahier des charges)
    const postText = await postRegion.innerText();
    expect(postText.length).toBeLessThanOrEqual(1300);

    // La note d'intention est affichée
    const noteRegion = page.getByRole('region', { name: /note d'intention|note éditoriale/i });
    await expect(noteRegion).not.toBeEmpty();

    await pause(1200);
  });

  // ── 7. Copier le post LinkedIn ────────────────────────────────────────────

  test('7 · copier le post LinkedIn', async ({ page }) => {
    // Génération préalable
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('#companyDesc').fill(COMPANY);
    await page.locator('#brief').fill(BRIEF);
    await page.getByRole('button', { name: /générer/i }).click();

    const copyBtn = page.getByRole('button', { name: /copier/i }).first();
    await expect(copyBtn).toBeEnabled({ timeout: 60_000 });
    await pause(600);

    // Clique sur copier
    await copyBtn.click();
    await pause(500);

    // Le bouton passe en état "Copié !"
    await expect(copyBtn).toContainText(/copié/i);

    // Le toast de confirmation apparaît
    await expect(page.locator('[role="status"][aria-live="assertive"]')).toBeVisible();
    await pause(1000);
  });

  // ── 8. Copier la note d'intention ─────────────────────────────────────────

  test('8 · copier la note d\'intention', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('#companyDesc').fill(COMPANY);
    await page.locator('#brief').fill(BRIEF_2);
    await page.locator('input[type="radio"][value="casual"]').click();
    await page.getByRole('button', { name: /générer/i }).click();

    // Attend le 2e bouton copier (celui de la note)
    const copyBtns = page.getByRole('button', { name: /copier/i });
    await expect(copyBtns.nth(1)).toBeEnabled({ timeout: 60_000 });
    await pause(600);

    await copyBtns.nth(1).click();
    await pause(500);
    await expect(copyBtns.nth(1)).toContainText(/copié/i);
    await pause(1000);
  });

  // ── 9. Réinitialisation (nouveau post) ───────────────────────────────────

  test('9 · reset — nouveau post', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('#companyDesc').fill(COMPANY);
    await page.locator('#brief').fill(BRIEF);
    await page.getByRole('button', { name: /générer/i }).click();

    await expect(page.getByRole('button', { name: /copier/i }).first()).toBeEnabled({
      timeout: 60_000,
    });
    await pause(700);

    // Clique sur "Nouveau post" / reset
    await page.getByRole('button', { name: /réessayer|nouveau|reset/i }).click();
    await pause(600);

    // Le placeholder idle doit réapparaître
    await expect(page.getByText(/votre post apparaîtra ici/i)).toBeVisible();
    // Les champs sont de nouveau actifs et remplis (pas vidés au reset)
    await expect(page.locator('#companyDesc')).toBeEnabled();
    await pause(800);
  });

  // ── 10. Raccourci clavier Ctrl+Entrée ─────────────────────────────────────

  test('10 · raccourci Ctrl+Entrée déclenche la validation', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await pause(500);

    // Clique dans le formulaire pour le focaliser
    await page.locator('#companyDesc').click();
    await pause(300);

    // Ctrl+Entrée sur formulaire vide → erreurs de validation
    await page.keyboard.press('Control+Enter');
    await pause(600);

    await expect(page.locator('[role="alert"]').first()).toBeVisible();
    await pause(800);
  });
});
