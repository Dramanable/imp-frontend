import { useState, useCallback, useRef, useEffect, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { t } from './i18n';
import type { Lang, FormState, StreamEvent } from './types';
import './App.css';

// ─── Constants ────────────────────────────────────────────────────────────────────────────────

const API_BASE = '/api/v1';
const MAX_COMPANY_DESC = 2000;
const MAX_BRIEF = 500;
const MAX_POST = 1300;
const PREDEFINED_TONES = ['professional', 'casual', 'inspiring', 'expert'] as const;
type PredefinedTone = (typeof PREDEFINED_TONES)[number];

// ─── Types ───────────────────────────────────────────────────────────────────────────────────

type AppStatus    = 'idle' | 'generating' | 'done' | 'error';
type HealthStatus = 'unknown' | 'ok' | 'degraded' | 'down';

interface AppState {
  status: AppStatus;
  post: string;
  note: string;
  fromCache: boolean;
  errorMessage: string | null;
  errorCode: string | null;
}

interface FormErrors {
  companyDescription: string | null;
  brief: string | null;
  customTone: string | null;
}

interface TouchedFields {
  companyDescription: boolean;
  brief: boolean;
  customTone: boolean;
}

interface ToastState {
  message: string;
  exiting: boolean;
}

const INITIAL_APP: AppState = {
  status: 'idle',
  post: '',
  note: '',
  fromCache: false,
  errorMessage: null,
  errorCode: null,
};

const INITIAL_FORM: FormState = {
  companyDescription: '',
  brief: '',
  tone: 'professional',
  customTone: '',
};

const INITIAL_TOUCHED: TouchedFields = {
  companyDescription: false,
  brief: false,
  customTone: false,
};

// ─── SSE stream processor ─────────────────────────────────────────────────────────────────────

async function processStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  onChunk: (content: string) => void,
  onNote: (content: string) => void,
  onDone: (fromCache: boolean) => void,
  onError: (event: Extract<StreamEvent, { type: 'error' }>) => void,
): Promise<void> {
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';
      for (const block of blocks) {
        const dataLine = block.split('\n').find((l) => l.startsWith('data: '));
        if (dataLine == null) continue;
        const json = dataLine.slice(6).trim();
        if (!json) continue;
        try {
          const event = JSON.parse(json) as StreamEvent;
          switch (event.type) {
            case 'chunk':  onChunk(event.content);  break;
            case 'note':   onNote(event.content);   break;
            case 'done':   onDone(event.fromCache);  break;
            case 'error':  onError(event);           break;
          }
        } catch {
          // ignore malformed SSE payload
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

// ─── Theme helpers ──────────────────────────────────────────────────────────────────────────────

function getInitialDark(): boolean {
  try {
    const stored = localStorage.getItem('theme');
    if (stored === 'dark')  return true;
    if (stored === 'light') return false;
    return true; // dark by default
  } catch {
    return true; // dark by default
  }
}

// ─── Char-counter helpers ─────────────────────────────────────────────────────────────────────────

function charBarColor(len: number, max: number): string {
  if (len >= max)          return 'bg-red-500';
  if (len >= max * 0.9)   return 'bg-amber-400';
  return 'bg-[#0077B5]';
}

function charTextColor(len: number, max: number): string {
  if (len >= max)          return 'text-red-500 font-semibold';
  if (len >= max * 0.9)   return 'text-amber-500 dark:text-amber-400';
  return 'text-slate-400 dark:text-slate-500';
}

// ─── Tone label helpers ───────────────────────────────────────────────────────────────────────────

function toneName(label: string): string { return label.split(' – ')[0] ?? label; }
function toneDesc(label: string): string { return label.split(' – ')[1] ?? ''; }

// ─── Sub-components ───────────────────────────────────────────────────────────────────────────────────

function SpinnerIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function BoltIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
    </svg>
  );
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
    </svg>
  );
}

// Character counter with progress bar
interface CharCounterProps {
  len: number;
  max: number;
  hint?: string;
}
function CharCounter({ len, max, hint }: CharCounterProps) {
  const pct = Math.min(100, (len / max) * 100);
  return (
    <div className="mt-1.5 space-y-1.5">
      {hint != null && hint !== '' && (
        <p className="text-xs text-slate-400 dark:text-slate-500 leading-snug">{hint}</p>
      )}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
          <div
            className={`h-1 rounded-full transition-all duration-200 ${charBarColor(len, max)}`}
            style={{ width: `${pct.toFixed(1)}%` }}
          />
        </div>
        <span className={`text-xs tabular-nums flex-shrink-0 ${charTextColor(len, max)}`}>
          {len}&thinsp;/&thinsp;{max}
        </span>
      </div>
    </div>
  );
}

// Copy button
interface CopyButtonProps {
  disabled: boolean;
  copied: boolean;
  onCopy: () => void;
  labelCopy: string;
  labelCopied: string;
  size?: 'sm' | 'md';
  'data-testid'?: string;
}
function CopyButton({ disabled, copied, onCopy, labelCopy, labelCopied, size = 'sm', 'data-testid': testId }: CopyButtonProps) {
  const px = size === 'md' ? 'px-4 py-2' : 'px-3 py-1.5';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onCopy}
      data-testid={testId}
      className={`flex items-center gap-1.5 text-xs font-medium ${px} rounded-lg transition-all ${
        copied
          ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
          : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed'
      }`}
    >
      {copied ? (
        <>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          {labelCopied}
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
          </svg>
          {labelCopy}
        </>
      )}
    </button>
  );
}

// Health status indicator dot
const HEALTH_RING: Record<HealthStatus, string> = {
  unknown:  'bg-slate-300 dark:bg-slate-600',
  ok:       'bg-emerald-400 shadow-[0_0_6px_2px_rgba(52,211,153,0.45)]',
  degraded: 'bg-amber-400  shadow-[0_0_6px_2px_rgba(251,191,36,0.45)]',
  down:     'bg-red-500    shadow-[0_0_6px_2px_rgba(239,68,68,0.45)]',
};

const HEALTH_LABEL: Record<HealthStatus, { fr: string; en: string }> = {
  unknown:  { fr: 'Statut API inconnu',    en: 'API status unknown' },
  ok:       { fr: 'API opérationnelle', en: 'API operational'  },
  degraded: { fr: 'API dégradée',  en: 'API degraded'    },
  down:     { fr: 'API indisponible',       en: 'API unavailable'   },
};

function HealthDot({ status, lang }: { status: HealthStatus; lang: Lang }) {
  const label = HEALTH_LABEL[status][lang];
  return (
    <span
      role="status"
      aria-label={label}
      title={label}
      className={`inline-block w-2 h-2 rounded-full flex-shrink-0 transition-colors ${HEALTH_RING[status]}`}
    />
  );
}

// LinkedIn logo SVG
function LinkedInLogo({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

// Toast notification (clipboard copy feedback)
function Toast({ message, exiting }: { message: string; exiting: boolean }) {
  return (
    <div
      role="status"
      aria-live="assertive"
      className={`fixed bottom-6 right-4 sm:right-6 z-50 flex items-center gap-2.5 px-4 py-3
        bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900
        text-sm font-medium rounded-xl shadow-xl pointer-events-none
        ${exiting ? 'animate-toast-out' : 'animate-toast-in'}`}
    >
      <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
      </svg>
      {message}
    </div>
  );
}

// Inline field validation error
function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="flex items-center gap-1 text-xs text-red-500 dark:text-red-400 mt-1 animate-slide-down"
    >
      <svg className="w-3 h-3 flex-shrink-0" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z" />
        <path d="M7.002 11a1 1 0 1 1 2 0 1 1 0 0 1-2 0zM7.1 4.995a.905.905 0 1 1 1.8 0l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 4.995z" />
      </svg>
      {message}
    </p>
  );
}

// ─── Main App component ───────────────────────────────────────────────────────────────────────────────────

export default function App() {
  const [lang, setLang]               = useState<Lang>('fr');
  const [dark, setDark]               = useState<boolean>(getInitialDark);
  const [form, setForm]               = useState<FormState>(INITIAL_FORM);
  const [app,  setApp]                = useState<AppState>(INITIAL_APP);
  const [copiedField, setCopied]      = useState<'post' | 'note' | null>(null);
  const [health, setHealth]           = useState<HealthStatus>('unknown');
  const [touched, setTouched]         = useState<TouchedFields>(INITIAL_TOUCHED);
  const [submitShake, setSubmitShake] = useState(0);
  const [toast, setToast]             = useState<ToastState | null>(null);

  const abortRef          = useRef<AbortController | null>(null);
  const resultRef         = useRef<HTMLDivElement | null>(null);
  const formRef           = useRef<HTMLFormElement | null>(null);
  const toastTimerRef     = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastExitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Health check on mount ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);

    fetch('/api/v1/health', { signal: ctrl.signal })
      .then(async (r) => {
        clearTimeout(timer);
        if (cancelled) return;
        if (!r.ok) { setHealth('down'); return; }
        const body = (await r.json()) as Record<string, unknown>;
        if (cancelled) return;
        setHealth(body['redis'] === 'up' ? 'ok' : 'degraded');
      })
      .catch(() => {
        clearTimeout(timer);
        if (!cancelled) setHealth('down');
      });

    return () => {
      cancelled = true;
      ctrl.abort();
      clearTimeout(timer);
    };
  }, []);

  // ── Toast cleanup on unmount ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (toastTimerRef.current     != null) clearTimeout(toastTimerRef.current);
      if (toastExitTimerRef.current != null) clearTimeout(toastExitTimerRef.current);
    };
  }, []);

  // ── Derived state ─────────────────────────────────────────────────────────────────────────────

  const strings      = t(lang);
  const isGenerating = app.status === 'generating';
  const resolvedTone: string =
    form.tone === 'custom' ? form.customTone.trim() : form.tone;

  // Inline validation — null means the field is valid
  const errors: FormErrors = {
    companyDescription:
      form.companyDescription.trim().length === 0 ? strings.validationRequired : null,
    brief:
      form.brief.trim().length === 0 ? strings.validationRequired : null,
    customTone:
      form.tone === 'custom' && form.customTone.trim().length === 0
        ? strings.validationCustomToneRequired
        : null,
  };

  const hasErrors: boolean =
    errors.companyDescription != null ||
    errors.brief              != null ||
    errors.customTone         != null;

  const canSubmit: boolean = !hasErrors && !isGenerating;

  // Returns visible error only for touched fields
  const visibleError = (field: keyof FormErrors): string | null =>
    touched[field] ? errors[field] : null;

  // ── Dark mode toggle ─────────────────────────────────────────────────────────────────────────────

  const toggleDark = useCallback(() => {
    setDark((d) => {
      const next = !d;
      try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* unavailable */ }
      return next;
    });
  }, []);

  // ── Toast helper ────────────────────────────────────────────────────────────────────────────────

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current     != null) clearTimeout(toastTimerRef.current);
    if (toastExitTimerRef.current != null) clearTimeout(toastExitTimerRef.current);
    setToast({ message, exiting: false });
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => prev != null ? { ...prev, exiting: true } : null);
      toastExitTimerRef.current = setTimeout(() => setToast(null), 250);
    }, 2500);
  }, []);

  // ── Blur: mark field as touched to reveal its error ─────────────────────────────────────────────────

  const handleBlur = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  // ── Form submit ───────────────────────────────────────────────────────────────────────────────

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (isGenerating) return;

      // Validate: if any field invalid, expose all errors and shake button
      if (hasErrors) {
        setTouched({ companyDescription: true, brief: true, customTone: true });
        setSubmitShake((k) => k + 1);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setApp({
        status: 'generating',
        post: '',
        note: '',
        fromCache: false,
        errorMessage: null,
        errorCode: null,
      });
      setCopied(null);

      // Auto-scroll to results on all screen sizes
      setTimeout(
        () => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        80,
      );

      try {
        const response = await fetch(`${API_BASE}/linkedin-post/generate/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept-Language': lang,
            'X-Correlation-Id': crypto.randomUUID(),
          },
          body: JSON.stringify({
            companyDescription: form.companyDescription,
            brief: form.brief,
            tone: resolvedTone,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errorMessage = `HTTP ${response.status}`;
          let errorCode: string | null = null;
          try {
            const body = (await response.json()) as Record<string, unknown>;
            if (typeof body['message'] === 'string') errorMessage = body['message'];
            if (typeof body['error']   === 'string') errorCode   = body['error'];
          } catch {
            // keep default message
          }
          setApp((prev) => ({ ...prev, status: 'error', errorMessage, errorCode }));
          return;
        }

        if (response.body == null) {
          setApp((prev) => ({
            ...prev,
            status: 'error',
            errorMessage: lang === 'fr'
              ? 'Aucune réponse reçue du serveur.'
              : 'No response body received from the server.',
            errorCode: null,
          }));
          return;
        }

        const reader = response.body.getReader();
        let streamDone = false;

        await processStream(
          reader,
          (content) => { setApp((prev) => ({ ...prev, post: prev.post + content })); },
          (content) => { setApp((prev) => ({ ...prev, note: content })); },
          (fromCache) => {
            streamDone = true;
            setApp((prev) => ({ ...prev, status: 'done', fromCache }));
          },
          (event) => {
            streamDone = true;
            setApp((prev) => ({
              ...prev,
              status: 'error',
              errorMessage: event.message,
              errorCode: event.code,
            }));
          },
        );

        if (!streamDone) {
          setApp((prev) =>
            prev.status === 'generating' ? { ...prev, status: 'done' } : prev,
          );
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message = err instanceof Error ? err.message : 'Unknown error';
        setApp((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: message,
          errorCode: null,
        }));
      }
    },
    [isGenerating, hasErrors, form, lang, resolvedTone],
  );

  // ── Reset ───────────────────────────────────────────────────────────────────────────────────────

  const handleReset = useCallback(() => {
    abortRef.current?.abort();
    setApp(INITIAL_APP);
    setCopied(null);
    setTouched(INITIAL_TOUCHED);
    setSubmitShake(0);
  }, []);

  // ── Copy to clipboard with toast ───────────────────────────────────────────────────────────────

  const handleCopy = useCallback(async (field: 'post' | 'note', text: string) => {
    // Optimistic UI update — feedback shown immediately regardless of clipboard availability
    setCopied(field);
    setTimeout(() => setCopied((f) => (f === field ? null : f)), 2000);
    showToast(field === 'post' ? strings.copyToast : strings.noteToast);
    // Best-effort clipboard write
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard API unavailable in this environment — UI feedback already shown
    }
  }, [showToast, strings.copyToast, strings.noteToast]);

  // ── Keyboard shortcut: Ctrl/Cmd + Enter ────────────────────────────────────────────────────────────

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLFormElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isGenerating) {
        formRef.current?.requestSubmit();
      }
    },
    [isGenerating],
  );

  // ─── Render ───────────────────────────────────────────────────────────────────────────────────────

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 font-sans transition-colors duration-200">

        {/* ── Sticky header ──────────────────────────────────────────────────────────── */}
        <header className="sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">

            {/* Logo + title */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 bg-[#0077B5] rounded-lg flex items-center justify-center flex-shrink-0">
                <LinkedInLogo className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm truncate hidden sm:block">
                {strings.title}
              </span>
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-2 flex-shrink-0">

              {/* Health dot */}
              <HealthDot status={health} lang={lang} />

              {/* Demo link */}
              <Link
                to="/demo"
                className="hidden sm:flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
                </svg>
                {lang === 'fr' ? 'Démo' : 'Demo'}
              </Link>

              {/* Language switcher */}
              <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
                {(['fr', 'en'] as Lang[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    aria-pressed={lang === l}
                    aria-label={`Langue\u202f: ${l.toUpperCase()}`}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wide transition-all ${
                      lang === l
                        ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm'
                        : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>

              {/* Dark mode toggle */}
              <button
                type="button"
                onClick={toggleDark}
                aria-label={dark ? strings.toggleLight : strings.toggleDark}
                title={dark ? strings.toggleLight : strings.toggleDark}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                {dark
                  ? <SunIcon  className="w-4 h-4" />
                  : <MoonIcon className="w-4 h-4" />
                }
              </button>
            </div>
          </div>
        </header>

        {/* ── Main content ────────────────────────────────────────────────────────────── */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

          {/* Hero */}
          <div className="text-center max-w-2xl mx-auto mb-10 animate-fade-in">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight mb-3">
              {strings.title}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-base sm:text-lg leading-relaxed">
              {strings.subtitle}
            </p>
          </div>

          {/* Two-column grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

            {/* ═══ Form card (sticky sidebar on desktop) ═════════════════════════════════════════════ */}
            <div className="lg:sticky lg:top-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm dark:shadow-slate-900/50 overflow-hidden animate-fade-in">

              <div className="px-6 sm:px-8 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{strings.formSection}</h2>
                <span className="text-xs text-slate-400 dark:text-slate-600 hidden sm:block">
                  {strings.ctrlEnterHint}
                </span>
              </div>

              <form
                ref={formRef}
                onSubmit={handleSubmit}
                onKeyDown={handleKeyDown}
                noValidate
                className="px-6 sm:px-8 py-6 flex flex-col gap-6"
              >
                {/* Company description */}
                <div className="animate-fade-in stagger-1">
                  <label htmlFor="companyDesc" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {strings.fieldCompanyDescription}
                    <span className="text-red-400 ml-1" aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="companyDesc"
                    aria-invalid={visibleError('companyDescription') != null}
                    aria-describedby={visibleError('companyDescription') != null ? 'companyDesc-error' : undefined}
                    onBlur={() => handleBlur('companyDescription')}
                    className={`w-full min-h-[140px] px-4 py-3 rounded-xl border focus:ring-2 outline-none text-slate-800 dark:text-slate-200 text-sm resize-y transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600 disabled:bg-slate-50 dark:disabled:bg-slate-900 disabled:text-slate-400 dark:disabled:text-slate-600 bg-white dark:bg-slate-800 ${
                      visibleError('companyDescription') != null
                        ? 'border-red-400 dark:border-red-500 focus:border-red-400 dark:focus:border-red-500 focus:ring-red-100 dark:focus:ring-red-900/30'
                        : 'border-slate-200 dark:border-slate-700 focus:border-blue-400 dark:focus:border-blue-500 focus:ring-blue-100 dark:focus:ring-blue-900/30'
                    }`}
                    maxLength={MAX_COMPANY_DESC}
                    placeholder={strings.companyDescriptionPlaceholder}
                    value={form.companyDescription}
                    disabled={isGenerating}
                    onChange={(e) => setForm((f) => ({ ...f, companyDescription: e.target.value }))}
                  />
                  {visibleError('companyDescription') != null && (
                    <FieldError id="companyDesc-error" message={visibleError('companyDescription')!} />
                  )}
                  <CharCounter
                    len={form.companyDescription.length}
                    max={MAX_COMPANY_DESC}
                    hint={strings.fieldCompanyDescriptionHint}
                  />
                </div>

                {/* Brief */}
                <div className="animate-fade-in stagger-2">
                  <label htmlFor="brief" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {strings.fieldBrief}
                    <span className="text-red-400 ml-1" aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="brief"
                    aria-invalid={visibleError('brief') != null}
                    aria-describedby={visibleError('brief') != null ? 'brief-error' : undefined}
                    onBlur={() => handleBlur('brief')}
                    className={`w-full min-h-[100px] px-4 py-3 rounded-xl border focus:ring-2 outline-none text-slate-800 dark:text-slate-200 text-sm resize-y transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600 disabled:bg-slate-50 dark:disabled:bg-slate-900 disabled:text-slate-400 dark:disabled:text-slate-600 bg-white dark:bg-slate-800 ${
                      visibleError('brief') != null
                        ? 'border-red-400 dark:border-red-500 focus:border-red-400 dark:focus:border-red-500 focus:ring-red-100 dark:focus:ring-red-900/30'
                        : 'border-slate-200 dark:border-slate-700 focus:border-blue-400 dark:focus:border-blue-500 focus:ring-blue-100 dark:focus:ring-blue-900/30'
                    }`}
                    maxLength={MAX_BRIEF}
                    placeholder={strings.briefPlaceholder}
                    value={form.brief}
                    disabled={isGenerating}
                    onChange={(e) => setForm((f) => ({ ...f, brief: e.target.value }))}
                  />
                  {visibleError('brief') != null && (
                    <FieldError id="brief-error" message={visibleError('brief')!} />
                  )}
                  <CharCounter
                    len={form.brief.length}
                    max={MAX_BRIEF}
                    hint={strings.fieldBriefHint}
                  />
                </div>

                {/* Tone selector */}
                <fieldset className="animate-fade-in stagger-3">
                  <legend className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    {strings.fieldTone}
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {PREDEFINED_TONES.map((tone: PredefinedTone) => {
                      const label  = strings.toneOptions[tone] ?? tone;
                      const active = form.tone === tone;
                      return (
                        <label
                          key={tone}
                          className={`flex flex-col gap-0.5 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all duration-150 select-none ${
                            active
                              ? 'border-blue-400 dark:border-blue-600 bg-blue-50 dark:bg-blue-950/30 scale-[1.01]'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          } ${isGenerating ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                          <input
                            type="radio"
                            name="tone"
                            value={tone}
                            checked={active}
                            disabled={isGenerating}
                            onChange={() => setForm((f) => ({ ...f, tone }))}
                            className="sr-only"
                          />
                          <span className={`font-semibold text-xs ${active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>
                            {toneName(label)}
                          </span>
                          <span className={`text-xs leading-tight ${active ? 'text-blue-400 dark:text-blue-500' : 'text-slate-400 dark:text-slate-500'}`}>
                            {toneDesc(label)}
                          </span>
                        </label>
                      );
                    })}

                    {/* Custom tone card */}
                    {(() => {
                      const active = form.tone === 'custom';
                      const label  = strings.toneOptions['custom'] ?? 'Custom';
                      return (
                        <label
                          className={`col-span-2 flex items-center gap-3 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all duration-150 select-none ${
                            active
                              ? 'border-blue-400 dark:border-blue-600 bg-blue-50 dark:bg-blue-950/30'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          } ${isGenerating ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                          <input
                            type="radio"
                            name="tone"
                            value="custom"
                            checked={active}
                            disabled={isGenerating}
                            onChange={() => setForm((f) => ({ ...f, tone: 'custom' }))}
                            className="sr-only"
                          />
                          <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 transition-colors ${active ? 'border-blue-500 bg-blue-500 dark:border-blue-400 dark:bg-blue-400' : 'border-slate-300 dark:border-slate-600'}`} />
                          <span>
                            <span className={`block font-semibold text-xs ${active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>
                              {toneName(label)}
                            </span>
                            <span className={`block text-xs ${active ? 'text-blue-400 dark:text-blue-500' : 'text-slate-400 dark:text-slate-500'}`}>
                              {toneDesc(label)}
                            </span>
                          </span>
                        </label>
                      );
                    })()}
                  </div>

                  {/* Custom tone text input */}
                  {form.tone === 'custom' && (
                    <div className="mt-2 animate-slide-down">
                      <input
                        id="customTone"
                        type="text"
                        aria-invalid={visibleError('customTone') != null}
                        aria-describedby={visibleError('customTone') != null ? 'customTone-error' : undefined}
                        onBlur={() => handleBlur('customTone')}
                        className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 outline-none text-slate-800 dark:text-slate-200 text-sm transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600 disabled:bg-slate-50 dark:disabled:bg-slate-900 bg-white dark:bg-slate-800 ${
                          visibleError('customTone') != null
                            ? 'border-red-400 dark:border-red-500 focus:border-red-400 dark:focus:border-red-500 focus:ring-red-100 dark:focus:ring-red-900/30'
                            : 'border-slate-200 dark:border-slate-700 focus:border-blue-400 dark:focus:border-blue-500 focus:ring-blue-100 dark:focus:ring-blue-900/30'
                        }`}
                        placeholder={strings.fieldCustomTonePlaceholder}
                        value={form.customTone}
                        disabled={isGenerating}
                        maxLength={100}
                        aria-label={strings.fieldCustomTone}
                        onChange={(e) => setForm((f) => ({ ...f, customTone: e.target.value }))}
                      />
                      {visibleError('customTone') != null && (
                        <FieldError id="customTone-error" message={visibleError('customTone')!} />
                      )}
                    </div>
                  )}
                </fieldset>

                {/* Submit */}
                <div className="animate-fade-in stagger-4">
                  <button
                    type="submit"
                    key={submitShake}
                    disabled={isGenerating}
                    className={`w-full py-3 px-6 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
                      isGenerating
                        ? 'bg-[#0077B5]/80 text-white cursor-wait'
                        : canSubmit
                          ? 'bg-[#0077B5] hover:bg-[#005f91] active:scale-[0.98] text-white shadow-md hover:shadow-lg'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600'
                    } ${submitShake > 0 ? 'animate-shake' : ''}`}
                  >
                    {isGenerating ? (
                      <>
                        <SpinnerIcon className="w-4 h-4 animate-spin" />
                        {strings.generating}
                      </>
                    ) : (
                      <>
                        <BoltIcon className="w-4 h-4" />
                        {strings.submit}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* ═══ Results column ════════════════════════════════════════════════════════════ */}
            <div ref={resultRef} className="flex flex-col gap-4 scroll-mt-20">

              {/* Idle placeholder */}
              {app.status === 'idle' && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm p-8 flex flex-col items-center text-center animate-slide-up">
                  <div className="w-14 h-14 bg-blue-50 dark:bg-blue-950/30 rounded-2xl flex items-center justify-center mb-5">
                    <LinkedInLogo className="w-8 h-8 text-[#0077B5]" />
                  </div>
                  <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    {lang === 'fr' ? 'Votre post apparaîtra ici' : 'Your post will appear here'}
                  </h3>
                  <p className="text-sm text-slate-400 dark:text-slate-500 max-w-xs leading-relaxed">
                    {lang === 'fr'
                      ? 'Remplissez le formulaire et cliquez sur « Générer le post ».'
                      : 'Fill in the form and click “Generate post”.'}
                  </p>
                  <div className="mt-6 grid grid-cols-3 gap-3 w-full max-w-xs">
                    {(
                      [
                        { emoji: '✍️', label: lang === 'fr' ? 'Décrivez' : 'Describe' },
                        { emoji: '🎯', label: lang === 'fr' ? 'Briefez'   : 'Brief'    },
                        { emoji: '🚀', label: lang === 'fr' ? 'Publiez'   : 'Publish'  },
                      ] as const
                    ).map(({ emoji, label }) => (
                      <div key={label} className="flex flex-col items-center gap-1.5 bg-slate-50 dark:bg-slate-800 rounded-xl p-3">
                        <span className="text-xl" role="img" aria-hidden="true">{emoji}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Error card */}
              {app.status === 'error' && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-red-100 dark:border-red-900/40 shadow-sm overflow-hidden animate-slide-up">
                  <div className="px-6 py-4 border-b border-red-50 dark:border-red-900/30 flex items-center gap-3">
                    <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-4 h-4 text-red-500 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                      </svg>
                    </div>
                    <h2 className="font-semibold text-red-700 dark:text-red-400 text-sm">{strings.errorTitle}</h2>
                  </div>
                  <div className="px-6 py-5">
                    <p className="text-sm text-red-600 dark:text-red-400 leading-relaxed">{app.errorMessage}</p>
                    {app.errorCode != null && (
                      <code className="text-xs text-red-400 dark:text-red-500 font-mono block mt-2 bg-red-50 dark:bg-red-950/30 px-2 py-1 rounded-lg">
                        {app.errorCode}
                      </code>
                    )}
                    <button
                      type="button"
                      onClick={handleReset}
                      className="mt-4 w-full py-2.5 px-4 rounded-xl border border-red-200 dark:border-red-800/60 text-red-600 dark:text-red-400 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                    >
                      {strings.resetButton}
                    </button>
                  </div>
                </div>
              )}

              {/* Generating / Done — LinkedIn preview + editorial note */}
              {(app.status === 'generating' || app.status === 'done') && (
                <>
                  {/* LinkedIn post preview card */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm overflow-hidden animate-slide-up">

                    {/* Card header */}
                    <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <h2 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{strings.linkedinPreview}</h2>
                      <div className="flex items-center gap-2">
                        {app.fromCache && (
                          <span className="text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 px-2 py-0.5 rounded-full font-medium">
                            {strings.fromCache}
                          </span>
                        )}
                        {isGenerating && (
                          <span className="flex items-center gap-1.5 text-xs text-blue-500 dark:text-blue-400 font-medium" role="status" aria-live="polite">
                            <SpinnerIcon className="w-3 h-3 animate-spin" />
                            {strings.generating}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Fake LinkedIn author row */}
                    <div className="px-5 pt-4 pb-3 flex items-start gap-3 border-b border-slate-50 dark:border-slate-800/50">
                      <div className="w-11 h-11 bg-[#0077B5] rounded-lg flex items-center justify-center flex-shrink-0">
                        <LinkedInLogo className="w-6 h-6 text-white" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm leading-tight">{strings.yourCompany}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-tight mt-0.5 truncate">
                          {lang === 'fr' ? 'PME française · Secteur' : 'French SME · Sector'}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{strings.justNow}</p>
                      </div>
                    </div>

                    {/* Post body */}
                    <div
                      className="px-5 py-4 min-h-[120px]"
                      role="region"
                      aria-label={strings.resultTitle}
                      aria-live="polite"
                      aria-atomic="false"
                    >
                      <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {app.post}
                        {isGenerating && app.post === '' && (
                          <span className="inline-flex gap-1 mt-1" aria-hidden="true">
                            {[0, 1, 2].map((i) => (
                              <span
                                key={i}
                                className="inline-block w-1.5 h-1.5 bg-blue-400 dark:bg-blue-500 rounded-full"
                                style={{ animation: `blink 1.2s ${i * 0.2}s step-end infinite` }}
                              />
                            ))}
                          </span>
                        )}
                        {isGenerating && app.post !== '' && (
                          <span
                            className="inline-block w-0.5 h-[1.1em] bg-blue-500 ml-0.5 align-middle"
                            style={{ animation: 'blink 1s step-end infinite' }}
                            aria-hidden="true"
                          />
                        )}
                      </p>
                    </div>

                    {/* Char counter + copy */}
                    <div className="px-5 pb-4 flex items-center justify-between">
                      <div className="flex-1 mr-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                            <div
                              className={`h-1 rounded-full transition-all duration-200 ${charBarColor(app.post.length, MAX_POST)}`}
                              style={{ width: `${Math.min(100, (app.post.length / MAX_POST) * 100).toFixed(1)}%` }}
                            />
                          </div>
                          <span className={`text-xs tabular-nums flex-shrink-0 ${charTextColor(app.post.length, MAX_POST)}`}>
                            {app.post.length}&thinsp;/&thinsp;{MAX_POST} {strings.charCount}
                          </span>
                        </div>
                      </div>
                      <CopyButton
                        disabled={isGenerating || !app.post}
                        copied={copiedField === 'post'}
                        onCopy={() => handleCopy('post', app.post)}
                        labelCopy={strings.copy}
                        labelCopied={strings.copied}
                        data-testid="copy-post"
                      />
                    </div>

                    {/* LinkedIn-style action bar (done state) */}
                    {app.status === 'done' && (
                      <div className="px-5 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-5 animate-fade-in">
                        {[
                          { icon: '👍', label: lang === 'fr' ? "J'aime"    : 'Like'    },
                          { icon: '💬', label: lang === 'fr' ? 'Commenter' : 'Comment' },
                          { icon: '🔁', label: lang === 'fr' ? 'Partager'  : 'Share'   },
                        ].map(({ icon, label }) => (
                          <button
                            key={label}
                            type="button"
                            tabIndex={-1}
                            aria-hidden="true"
                            className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 hover:text-[#0077B5] dark:hover:text-blue-400 transition-colors py-1"
                          >
                            <span className="text-base">{icon}</span>
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Editorial intention note card */}
                  <div className="bg-amber-50/60 dark:bg-amber-950/10 rounded-2xl border border-amber-100 dark:border-amber-900/30 shadow-sm overflow-hidden animate-slide-up stagger-1">
                    <div className="px-5 py-3.5 border-b border-amber-100 dark:border-amber-900/20 flex items-center justify-between">
                      <h2 className="font-semibold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-2">
                        <svg className="w-4 h-4 text-amber-500 dark:text-amber-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18" />
                        </svg>
                        {strings.noteTitle}
                      </h2>
                      {app.note !== '' && (
                        <CopyButton
                          disabled={false}
                          copied={copiedField === 'note'}
                          onCopy={() => handleCopy('note', app.note)}
                          labelCopy={strings.copy}
                          labelCopied={strings.copied}
                          data-testid="copy-note"
                        />
                      )}
                    </div>
                    <div
                      className="px-5 py-4 min-h-[70px] flex items-start"
                      role="region"
                      aria-label={strings.noteTitle}
                      aria-live="polite"
                    >
                      {app.note !== '' ? (
                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{app.note}</p>
                      ) : (
                        <div className="flex items-center gap-2 text-xs text-amber-500 dark:text-amber-400" aria-live="polite">
                          <SpinnerIcon className="w-3.5 h-3.5 animate-spin" />
                          {strings.generating}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Reset button (done state only) */}
                  {app.status === 'done' && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center justify-center gap-2 animate-fade-in"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                      </svg>
                      {strings.resetButton}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </main>

        {/* ── Footer ──────────────────────────────────────────────────────────────────────────────────── */}
        <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-8 border-t border-slate-100 dark:border-slate-800 mt-4">
          <p className="text-center text-xs text-slate-400 dark:text-slate-500">
            {lang === 'fr'
              ? 'Contenu généré par IA — Vérifiez et personnalisez avant publication.'
              : 'AI-generated content — Review and personalise before publishing.'}
          </p>
        </footer>

        {/* ── Toast notification ──────────────────────────────────────────────────────────────── */}
        {toast != null && <Toast message={toast.message} exiting={toast.exiting} />}
      </div>
    </div>
  );
}
