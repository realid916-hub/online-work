import { useState, type FormEvent } from 'react';
import {
  Info,
  ShieldCheck,
  FileText,
  Send,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Mail,
} from 'lucide-react';
import { submitContactMessage } from '../services/marketplaceService';
import { SAHOJ_ENGLISH_URL } from '../types';

export function AboutUsView() {
  return (
    <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <Info className="w-4 h-4" />
          <span>About Us · আমাদের সম্পর্কে</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          About Online Work (অনলাইন ওয়ার্ক)
        </h1>
      </div>

      <div className="space-y-4 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <p>
          <strong>Online Work (অনলাইন ওয়ার্ক)</strong> is a community-driven bilingual (Bangla + English) employment and freelancing platform founded by <strong>Mr. Al Amin</strong> in Charbakar, Debidwar, Cumilla, Bangladesh.
        </p>
        <p>
          আমাদের লক্ষ্য হলো বাংলাদেশের তরুণ ফ্রিল্যান্সার, অফিস চাকরিপ্রার্থী এবং স্থানীয় দক্ষ কর্মীদের (যেমন হোম টিউটর, ইলেকট্রিশিয়ান, এসি টেকনিশিয়ান, দর্জি, ড্রাইভার) জন্য একটি সহজ, দালালমুক্ত এবং বিশ্বস্ত ডিজিটাল মাধ্যম তৈরি করা।
        </p>
        <p>
          Every job submission goes through owner moderation to reduce spam, and verified listings receive a clear <strong>✓ Verified</strong> indicator. Alongside job matching, our free AI Career Helper and our companion{' '}
          <a
            href={SAHOJ_ENGLISH_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
          >
            Sahoj English
          </a>{' '}
          learning app help beginners improve their communication and client proposals.
        </p>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-start gap-2">
          <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span>
            <strong>Address:</strong> Charbakar, Debidwar, Cumilla, Chattogram, Bangladesh
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Mail className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span>
            <strong>Owner Email:</strong>{' '}
            <a href="mailto:mda413699@gmail.com" className="text-emerald-700 dark:text-emerald-400 hover:underline">
              mda413699@gmail.com
            </a>
          </span>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPolicyView() {
  return (
    <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="w-4 h-4" />
          <span>Privacy Policy · গোপনীয়তা নীতি</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Privacy Policy
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Last updated: December 2026</p>
      </div>

      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Information We Collect</h2>
          <p>
            When you sign in using Google or Email via Firebase Authentication, we store your display name, email address, and optional profile photo in our secured Firestore database solely to identify your submissions and moderation status.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">2. Public Job &amp; Skill Listings</h2>
          <p>
            Contact numbers, WhatsApp handles, or emails you explicitly enter into a Job Post or Skill Profile are displayed publicly so potential clients or employers can reach you directly. Do not publish sensitive personal documents (NID, passwords, bank PINs).
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">3. Local Storage, Cookies &amp; Advertising</h2>
          <p>
            We use browser <code>localStorage</code> to remember your saved bookmarks, light/dark theme preference, and local fallback reviews. Third-party advertising partners (such as Google AdSense, if enabled) may use cookies to display relevant non-intrusive ads. You can manage cookie settings in your browser at any time.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">4. Data Removal Requests</h2>
          <p>
            You may delete your own job posts or skill profile directly from the “Post” tab, or email{' '}
            <a href="mailto:mda413699@gmail.com" className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium">
              mda413699@gmail.com
            </a>{' '}
            for complete account data removal.
          </p>
        </section>
      </div>
    </div>
  );
}

export function TermsSafetyView() {
  return (
    <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <FileText className="w-4 h-4" />
          <span>Terms &amp; Safety Rules · শর্তাবলি ও নিরাপত্তা</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Terms of Use &amp; Safety Rules
        </h1>
      </div>

      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <div className="p-4 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-medium">
          সতর্কতা: কোনো কাজের জন্য অগ্রিম টাকা দেবেন না। যাচাই করে যোগাযোগ করুন। Online Work never charges job seekers to apply for work.
        </div>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Honest &amp; Legal Listings</h2>
          <p>
            Employers and freelancers must provide truthful job descriptions, realistic budgets, and valid contact details. Fake offers, multi-level marketing scams, advance-fee schemes, or misleading advertisements are strictly prohibited and removed immediately.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">2. Independent Verification</h2>
          <p>
            Online Work serves as an open directory and connector. While the site owner moderates submissions and issues ✓ Verified indicators where confirmed, both hirers and workers are responsible for verifying agreements, deliverables, and payments independently.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">3. Moderation Authority</h2>
          <p>
            The owner administrator reserves the right to reject, edit, or delete any listing, skill profile, or review that violates safety guidelines or community respect.
          </p>
        </section>
      </div>
    </div>
  );
}

export function ContactUsView() {
  const [name, setName] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await submitContactMessage({ name, emailOrPhone, subject, message });
      setName('');
      setEmailOrPhone('');
      setSubject('');
      setMessage('');
      setFeedback({
        type: 'success',
        text: 'ধন্যবাদ! আপনার বার্তা ও পরামর্শ সফলভাবে জমা হয়েছে। অ্যাডমিন শীঘ্রই তা পর্যালোচনা করবেন। (Your message has been sent successfully.)',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Could not send message right now. You can also email mda413699@gmail.com directly.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Contact Us · অভিযোগ ও পরামর্শ
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Report a suspicious listing, request verification, or share feedback directly with Mr. Al Amin (mda413699@gmail.com).
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 p-4 rounded-xl border text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Your Name · আপনার নাম *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Md. Karim"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Email or Phone · ইমেইল বা ফোন *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={emailOrPhone}
              onChange={(e) => setEmailOrPhone(e.target.value)}
              placeholder="+880 17XX-XXXXXX or email"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Subject · বিষয় *
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={140}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Report Spam Listing / Verification Request / Feedback"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Message · বিস্তারিত লিখুন *
          </label>
          <textarea
            required
            rows={4}
            minLength={5}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="আপনার অভিযোগ, পরামর্শ বা প্রশ্ন বিস্তারিত লিখুন..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Sending...' : 'Send Message · পাঠান'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
