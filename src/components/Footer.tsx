import { BookOpen, ExternalLink, Mail, MapPin } from 'lucide-react';
import { SAHOJ_ENGLISH_URL, type AppTab } from '../types';

interface FooterProps {
  onSelectTab: (tab: AppTab) => void;
}

export function Footer({ onSelectTab }: FooterProps) {
  const handleNav = (tab: AppTab) => {
    onSelectTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Cross-Promotion Banner for Free English Learning App */}
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-emerald-950/30 p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Free Learning Companion · বিনামূল্যে ইংরেজি শিখুন</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Want to communicate confidently with international freelance clients?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              সহজ ইংরেজি (Sahoj English) অ্যাপের মাধ্যমে ঘরে বসে বিনামূল্যে প্র্যাকটিক্যাল ইংরেজি শিখুন — ফ্রিল্যান্সিং ও চাকরির ইন্টারভিউয়ের জন্য উপযোগী।
            </p>
          </div>
          <a
            href={SAHOJ_ENGLISH_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Learn English Free</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>

        {/* Owner Identity & AdSense-Ready Site Links */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-sm text-slate-600 dark:text-slate-300">
          <div className="space-y-1.5">
            <p className="font-bold text-slate-900 dark:text-white">
              Online Work · অনলাইন ওয়ার্ক <span className="text-xs font-normal text-slate-500 dark:text-slate-400">v2.0</span>
            </p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <span>
                Owner:{' '}
                <strong className="font-semibold text-slate-800 dark:text-slate-100">
                  Mr. Al Amin
                </strong>
              </span>
              <span aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                Charbakar, Debidwar, Cumilla, Chattogram, Bangladesh
              </span>
              <span aria-hidden="true">•</span>
              <a
                href="mailto:mda413699@gmail.com"
                className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline font-medium"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                mda413699@gmail.com
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => handleNav('find-work')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Find Work
            </button>
            <button
              type="button"
              onClick={() => handleNav('skill-profiles')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Skill Profiles
            </button>
            <button
              type="button"
              onClick={() => handleNav('guide')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Beginner Guide
            </button>
            <button
              type="button"
              onClick={() => handleNav('about')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => handleNav('privacy')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => handleNav('terms')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Terms &amp; Safety
            </button>
            <button
              type="button"
              onClick={() => handleNav('contact')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer text-emerald-700 dark:text-emerald-400 font-semibold"
            >
              Contact · অভিযোগ ও পরামর্শ
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
