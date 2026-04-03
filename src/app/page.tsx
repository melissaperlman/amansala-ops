import Link from 'next/link'

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f3ef] px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="mb-10 text-center">
          <h1
            className="text-4xl tracking-tight text-[#1a1a1a]"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            Amansala
          </h1>
          <p className="mt-1.5 text-sm text-[#8a857d]">
            Operations & Schedule
          </p>
        </div>

        <div className="space-y-4">
          {/* Staff Login */}
          <Link
            href="/login"
            className="group block rounded-2xl border border-[#e8e5df] bg-white px-6 py-5 shadow-sm transition-all hover:border-[#1a1a1a] hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#1a1a1a]">
                  Staff Login
                </h2>
                <p className="mt-0.5 text-sm text-[#8a857d]">
                  Room schedule & operations dashboard
                </p>
              </div>
              <span className="text-[#b0aa9f] transition-transform group-hover:translate-x-1">
                →
              </span>
            </div>
          </Link>

          {/* Schedule Builder */}
          <Link
            href="/schedule-builder"
            className="group block rounded-2xl border border-[#e8e5df] bg-white px-6 py-5 shadow-sm transition-all hover:border-[#3d7a7c] hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#1a1a1a]">
                  Schedule Builder
                </h2>
                <p className="mt-0.5 text-sm text-[#8a857d]">
                  For teachers — build & send your retreat schedule
                </p>
              </div>
              <span className="text-[#b0aa9f] transition-transform group-hover:translate-x-1">
                →
              </span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}
