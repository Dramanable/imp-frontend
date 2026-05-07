#!/usr/bin/env node
/**
 * scripts/generate-pdf.mjs
 * Génère un PDF de présentation de l'application Impalia
 * en utilisant Playwright (chromium headless).
 *
 * Usage : node scripts/generate-pdf.mjs
 */

import { chromium } from '@playwright/test';
import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Impalia — Guide d'utilisation</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #1e293b;
      background: #ffffff;
      font-size: 10.5pt;
      line-height: 1.6;
    }

    /* ── PAGE LAYOUT ── */
    .page {
      width: 210mm;
      min-height: 297mm;
      padding: 18mm 18mm 16mm 18mm;
      position: relative;
      page-break-after: always;
    }
    .page:last-child { page-break-after: auto; }

    /* ── PAGE 1 : COUVERTURE ── */
    .cover {
      background: linear-gradient(145deg, #0f172a 0%, #1e3a5f 55%, #0077B5 100%);
      color: white;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 22mm 20mm 18mm 20mm;
    }

    .cover-top { display: flex; align-items: center; gap: 10px; }
    .cover-logo {
      width: 42px; height: 42px;
      background: #0077B5;
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
    }
    .cover-logo svg { width: 24px; height: 24px; fill: white; }
    .cover-brand { font-size: 18pt; font-weight: 700; letter-spacing: -0.5px; color: white; }
    .cover-tagline { font-size: 9pt; color: rgba(255,255,255,0.6); margin-top: 2px; letter-spacing: 0.3px; }

    .cover-center { text-align: center; padding: 10mm 0; }
    .cover-badge {
      display: inline-block;
      background: rgba(255,255,255,0.12);
      border: 1px solid rgba(255,255,255,0.2);
      color: rgba(255,255,255,0.85);
      font-size: 8pt;
      font-weight: 500;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      padding: 5px 14px;
      border-radius: 20px;
      margin-bottom: 16px;
    }
    .cover-title {
      font-size: 30pt;
      font-weight: 800;
      line-height: 1.15;
      letter-spacing: -1px;
      margin-bottom: 10px;
    }
    .cover-title span { color: #38bdf8; }
    .cover-subtitle {
      font-size: 12pt;
      color: rgba(255,255,255,0.7);
      max-width: 380px;
      margin: 0 auto;
      line-height: 1.5;
    }

    .cover-divider {
      height: 1px;
      background: linear-gradient(to right, transparent, rgba(255,255,255,0.3), transparent);
      margin: 12mm 0 10mm 0;
    }

    .cover-pills { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
    .pill {
      display: flex; align-items: center; gap: 6px;
      background: rgba(255,255,255,0.1);
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 8px;
      padding: 7px 14px;
      font-size: 8.5pt;
      color: rgba(255,255,255,0.85);
    }
    .pill-dot { width: 6px; height: 6px; border-radius: 50%; background: #38bdf8; flex-shrink: 0; }

    .cover-footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .cover-footer-left { font-size: 8pt; color: rgba(255,255,255,0.45); }
    .cover-url {
      font-size: 8pt;
      color: #38bdf8;
      font-weight: 500;
    }

    /* ── PAGES INTERNES ── */
    .inner { padding: 16mm 18mm 14mm 18mm; }

    .page-header {
      display: flex; align-items: center; justify-content: space-between;
      padding-bottom: 8px;
      border-bottom: 2px solid #e2e8f0;
      margin-bottom: 20px;
    }
    .page-header-brand { display: flex; align-items: center; gap: 7px; }
    .page-header-logo {
      width: 22px; height: 22px;
      background: #0077B5;
      border-radius: 5px;
      display: flex; align-items: center; justify-content: center;
    }
    .page-header-logo svg { width: 13px; height: 13px; fill: white; }
    .page-header-name { font-size: 9pt; font-weight: 600; color: #64748b; }
    .page-num { font-size: 8pt; color: #94a3b8; }

    /* ── TYPOGRAPHY ── */
    h2 {
      font-size: 16pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 6px;
      letter-spacing: -0.4px;
    }
    h2 .accent { color: #0077B5; }
    h3 {
      font-size: 11pt;
      font-weight: 600;
      color: #1e293b;
      margin: 16px 0 6px 0;
    }
    p { color: #475569; margin-bottom: 8px; }
    .lead { font-size: 11pt; color: #334155; font-weight: 400; line-height: 1.65; margin-bottom: 14px; }
    .section-divider { height: 1px; background: #f1f5f9; margin: 18px 0; }

    /* ── CARDS ── */
    .card-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 12px 0; }
    .card-grid-3 { grid-template-columns: 1fr 1fr 1fr; }
    .card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
    }
    .card-icon {
      width: 30px; height: 30px;
      border-radius: 7px;
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 8px;
    }
    .card-icon svg { width: 16px; height: 16px; }
    .icon-blue  { background: #eff6ff; color: #2563eb; }
    .icon-green { background: #f0fdf4; color: #16a34a; }
    .icon-amber { background: #fffbeb; color: #d97706; }
    .icon-violet { background: #f5f3ff; color: #7c3aed; }
    .icon-rose   { background: #fff1f2; color: #e11d48; }
    .icon-cyan   { background: #ecfeff; color: #0891b2; }
    .card h4 { font-size: 9.5pt; font-weight: 600; color: #1e293b; margin-bottom: 4px; }
    .card p  { font-size: 8.5pt; color: #64748b; margin: 0; line-height: 1.45; }

    /* ── STEPS ── */
    .steps { display: flex; flex-direction: column; gap: 0; margin: 12px 0; }
    .step { display: flex; gap: 14px; position: relative; }
    .step:not(:last-child)::before {
      content: '';
      position: absolute;
      left: 14px; top: 32px;
      width: 1px; height: calc(100% - 4px);
      background: #e2e8f0;
    }
    .step-num {
      width: 28px; height: 28px; flex-shrink: 0;
      background: #0077B5; color: white;
      border-radius: 50%;
      font-size: 9pt; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      margin-top: 2px;
    }
    .step-body { padding-bottom: 14px; flex: 1; }
    .step-title { font-size: 10pt; font-weight: 600; color: #1e293b; margin-bottom: 3px; }
    .step-desc { font-size: 8.5pt; color: #64748b; line-height: 1.5; margin: 0; }
    .step-tip {
      display: inline-flex; align-items: center; gap: 5px;
      background: #eff6ff; border: 1px solid #bfdbfe;
      border-radius: 6px; padding: 4px 10px;
      font-size: 7.5pt; color: #1d4ed8; margin-top: 5px;
    }

    /* ── TONES ── */
    .tone-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
    .tone-card {
      background: #f8fafc;
      border: 1.5px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 12px;
      text-align: center;
    }
    .tone-emoji { font-size: 16pt; display: block; margin-bottom: 3px; }
    .tone-name { font-size: 8.5pt; font-weight: 600; color: #334155; }
    .tone-desc { font-size: 7.5pt; color: #94a3b8; margin-top: 2px; }

    /* ── INFO BOX ── */
    .info-box {
      background: #f0f9ff;
      border: 1px solid #bae6fd;
      border-left: 3px solid #0077B5;
      border-radius: 8px;
      padding: 10px 14px;
      margin: 12px 0;
    }
    .info-box p { font-size: 8.5pt; color: #0369a1; margin: 0; }
    .warning-box {
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-left: 3px solid #f59e0b;
      border-radius: 8px;
      padding: 10px 14px;
      margin: 12px 0;
    }
    .warning-box p { font-size: 8.5pt; color: #92400e; margin: 0; }

    /* ── FAQ ── */
    .faq-item { margin-bottom: 12px; }
    .faq-q { font-size: 9.5pt; font-weight: 600; color: #1e293b; margin-bottom: 3px; }
    .faq-a { font-size: 8.5pt; color: #64748b; margin: 0; line-height: 1.5; }

    /* ── FOOTER ── */
    .page-footer {
      position: absolute;
      bottom: 10mm;
      left: 18mm; right: 18mm;
      display: flex; justify-content: space-between; align-items: center;
      font-size: 7.5pt; color: #cbd5e1;
      border-top: 1px solid #f1f5f9;
      padding-top: 6px;
    }

    /* ── INLINE BADGE ── */
    .badge {
      display: inline-block;
      background: #e0f2fe;
      color: #0369a1;
      font-size: 7.5pt;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 4px;
    }

    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>

<!-- ═══════════════════════════════════════════════════════════
     PAGE 1 — COUVERTURE
═══════════════════════════════════════════════════════════ -->
<div class="page cover">
  <div class="cover-top">
    <div class="cover-logo">
      <svg viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
    </div>
    <div>
      <div class="cover-brand">Impalia</div>
      <div class="cover-tagline">Intelligence artificielle · Communication digitale</div>
    </div>
  </div>

  <div class="cover-center">
    <div class="cover-badge">Guide d'utilisation</div>
    <div class="cover-title">
      Générez vos posts<br/><span>LinkedIn</span> en quelques<br/>secondes
    </div>
    <div class="cover-subtitle">
      Un outil simple et puissant pour créer du contenu professionnel
      adapté à votre entreprise, sans aucune compétence technique.
    </div>
    <div class="cover-divider"></div>
    <div class="cover-pills">
      <div class="pill"><div class="pill-dot"></div>Génération par intelligence artificielle</div>
      <div class="pill"><div class="pill-dot"></div>5 styles d'écriture</div>
      <div class="pill"><div class="pill-dot"></div>FR &amp; EN</div>
      <div class="pill"><div class="pill-dot"></div>Résultat en moins d'une minute</div>
    </div>
  </div>

  <div class="cover-footer">
    <div class="cover-footer-left">Mai 2026 · Document confidentiel</div>
    <div class="cover-url">https://test-imp.a3s-securite.com</div>
  </div>
</div>


<!-- ═══════════════════════════════════════════════════════════
     PAGE 2 — PRÉSENTATION DE L'APPLICATION
═══════════════════════════════════════════════════════════ -->
<div class="page inner">
  <div class="page-header">
    <div class="page-header-brand">
      <div class="page-header-logo">
        <svg viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
      </div>
      <span class="page-header-name">Impalia — Générateur de posts LinkedIn</span>
    </div>
    <span class="page-num">2 / 4</span>
  </div>

  <h2>À propos de <span class="accent">l'application</span></h2>
  <p class="lead">
    Le Générateur de posts LinkedIn d'Impalia est un outil en ligne qui rédige pour vous des publications
    LinkedIn professionnelles en quelques secondes. Il suffit de lui décrire votre entreprise et le sujet
    que vous souhaitez aborder : l'intelligence artificielle se charge du reste.
  </p>

  <div class="info-box">
    <p>
      <strong>Accessible sans installation.</strong> L'application fonctionne directement dans votre navigateur
      (Chrome, Safari, Firefox…). Aucun logiciel à télécharger, aucun compte à créer.
    </p>
  </div>

  <h3>Pourquoi utiliser cet outil ?</h3>

  <div class="card-grid">
    <div class="card">
      <div class="card-icon icon-blue">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
      </div>
      <h4>Un gain de temps considérable</h4>
      <p>Rédiger un post LinkedIn de qualité demande généralement 30 à 60 minutes. Cet outil produit un résultat en moins d'une minute.</p>
    </div>
    <div class="card">
      <div class="card-icon icon-green">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
      </div>
      <h4>Un contenu adapté à votre marque</h4>
      <p>Le texte généré tient compte de votre contexte d'entreprise : secteur, valeurs, positionnement. Chaque post vous ressemble.</p>
    </div>
    <div class="card">
      <div class="card-icon icon-amber">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"/></svg>
      </div>
      <h4>Un résultat prêt à l'emploi</h4>
      <p>Le post respecte la limite de 1 300 caractères recommandée par LinkedIn. Copiez-collez en un clic, puis publiez.</p>
    </div>
    <div class="card">
      <div class="card-icon icon-violet">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"/></svg>
      </div>
      <h4>Une note éditoriale incluse</h4>
      <p>En plus du post, l'outil fournit une explication des choix rédactionnels effectués. Idéal pour comprendre et progresser.</p>
    </div>
  </div>

  <div class="section-divider"></div>

  <h3>À qui s'adresse-t-il ?</h3>
  <div class="card-grid card-grid-3" style="grid-template-columns: 1fr 1fr 1fr;">
    <div class="card">
      <div class="card-icon icon-cyan">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/></svg>
      </div>
      <h4>Dirigeants et managers</h4>
      <p>Communiquez régulièrement sur vos actualités sans mobiliser du temps précieux.</p>
    </div>
    <div class="card">
      <div class="card-icon icon-rose">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197"/></svg>
      </div>
      <h4>Équipes marketing</h4>
      <p>Produisez plus de contenu en moins de temps pour alimenter votre présence sur LinkedIn.</p>
    </div>
    <div class="card">
      <div class="card-icon icon-green">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
      </div>
      <h4>Commerciaux et RH</h4>
      <p>Rédigez facilement des annonces de recrutement, des retours clients ou des actualités de l'entreprise.</p>
    </div>
  </div>

  <div class="page-footer">
    <span>Impalia · Guide d'utilisation · Confidentiel</span>
    <span>https://test-imp.a3s-securite.com</span>
  </div>
</div>


<!-- ═══════════════════════════════════════════════════════════
     PAGE 3 — GUIDE PAS À PAS
═══════════════════════════════════════════════════════════ -->
<div class="page inner">
  <div class="page-header">
    <div class="page-header-brand">
      <div class="page-header-logo">
        <svg viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
      </div>
      <span class="page-header-name">Impalia — Générateur de posts LinkedIn</span>
    </div>
    <span class="page-num">3 / 4</span>
  </div>

  <h2>Comment utiliser <span class="accent">l'application</span></h2>
  <p class="lead">
    En cinq étapes simples, vous obtenez un post LinkedIn professionnel prêt à être publié.
    Comptez environ deux minutes pour la première utilisation, puis moins d'une minute ensuite.
  </p>

  <div class="steps">

    <div class="step">
      <div class="step-num">1</div>
      <div class="step-body">
        <div class="step-title">Accédez à l'application</div>
        <p class="step-desc">
          Ouvrez votre navigateur et rendez-vous sur
          <strong>https://test-imp.a3s-securite.com</strong>.
          L'application s'affiche en mode sombre par défaut ; vous pouvez basculer en mode clair
          à tout moment grâce au bouton ☀ / 🌙 en haut à droite.
        </p>
      </div>
    </div>

    <div class="step">
      <div class="step-num">2</div>
      <div class="step-body">
        <div class="step-title">Décrivez votre entreprise</div>
        <p class="step-desc">
          Dans le premier champ <strong>« Contexte de l'entreprise »</strong>, rédigez une courte présentation
          de votre société : secteur d'activité, valeurs, taille, clientèle cible, etc.
          Plus votre description est précise, plus le post généré sera pertinent et fidèle à votre identité.
        </p>
        <div class="step-tip">
          💡 Exemple : « Société de 30 personnes spécialisée dans la cybersécurité pour les PME, basée à Bordeaux, fondée en 2019. »
        </div>
      </div>
    </div>

    <div class="step">
      <div class="step-num">3</div>
      <div class="step-body">
        <div class="step-title">Précisez le sujet du post</div>
        <p class="step-desc">
          Dans le champ <strong>« Brief »</strong>, indiquez de quoi parle ce post.
          Il peut s'agir d'un recrutement, d'un événement, d'un retour d'expérience client,
          d'une actualité produit, d'un conseil ou de tout autre sujet lié à votre activité.
        </p>
        <div class="step-tip">
          💡 Exemple : « Annonce de l'ouverture de notre nouveau bureau à Paris en septembre 2026. »
        </div>
      </div>
    </div>

    <div class="step">
      <div class="step-num">4</div>
      <div class="step-body">
        <div class="step-title">Choisissez votre ton d'écriture</div>
        <p class="step-desc">
          Sélectionnez le style qui correspond à l'image que vous souhaitez projeter.
          Cinq options sont disponibles :
        </p>
        <div class="tone-grid">
          <div class="tone-card">
            <span class="tone-emoji">👔</span>
            <div class="tone-name">Professionnel</div>
            <div class="tone-desc">Formel et rigoureux</div>
          </div>
          <div class="tone-card">
            <span class="tone-emoji">😊</span>
            <div class="tone-name">Décontracté</div>
            <div class="tone-desc">Chaleureux et accessible</div>
          </div>
          <div class="tone-card">
            <span class="tone-emoji">🚀</span>
            <div class="tone-name">Inspirant</div>
            <div class="tone-desc">Motivant et ambitieux</div>
          </div>
          <div class="tone-card">
            <span class="tone-emoji">🎓</span>
            <div class="tone-name">Expert</div>
            <div class="tone-desc">Pointu et pédagogue</div>
          </div>
          <div class="tone-card" style="grid-column: span 2;">
            <span class="tone-emoji">✍️</span>
            <div class="tone-name">Ton personnalisé</div>
            <div class="tone-desc">Décrivez vous-même le style souhaité</div>
          </div>
        </div>
      </div>
    </div>

    <div class="step">
      <div class="step-num">5</div>
      <div class="step-body">
        <div class="step-title">Générez et copiez votre post</div>
        <p class="step-desc">
          Cliquez sur le bouton <strong>« Générer »</strong> (ou appuyez sur <span class="badge">Ctrl + Entrée</span>).
          L'intelligence artificielle rédige le post en temps réel — vous voyez le texte s'afficher progressivement.
          Une fois la génération terminée, cliquez sur <strong>« Copier »</strong> pour copier le post
          dans votre presse-papiers, puis collez-le directement sur LinkedIn.
        </p>
      </div>
    </div>

  </div>

  <div class="page-footer">
    <span>Impalia · Guide d'utilisation · Confidentiel</span>
    <span>https://test-imp.a3s-securite.com</span>
  </div>
</div>


<!-- ═══════════════════════════════════════════════════════════
     PAGE 4 — RÉSULTATS, CONSEILS & FAQ
═══════════════════════════════════════════════════════════ -->
<div class="page inner">
  <div class="page-header">
    <div class="page-header-brand">
      <div class="page-header-logo">
        <svg viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
      </div>
      <span class="page-header-name">Impalia — Générateur de posts LinkedIn</span>
    </div>
    <span class="page-num">4 / 4</span>
  </div>

  <h2>Comprendre les <span class="accent">résultats</span></h2>
  <p class="lead">
    Une fois la génération terminée, deux éléments s'affichent sur la page.
  </p>

  <div class="card-grid">
    <div class="card" style="border-left: 3px solid #0077B5;">
      <h4>📝 Le post LinkedIn</h4>
      <p>
        Le texte du post, optimisé pour LinkedIn : accroche percutante, développement structuré,
        appel à l'action ou question finale. Le compteur de caractères en bas du post vous indique
        le nombre de caractères utilisés sur les 1 300 recommandés.
      </p>
    </div>
    <div class="card" style="border-left: 3px solid #7c3aed;">
      <h4>💡 La note d'intention</h4>
      <p>
        Un commentaire rédigé par l'IA qui explique les partis pris éditoriaux : pourquoi cette accroche,
        pourquoi ce ton, quel objectif de communication est visé. Très utile pour affiner
        vos prochaines demandes.
      </p>
    </div>
  </div>

  <div class="info-box">
    <p>
      <strong>Le post est entièrement modifiable.</strong> Le contenu généré est une base de travail.
      N'hésitez pas à le personnaliser, à ajuster le ton ou à ajouter des éléments spécifiques
      avant de le publier sur LinkedIn.
    </p>
  </div>

  <div class="section-divider"></div>

  <h3>Conseils pour de meilleurs résultats</h3>

  <div class="card-grid">
    <div class="card">
      <h4>🎯 Soyez précis dans votre brief</h4>
      <p>Un brief vague donne un post générique. Mentionnez des chiffres, des dates ou des noms concrets pour un résultat personnalisé.</p>
    </div>
    <div class="card">
      <h4>🔄 Testez plusieurs tons</h4>
      <p>Le bouton <strong>« Nouveau post »</strong> remet le formulaire à zéro en un clic. Essayez différents tons pour trouver celui qui vous convient le mieux.</p>
    </div>
    <div class="card">
      <h4>🌐 Disponible en anglais</h4>
      <p>Cliquez sur <strong>EN</strong> en haut à droite pour basculer l'interface et générer des posts en anglais, destinés à une audience internationale.</p>
    </div>
    <div class="card">
      <h4>✏️ Pensez à relire</h4>
      <p>L'IA peut parfois mentionner des informations approximatives. Relisez le post avant publication pour vous assurer qu'il reflète fidèlement votre actualité.</p>
    </div>
  </div>

  <div class="section-divider"></div>

  <h3>Questions fréquentes</h3>

  <div class="faq-item">
    <div class="faq-q">Mes données sont-elles confidentielles ?</div>
    <p class="faq-a">Les informations saisies sont utilisées uniquement pour générer le post. Elles ne sont pas stockées ni réutilisées à d'autres fins.</p>
  </div>

  <div class="faq-item">
    <div class="faq-q">Que faire si le post ne me convient pas ?</div>
    <p class="faq-a">Cliquez sur <strong>« Nouveau post »</strong> et relancez une génération en modifiant votre brief ou en changeant de ton. Chaque génération produit un résultat différent.</p>
  </div>

  <div class="faq-item">
    <div class="faq-q">L'outil fonctionne-t-il sur téléphone ?</div>
    <p class="faq-a">Oui, l'application est entièrement responsive et s'adapte aux écrans de smartphones et de tablettes.</p>
  </div>

  <div class="faq-item">
    <div class="faq-q">Puis-je voir une démonstration vidéo ?</div>
    <p class="faq-a">Une vidéo de démonstration est disponible à l'adresse <strong>https://test-imp.a3s-securite.com/demo</strong>. Elle présente l'ensemble du parcours utilisateur en situation réelle.</p>
  </div>

  <div class="warning-box">
    <p>
      <strong>Rappel :</strong> les posts générés par intelligence artificielle sont des suggestions.
      Impalia vous recommande de toujours les relire et, si nécessaire, de les adapter
      avant publication pour garantir l'exactitude des informations.
    </p>
  </div>

  <div class="page-footer">
    <span>Impalia · Guide d'utilisation · Confidentiel · Mai 2026</span>
    <span>https://test-imp.a3s-securite.com</span>
  </div>
</div>

</body>
</html>`;

// Write HTML to temp file
const htmlPath = join(__dirname, '..', 'impalia-guide.html');
writeFileSync(htmlPath, html, 'utf-8');

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage();

await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle' });

// Wait for fonts to load
await page.waitForTimeout(2000);

const pdfPath = join(__dirname, '..', 'impalia-guide.pdf');
await page.pdf({
  path: pdfPath,
  format: 'A4',
  printBackground: true,
  margin: { top: '0', right: '0', bottom: '0', left: '0' },
});

await browser.close();

// Cleanup temp HTML
import { unlinkSync } from 'fs';
try { unlinkSync(htmlPath); } catch {}

const { statSync } = await import('fs');
const size = (statSync(pdfPath).size / 1024).toFixed(0);
console.log(`\n✔  PDF généré : ${pdfPath}`);
console.log(`   Taille : ${size} Ko\n`);
