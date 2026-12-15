export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
        AI Resume Intelligence Agent
      </p>
      <h1 className="mt-4 text-5xl font-semibold tracking-tight text-slate-950">
        Negu AI
      </h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-slate-600">
        The Phase 1 development foundation is running. Resume features will be
        added in the approved roadmap phases.
      </p>
      <a
        className="mt-8 w-fit rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        href="/api/health"
      >
        Frontend health check
      </a>
    </main>
  );
}

