import { BookOpen, ShieldAlert, ExternalLink, ArrowRight, CheckCircle2 } from 'lucide-react';
import { SAHOJ_ENGLISH_URL, type AppTab } from '../types';

interface BeginnerGuideViewProps {
  onNavigateTab: (tab: AppTab) => void;
}

const STEPS = [
  {
    step: '01',
    titleEn: 'Pick One Practical Skill to Master',
    titleBn: 'যেকোনো একটি বাস্তবমুখী দক্ষতা বেছে নিন',
    descEn:
      'Start with high-demand digital skills like Graphic Design, Video Editing, Data Entry, Digital Marketing, or Web Development—or showcase your local trade such as Home Tuition, AC Repair, or Electrical work.',
    descBn:
      'একসাথে সব কিছু না শিখে গ্রাফিক ডিজাইন, ভিডিও এডিটিং, ডেটা এন্ট্রি, ওয়েব ডেভেলপমেন্ট অথবা আপনার স্থানীয় দক্ষতা (হোম টিউটর, ইলেকট্রিশিয়ান, এসি টেকনিশিয়ান) থেকে যেকোনো একটিতে দক্ষ হোন।',
  },
  {
    step: '02',
    titleEn: 'Build 3–5 Real Sample Works (Portfolio)',
    titleBn: '৩–৫টি বাস্তব কাজের নমুনা (পোর্টফোলিও) তৈরি করুন',
    descEn:
      'Clients hire proof, not promises. Create 3 clean sample designs, edited clips, spreadsheets, or websites and keep them in a Google Drive folder, Behance, or GitHub link.',
    descBn:
      'ক্লায়েন্ট কাজের প্রমাণ দেখতে চান। নিজের শেখা বিষয় দিয়ে ৩–৫টি ভালো মানের নমুনা কাজ তৈরি করে গুগল ড্রাইভ, বিহ্যান্স বা গিটহাবে সংরক্ষণ করুন।',
  },
  {
    step: '03',
    titleEn: 'Create Your Bilingual Skill Profile & AI Bio',
    titleBn: 'বাংলা ও ইংরেজিতে প্রোফাইল ও এআই বায়ো তৈরি করুন',
    descEn:
      'Use our AI Career Helper to write a clear Bangla + English bio and proposal, then publish your Skill Profile with your WhatsApp/phone and expected rate.',
    descBn:
      'আমাদের AI Career Helper ব্যবহার করে সুন্দর বাংলা ও ইংরেজি বায়ো এবং প্রপোজাল লিখুন, এরপর Skill Profiles-এ নিজের প্রোফাইল প্রকাশ করুন।',
  },
  {
    step: '04',
    titleEn: 'Improve Client Communication with Sahoj English',
    titleBn: 'সহজ ইংরেজি অ্যাপ দিয়ে ক্লায়েন্ট কমিউনিকেশন উন্নত করুন',
    descEn:
      'International and corporate clients value clear, polite English messages. Practice everyday freelancing English free using Mr. Al Amin’s Sahoj English app.',
    descBn:
      'দেশি-বিদেশি ক্লায়েন্টদের সাথে আত্মবিশ্বাসের সাথে কথা বলতে Mr. Al Amin-এর বিনামূল্যের Sahoj English অ্যাপ থেকে প্রতিদিন ইংরেজি অনুশীলন করুন।',
  },
];

export function BeginnerGuideView({ onNavigateTab }: BeginnerGuideViewProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          Beginner Guide · কাজ শুরুর গাইড
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          How to Start Freelancing &amp; Safe Job Hunting in Bangladesh
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          অনলাইন ফ্রিল্যান্সিং ও নিরাপদ কর্মসংস্থান শুরুর সহজ ধাপসমূহ — নতুনদের জন্য সম্পূর্ণ গাইডলাইন।
        </p>
      </div>

      {/* Safety Alert Card */}
      <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/40 p-6 space-y-2">
        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 font-bold text-base">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>Anti-Scam Golden Rules · প্রতারণা থেকে বাঁচার নিয়ম</span>
        </div>
        <ul className="space-y-1.5 text-sm text-amber-950 dark:text-amber-200">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
            <span>
              <strong>সতর্কতা: কোনো কাজের জন্য অগ্রিম টাকা দেবেন না।</strong> রেজিস্ট্রেশন ফি, জামানত বা ফরম ফি চাইলে সাথে সাথে এড়িয়ে চলুন।
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
            <span>
              Never share NID, bKash/Nagad PIN, or OTP codes with unverified strangers. Always verify the employer and prefer Verified (✓) listings.
            </span>
          </li>
        </ul>
      </div>

      {/* 4 Practical Steps */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {STEPS.map((item) => (
          <article
            key={item.step}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3"
          >
            <div className="font-mono-tabular text-xs font-bold text-emerald-700 dark:text-emerald-400">
              Step {item.step}
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {item.titleEn}
            </h2>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {item.titleBn}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {item.descEn}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
              {item.descBn}
            </p>
          </article>
        ))}
      </div>

      {/* Action Links */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <BookOpen className="w-4 h-4" />
            <span>Ready to Take Action? · এখনই শুরু করুন</span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Generate your profile bio with AI or download the free Sahoj English app.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('ai-helper')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
          >
            <span>Open AI Career Helper</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <a
            href={SAHOJ_ENGLISH_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
          >
            <span>Sahoj English App</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
