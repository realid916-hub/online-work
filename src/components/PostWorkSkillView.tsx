import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Briefcase,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Trash2,
  RefreshCw,
  MailCheck,
} from 'lucide-react';
import {
  DISTRICTS,
  FIELD_LIMITS,
  WORK_CATEGORIES,
  type JobListing,
  type SkillProfile,
  type WorkCategory,
  type WorkType,
} from '../types';
import {
  createJobListing,
  deleteJobListing,
  deleteSkillProfile,
  upsertSkillProfile,
} from '../services/marketplaceService';
import { resendVerificationEmail, syncUserDocument } from '../firebase';

interface PostWorkSkillViewProps {
  user: User | null;
  myJobs: JobListing[];
  myProfiles: SkillProfile[];
  prefillBio?: {
    bioEn: string;
    bioBn: string;
    category: WorkCategory;
    subSkill: string;
  } | null;
  onOpenAuth: () => void;
  onDataChanged: () => Promise<void>;
}

export function PostWorkSkillView({
  user,
  myJobs,
  myProfiles,
  prefillBio,
  onOpenAuth,
  onDataChanged,
}: PostWorkSkillViewProps) {
  const [formTab, setFormTab] = useState<'job' | 'profile'>(prefillBio ? 'profile' : 'job');

  // Job form state
  const [jobTitle, setJobTitle] = useState('');
  const [jobTitleBn, setJobTitleBn] = useState('');
  const [jobCategory, setJobCategory] = useState<WorkCategory>('online-freelancing');
  const [jobSubSkill, setJobSubSkill] = useState('Graphic Design');
  const [jobWorkType, setJobWorkType] = useState<WorkType>('online-remote');
  const [jobDistrict, setJobDistrict] = useState('All Bangladesh');
  const [jobBudget, setJobBudget] = useState('');
  const [jobCompany, setJobCompany] = useState('');
  const [jobContact, setJobContact] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobDescriptionBn, setJobDescriptionBn] = useState('');

  // Skill Profile form state
  const existingProfile = myProfiles[0] || null;
  const [profName, setProfName] = useState('');
  const [profNameBn, setProfNameBn] = useState('');
  const [profMainSkill, setProfMainSkill] = useState('');
  const [profCategory, setProfCategory] = useState<WorkCategory>('online-freelancing');
  const [profExperience, setProfExperience] = useState('');
  const [profExpectedRate, setProfExpectedRate] = useState('');
  const [profDistrict, setProfDistrict] = useState('Cumilla');
  const [profBio, setProfBio] = useState('');
  const [profBioBn, setProfBioBn] = useState('');
  const [profPortfolio, setProfPortfolio] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profWhatsapp, setProfWhatsapp] = useState('');
  const [profEmail, setProfEmail] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (existingProfile) {
      setProfName(existingProfile.name);
      setProfNameBn(existingProfile.nameBn || '');
      setProfMainSkill(existingProfile.mainSkill);
      setProfCategory(existingProfile.category);
      setProfExperience(existingProfile.experience);
      setProfExpectedRate(existingProfile.expectedRate);
      setProfDistrict(existingProfile.district);
      setProfBio(existingProfile.bio);
      setProfBioBn(existingProfile.bioBn || '');
      setProfPortfolio(existingProfile.portfolioUrl || '');
      setProfPhone(existingProfile.contactPhone || '');
      setProfWhatsapp(existingProfile.contactWhatsapp || '');
      setProfEmail(existingProfile.contactEmail || '');
    } else if (user) {
      setProfName((prev) => prev || user.displayName || '');
      setProfEmail((prev) => prev || user.email || '');
    }
  }, [existingProfile, user]);

  useEffect(() => {
    if (prefillBio) {
      setFormTab('profile');
      setProfBio(prefillBio.bioEn);
      setProfBioBn(prefillBio.bioBn);
      setProfCategory(prefillBio.category);
      if (prefillBio.subSkill) setProfMainSkill(prefillBio.subSkill);
    }
  }, [prefillBio]);

  const selectedCategoryMeta =
    WORK_CATEGORIES.find((c) => c.id === jobCategory) || WORK_CATEGORIES[0];

  const handleJobSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await createJobListing({
        title: jobTitle,
        titleBn: jobTitleBn,
        category: jobCategory,
        subSkill: jobSubSkill,
        workType: jobWorkType,
        district: jobDistrict,
        budgetOrSalary: jobBudget,
        description: jobDescription,
        descriptionBn: jobDescriptionBn,
        companyOrClient: jobCompany,
        contactMethod: jobContact,
      });
      setJobTitle('');
      setJobTitleBn('');
      setJobBudget('');
      setJobCompany('');
      setJobContact('');
      setJobDescription('');
      setJobDescriptionBn('');
      await onDataChanged();
      setFeedback({
        type: 'success',
        text: 'Job submitted! It is pending Admin approval before appearing on the public board. (আপনার কাজের বিজ্ঞাপনটি জমা হয়েছে; অ্যাডমিন অনুমোদনের পর প্রকাশিত হবে।)',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to post job listing.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await upsertSkillProfile({
        existingId: existingProfile?.id,
        name: profName,
        nameBn: profNameBn,
        avatarUrl: user?.photoURL || undefined,
        mainSkill: profMainSkill,
        category: profCategory,
        experience: profExperience,
        expectedRate: profExpectedRate,
        district: profDistrict,
        bio: profBio,
        bioBn: profBioBn,
        portfolioUrl: profPortfolio,
        contactPhone: profPhone,
        contactWhatsapp: profWhatsapp,
        contactEmail: profEmail,
      });
      await onDataChanged();
      setFeedback({
        type: 'success',
        text: existingProfile
          ? 'Your Skill Profile has been updated and is live! (আপনার প্রোফাইল আপডেট হয়েছে।)'
          : 'Your Skill Profile is now live in Skill Profiles! (আপনার দক্ষতা প্রোফাইল প্রকাশিত হয়েছে।)',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save skill profile.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setVerifying(true);
    try {
      await user.reload();
      if (user.emailVerified) {
        await syncUserDocument();
        await onDataChanged();
        setFeedback({ type: 'success', text: 'Email verified! You can now post jobs and profiles.' });
      } else {
        setFeedback({
          type: 'error',
          text: 'Email is not verified yet. Please click the verification link sent to your email.',
        });
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleResendEmail = async () => {
    setVerifying(true);
    try {
      await resendVerificationEmail();
      setFeedback({
        type: 'success',
        text: 'Verification email sent! Please check your inbox and spam folder.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not send verification email.',
      });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Post Work or Showcase Your Skill · কাজ বা দক্ষতা পোস্ট করুন
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Publish a freelance/local job opening for moderation, or create your public Skill Profile so clients can hire you directly.
        </p>
      </div>

      {/* Auth Gate */}
      {!user ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <UserCheck className="w-10 h-10 text-emerald-700 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Sign in to post jobs or create your Skill Profile
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              কাজের বিজ্ঞাপন দিতে বা নিজের দক্ষ কর্মী প্রোফাইল তৈরি করতে অনুগ্রহ করে গুগল বা ইমেইল দিয়ে সাইন ইন করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer"
          >
            Sign In / Create Account
          </button>
        </div>
      ) : !user.emailVerified ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <MailCheck className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-amber-950">
                Email verification required · ইমেইল যাচাই করুন
              </h2>
              <p className="text-sm text-amber-900">
                To keep Online Work free from spam, please click the verification link sent to{' '}
                <strong className="font-semibold">{user.email}</strong> before posting.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={verifying}
              onClick={handleRefreshVerification}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${verifying ? 'animate-spin' : ''}`} />
              <span>I Have Verified (Refresh)</span>
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={handleResendEmail}
              className="px-4 py-2 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer disabled:opacity-60"
            >
              Resend Verification Email
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Mode Switcher */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setFormTab('job');
                setFeedback(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                formTab === 'job'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>Post a Job · কাজের বিজ্ঞাপন</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormTab('profile');
                setFeedback(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                formTab === 'profile'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>
                {existingProfile ? 'Edit Skill Profile · প্রোফাইল আপডেট' : 'Create Skill Profile · দক্ষ কর্মী প্রোফাইল'}
              </span>
            </button>
          </div>

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 p-4 rounded-xl border text-sm ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {formTab === 'job' ? (
            <form
              onSubmit={handleJobSubmit}
              className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Title (English) *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={FIELD_LIMITS.titleMax}
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Need Graphic Designer for Social Posts"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Title in Bangla (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.titleMax}
                    value={jobTitleBn}
                    onChange={(e) => setJobTitleBn(e.target.value)}
                    placeholder="যেমন: সোশ্যাল মিডিয়ার জন্য গ্রাফিক ডিজাইনার প্রয়োজন"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={jobCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value as WorkCategory;
                      setJobCategory(nextCat);
                      const firstSub =
                        WORK_CATEGORIES.find((c) => c.id === nextCat)?.subSkills[0] || '';
                      setJobSubSkill(firstSub);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {WORK_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specific Skill / Role *
                  </label>
                  <select
                    value={jobSubSkill}
                    onChange={(e) => setJobSubSkill(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {selectedCategoryMeta.subSkills.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Work Type *
                  </label>
                  <select
                    value={jobWorkType}
                    onChange={(e) => setJobWorkType(e.target.value as WorkType)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="online-remote">Online Remote</option>
                    <option value="local-district">Local District</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    District / Location *
                  </label>
                  <select
                    value={jobDistrict}
                    onChange={(e) => setJobDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Budget or Salary *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.budgetMax}
                    value={jobBudget}
                    onChange={(e) => setJobBudget(e.target.value)}
                    placeholder="e.g. ৳15,000 - ৳22,000 / mo"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company / Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.companyMax}
                    value={jobCompany}
                    onChange={(e) => setJobCompany(e.target.value)}
                    placeholder="e.g. Cumilla Creative Agency"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone / WhatsApp / Email *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={FIELD_LIMITS.contactMax}
                  value={jobContact}
                  onChange={(e) => setJobContact(e.target.value)}
                  placeholder="e.g. WhatsApp: +880 17XXXXXXXX · hr@company.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Work Details (English) *
                  </label>
                  <textarea
                    required
                    rows={4}
                    minLength={10}
                    maxLength={FIELD_LIMITS.descriptionMax}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Describe responsibilities, required skills, and timeline..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Work Details in Bangla (ঐচ্ছিক)
                  </label>
                  <textarea
                    rows={4}
                    maxLength={FIELD_LIMITS.descriptionMax}
                    value={jobDescriptionBn}
                    onChange={(e) => setJobDescriptionBn(e.target.value)}
                    placeholder="কাজের বিবরণ, যোগ্যতা ও সময়সীমা বাংলায় লিখতে পারেন..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-500">
                  Jobs are reviewed by the site owner before going live to prevent spam.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {submitting ? 'Submitting...' : 'Submit Job Post'}
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleProfileSubmit}
              className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Full Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.nameMax}
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    placeholder="e.g. Tariqul Islam"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Name in Bangla (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.nameMax}
                    value={profNameBn}
                    onChange={(e) => setProfNameBn(e.target.value)}
                    placeholder="যেমন: তারিকুল ইসলাম"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Main Skill / Title *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.nameMax}
                    value={profMainSkill}
                    onChange={(e) => setProfMainSkill(e.target.value)}
                    placeholder="e.g. Graphic Designer & Video Editor"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={profCategory}
                    onChange={(e) => setProfCategory(e.target.value as WorkCategory)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {WORK_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Experience *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={1}
                    maxLength={FIELD_LIMITS.experienceMax}
                    value={profExperience}
                    onChange={(e) => setProfExperience(e.target.value)}
                    placeholder="e.g. 3 Years"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expected Rate / Salary *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.budgetMax}
                    value={profExpectedRate}
                    onChange={(e) => setProfExpectedRate(e.target.value)}
                    placeholder="e.g. ৳18,000/mo or $10/hr"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    District *
                  </label>
                  <select
                    value={profDistrict}
                    onChange={(e) => setProfDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {DISTRICTS.filter((d) => d !== 'All Bangladesh').map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Professional Bio (English) *
                  </label>
                  <textarea
                    required
                    rows={4}
                    minLength={10}
                    maxLength={FIELD_LIMITS.bioMax}
                    value={profBio}
                    onChange={(e) => setProfBio(e.target.value)}
                    placeholder="Describe your experience, tools, and strengths..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bio in Bangla (ঐচ্ছিক)
                  </label>
                  <textarea
                    rows={4}
                    maxLength={FIELD_LIMITS.bioMax}
                    value={profBioBn}
                    onChange={(e) => setProfBioBn(e.target.value)}
                    placeholder="আপনার দক্ষতা ও অভিজ্ঞতা বাংলায় লিখুন..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Portfolio URL (ঐচ্ছিক)
                  </label>
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.portfolioMax}
                    value={profPortfolio}
                    onChange={(e) => setProfPortfolio(e.target.value)}
                    placeholder="https://behance.net/yourname"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.phoneMax}
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.phoneMax}
                    value={profWhatsapp}
                    onChange={(e) => setProfWhatsapp(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Public Contact Email
                  </label>
                  <input
                    type="email"
                    maxLength={FIELD_LIMITS.emailMax}
                    value={profEmail}
                    onChange={(e) => setProfEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : existingProfile
                    ? 'Update Skill Profile'
                    : 'Publish Skill Profile'}
                </button>
              </div>
            </form>
          )}

          {/* User's Own Submissions */}
          {(myJobs.length > 0 || myProfiles.length > 0) && (
            <section className="space-y-4 pt-4 border-t border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                Your Submissions · আপনার পোস্টসমূহ
              </h2>

              <div className="space-y-3">
                {myJobs.map((job) => (
                  <div
                    key={job.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs text-slate-500">
                        Job Post ·{' '}
                        <span
                          className={`font-semibold ${
                            job.status === 'approved'
                              ? 'text-emerald-700'
                              : job.status === 'rejected'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }`}
                        >
                          Status: {job.status}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteJobListing(job.id);
                        await onDataChanged();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 self-start sm:self-auto cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                ))}

                {myProfiles.map((prof) => (
                  <div
                    key={prof.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs text-slate-500">
                        Skill Profile ·{' '}
                        <span className="font-semibold text-emerald-700">
                          Status: {prof.status}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {prof.name} — {prof.mainSkill}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteSkillProfile(prof.id);
                        await onDataChanged();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 self-start sm:self-auto cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Profile</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
