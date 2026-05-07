import { Link } from 'react-router-dom';

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-start px-4 py-12">
      {/* Header */}
      <div className="w-full max-w-5xl mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <svg className="w-7 h-7 text-blue-500" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
          </svg>
          <span className="text-white font-semibold text-lg tracking-tight">Impalia</span>
          <span className="text-slate-500 text-sm font-normal">— Générateur de posts LinkedIn</span>
        </div>
        <Link
          to="/"
          className="flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Essayer l'application
        </Link>
      </div>

      {/* Hero */}
      <div className="w-full max-w-5xl text-center mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3 tracking-tight">
          Démonstration de l'application
        </h1>
        <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          Générez des posts LinkedIn professionnels en quelques secondes grâce à l'intelligence artificielle.
          Renseignez votre contexte d'entreprise, décrivez votre sujet et choisissez votre ton.
        </p>
      </div>

      {/* Video player */}
      <div className="w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl shadow-black/60 border border-slate-800 bg-black">
        {/* Browser chrome */}
        <div className="bg-slate-900 px-4 py-2.5 flex items-center gap-2 border-b border-slate-800">
          <span className="w-3 h-3 rounded-full bg-red-500/80" />
          <span className="w-3 h-3 rounded-full bg-amber-500/80" />
          <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
          <div className="ml-3 flex-1 bg-slate-800 rounded-md px-3 py-1 text-xs text-slate-400 font-mono truncate">
            https://test-imp.a3s-securite.com
          </div>
        </div>
        <video
          src="/demo.mp4"
          controls
          autoPlay
          muted
          loop
          playsInline
          className="w-full block"
          style={{ aspectRatio: '16/10' }}
        />
      </div>

      {/* Feature highlights */}
      <div className="w-full max-w-5xl mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[
          {
            icon: (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
              </svg>
            ),
            title: 'Génération en temps réel',
            desc: 'Le contenu se construit mot par mot grâce au streaming IA, pour un retour immédiat.',
          },
          {
            icon: (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" />
              </svg>
            ),
            title: '5 tons d\'écriture',
            desc: 'Professionnel, casual, inspirant, expert ou ton personnalisé selon votre marque.',
          },
          {
            icon: (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            ),
            title: 'Note d\'intention incluse',
            desc: 'Chaque post est accompagné d\'une note éditoriale expliquant les choix rédactionnels.',
          },
        ].map(({ icon, title, desc }) => (
          <div key={title} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3">
              {icon}
            </div>
            <h3 className="text-white font-semibold text-sm mb-1.5">{title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="mt-12 mb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm px-6 py-3 rounded-xl transition-colors shadow-lg shadow-blue-900/30"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
          </svg>
          Essayer maintenant
        </Link>
      </div>

      <p className="text-slate-600 text-xs mt-6">© {new Date().getFullYear()} Impalia — Tous droits réservés</p>
    </div>
  );
}
