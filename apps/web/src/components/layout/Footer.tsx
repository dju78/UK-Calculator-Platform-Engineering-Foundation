import Link from 'next/link';
import { categoryPath } from '@/lib/site';

export function Footer({ categories = [] }: { categories?: string[] }) {
  return (
    <footer className="uk-footer mt-auto py-10 md:py-12 no-print">
      <div className="uk-container">
        {categories.length > 0 && (
          <div className="uk-footer-categories">
            <h2 className="font-bold text-base mb-3">Explore calculator categories</h2>
            <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2">
              {categories.map(category => <li key={category}><Link href={categoryPath(category)} prefetch={false}>{category}</Link></li>)}
            </ul>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">About</h3>
            <ul className="space-y-2 text-sm text-slate-200">
              <li><Link href="/about" className="hover:text-white hover:underline">About</Link></li>
              <li><Link href="/for-organisations" className="hover:text-white hover:underline">For Organisations</Link></li>
              <li><Link href="/how-we-check-our-figures" className="hover:text-white hover:underline">How We Check Our Figures</Link></li>
              <li><Link href="/editorial-policy" className="hover:text-white hover:underline">Editorial Policy</Link></li>
              <li><Link href="/updates" className="hover:text-white hover:underline">Updates</Link></li>
              <li><Link href="/contact" className="hover:text-white hover:underline">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Legal</h3>
            <ul className="space-y-2 text-sm text-slate-200">
              <li><Link href="/privacy" className="hover:text-white hover:underline">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white hover:underline">Terms of Use</Link></li>
              <li><Link href="/disclaimer" className="hover:text-white hover:underline">Disclaimer</Link></li>
              <li><Link href="/commercial-disclosure" className="hover:text-white hover:underline">Commercial Disclosure</Link></li>
              <li><Link href="/accessibility" className="hover:text-white hover:underline">Accessibility Statement</Link></li>
            </ul>
          </div>
          <div className="md:col-span-2 text-sm text-slate-200">
            <div className="mb-2">
              <p className="font-semibold text-white">UK Calculator Platform</p>
              <p className="text-xs font-medium text-slate-300">A Jomovate Digital Product</p>
            </div>
            <p className="text-xs text-slate-300">
              &copy; {new Date().getFullYear()} UK Calculator Platform. All rights reserved.
            </p>
            <p className="text-xs text-slate-300 mt-1">
              Developed by Jomovate Digital Labs.
            </p>
            <p className="mt-2 text-slate-300 leading-relaxed text-xs">
              The calculators and information provided on this platform are for illustrative purposes only and do not constitute professional financial, tax, or legal advice.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
