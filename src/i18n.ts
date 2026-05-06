import type { Lang } from './types';

export interface UiStrings {
  title: string;
  subtitle: string;
  fieldCompanyDescription: string;
  fieldCompanyDescriptionHint: string;
  fieldBrief: string;
  fieldBriefHint: string;
  fieldTone: string;
  toneOptions: Record<string, string>;
  fieldCustomTone: string;
  fieldCustomTonePlaceholder: string;
  submit: string;
  generating: string;
  resultTitle: string;
  copy: string;
  copied: string;
  noteTitle: string;
  fromCache: string;
  charCount: string;
  errorTitle: string;
  resetButton: string;
  companyDescriptionPlaceholder: string;
  briefPlaceholder: string;
  toggleDark: string;
  toggleLight: string;
  yourCompany: string;
  linkedinPreview: string;
  justNow: string;
  apiOk: string;
  apiDegraded: string;
  apiDown: string;
  formSection: string;
  ctrlEnterHint: string;
  validationRequired: string;
  validationCustomToneRequired: string;
  copyToast: string;
  noteToast: string;
}

const fr: UiStrings = {
  title: 'Générateur de post LinkedIn',
  subtitle: 'Décrivez votre entreprise, votre brief et le ton souhaité pour obtenir un post LinkedIn prêt à publier.',
  fieldCompanyDescription: 'Description de l\'entreprise',
  fieldCompanyDescriptionHint: 'Secteur, valeurs, ton de marque, cible. Maximum 2 000 caractères.',
  fieldBrief: 'Brief de publication',
  fieldBriefHint: 'Ce que le post doit communiquer. Maximum 500 caractères.',
  fieldTone: 'Ton de voix',
  toneOptions: {
    professional: 'Professionnel – Formel, structuré, crédible',
    casual: 'Décontracté – Accessible, chaleureux, humain',
    inspiring: 'Inspirant – Motivant, ambitieux, engageant',
    expert: 'Expert – Technique, précis, autoritaire',
    custom: 'Personnalisé – Saisir un ton libre',
  },
  fieldCustomTone: 'Ton personnalisé',
  fieldCustomTonePlaceholder: 'ex. bienveillant et direct',
  submit: 'Générer le post',
  generating: 'Génération en cours…',
  resultTitle: 'Post LinkedIn généré',
  copy: 'Copier',
  copied: 'Copié !',
  noteTitle: 'Note éditoriale',
  fromCache: 'Résultat depuis le cache.',
  charCount: 'caractères',
  errorTitle: 'Une erreur est survenue',
  resetButton: 'Réessayer',
  companyDescriptionPlaceholder:
    'TechFlow est une PME française spécialisée dans la transformation numérique des PME industrielles. Fondée en 2018, elle accompagne ses clients avec une approche pragmatique, centrée sur la valeur ajoutée immédiate.',
  briefPlaceholder:
    'Annonce de recrutement : nous cherchons un ingénieur DevOps senior pour renforcer notre équipe infrastructure.',
  toggleDark: 'Activer le mode sombre',
  toggleLight: 'Activer le mode clair',
  yourCompany: 'Votre entreprise',
  linkedinPreview: 'Aperçu LinkedIn',
  justNow: 'À l\'instant · 🌐',
  apiOk: 'API opérationnelle',
  apiDegraded: 'API dégradée (cache seul)',
  apiDown: 'API indisponible',
  formSection: 'Paramètres',
  ctrlEnterHint: 'Ctrl + Entrée pour générer',
  validationRequired: 'Ce champ est obligatoire.',
  validationCustomToneRequired: 'Saisissez un ton personnalisé.',
  copyToast: 'Post copié dans le presse-papiers\u202f!',
  noteToast: 'Note copiée dans le presse-papiers\u202f!',
};

const en: UiStrings = {
  title: 'LinkedIn Post Generator',
  subtitle: 'Describe your company, your brief, and the desired tone to get a LinkedIn post ready to publish.',
  fieldCompanyDescription: 'Company description',
  fieldCompanyDescriptionHint: 'Sector, values, brand tone, target audience. Maximum 2,000 characters.',
  fieldBrief: 'Publication brief',
  fieldBriefHint: 'What the post should communicate. Maximum 500 characters.',
  fieldTone: 'Tone of voice',
  toneOptions: {
    professional: 'Professional – Formal, structured, credible',
    casual: 'Casual – Accessible, warm, human',
    inspiring: 'Inspiring – Motivating, ambitious, engaging',
    expert: 'Expert – Technical, precise, authoritative',
    custom: 'Custom – Enter a free tone',
  },
  fieldCustomTone: 'Custom tone',
  fieldCustomTonePlaceholder: 'e.g. empathetic and bold',
  submit: 'Generate post',
  generating: 'Generating…',
  resultTitle: 'Generated LinkedIn post',
  copy: 'Copy',
  copied: 'Copied!',
  noteTitle: 'Editorial note',
  fromCache: 'Result served from cache.',
  charCount: 'characters',
  errorTitle: 'An error occurred',
  resetButton: 'Try again',
  companyDescriptionPlaceholder:
    'TechFlow is a French SME specialised in digital transformation for industrial SMEs. Founded in 2018, it supports its clients with a pragmatic approach focused on immediate added value.',
  briefPlaceholder:
    'Recruitment announcement: we are looking for a senior DevOps engineer to strengthen our infrastructure team.',
  toggleDark: 'Enable dark mode',
  toggleLight: 'Enable light mode',
  yourCompany: 'Your company',
  linkedinPreview: 'LinkedIn preview',
  justNow: 'Just now · 🌐',
  apiOk: 'API operational',
  apiDegraded: 'API degraded (cache only)',
  apiDown: 'API unavailable',
  formSection: 'Parameters',
  ctrlEnterHint: 'Ctrl + Enter to generate',
  validationRequired: 'This field is required.',
  validationCustomToneRequired: 'Please enter a custom tone.',
  copyToast: 'Post copied to clipboard!',
  noteToast: 'Note copied to clipboard!',
};

const strings: Record<Lang, UiStrings> = { fr, en };

export function t(lang: Lang): UiStrings {
  return strings[lang];
}
