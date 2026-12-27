import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
      <svg className="h-9 w-9 shrink-0 shadow-sm" viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="navLogoGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4F46E5" />
            <stop offset="1" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#navLogoGrad)" />
        <path d="M20 46V18H35C41.5 18 46 22 46 28C46 34 41.5 38 35 38H27V46H20ZM27 32H34.5C37.5 32 39.2 30.4 39.2 28C39.2 25.6 37.5 24 34.5 24H27V32Z" fill="white" />
        <circle cx="46" cy="44" r="5" fill="#34D399" />
      </svg>
      <span>
        Pixel<span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">Mart</span>
      </span>
    </Link>
  );
}
