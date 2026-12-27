import Link from "next/link";
import Logo from "./Logo";
import { Mail, Phone, MapPin } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300 dark:border-slate-800">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Multi-vendor digital marketplace for production-ready templates, UI kits, source code, illustrations, and e-books.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Marketplace</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li><Link href="/explore" className="hover:text-white">Explore Products</Link></li>
            <li><Link href="/become-seller" className="hover:text-white">Become a Seller</Link></li>
            <li><Link href="/compare" className="hover:text-white">Compare Assets</Link></li>
            <li><Link href="/about" className="hover:text-white">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Legal</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms & Conditions</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Connect</h3>
          <div className="mt-4 space-y-2.5 text-sm text-slate-400">
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-indigo-400" />
              <a href="mailto:support@pixelmart.dev" className="hover:text-white">
                support@pixelmart.dev
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-indigo-400" />
              <a href="tel:+8801700000000" className="hover:text-white">
                +880 1700-000000
              </a>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
              Dhaka, Bangladesh
            </p>
            <div className="flex items-center gap-4 pt-2">
              <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X" className="text-slate-400 transition hover:text-white">
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a href="https://github.com" target="_blank" rel="noreferrer" className="text-xs font-medium text-slate-400 hover:text-white">GitHub</a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="text-xs font-medium text-slate-400 hover:text-white">LinkedIn</a>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-800 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} PixelMart Digital Marketplace. All rights reserved.
      </div>
    </footer>
  );
}
