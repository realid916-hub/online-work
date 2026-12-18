import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Briefcase,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Trash2,
  RefreshCw,
  MailCheck,
  Camera,
  Upload,
  ImagePlus,
  X,
  Loader2,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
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
import { compressJobPhoto, compressProfilePhoto } from '../utils/imageCompression';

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

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600';

const LABEL_CLASS = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1';

function formatSubmitError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      const target = parsed.path ? ` (${parsed.path})` : '';
      return `Save failed${target}: ${parsed.error}`;
    }
  } catch {
    // Plain error string
  }
  return raw;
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
  const [jobPhone, setJobPhone] = useState('');
  const [jobWhatsapp, setJobWhatsapp] = useState('');
  const [jobEmail, setJobEmail] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobDescriptionBn, setJobDescriptionBn] = useState('');
  const [jobImages, setJobImages] = useState<string[]>([]);
  const [compressingJobImages, setCompressingJobImages] = useState(false);
  const [jobPhotoError, setJobPhotoError] = useState<string | null>(null);

  // Skill Profile form state
  const existingProfile = myProfiles[0] || null;
  const [profName, setProfName] = useState('');
  const [profNameBn, setProfNameBn] = useState('');
  const [profAvatarUrl, setProfAvatarUrl] = useState<string | null>(null);
  const [avatarPreviewError, setAvatarPreviewError] = useState(false);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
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
      setProfAvatarUrl(existingProfile.avatarUrl || null);
      setAvatarPreviewError(false);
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
      setProfAvatarUrl((prev) => (prev === null ? user.photoURL || null : prev));
      setAvatarPreviewError(false);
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

  const isAdminUser = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const handleJobImagesChange = async (e: ChangeEvent<HTMLInputElement>) => {
    // Copy FileList BEFORE resetting input value — Android Chrome empties live FileLists on reset.
    const pickedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (pickedFiles.length === 0) return;

    const remainingSlots = 5 - jobImages.length;
    if (remainingSlots <= 0) {
      setJobPhotoError('Maximum 5 photos allowed per job listing. (সর্বোচ্চ ৫টি ছবি আপলোড করা যাবে।)');
      return;
    }

    const filesToProcess = pickedFiles.slice(0, remainingSlots);
    setJobPhotoError(
      pickedFiles.length > remainingSlots
        ? `Only the first ${remainingSlots} photo(s) were added (maximum 5 photos allowed).`
        : null
    );
    setCompressingJobImages(true);

    try {
      const nextImages: string[] = [];
      for (const file of filesToProcess) {
        try {
          const compressed = await compressJobPhoto(file);
          nextImages.push(compressed);
        } catch (err) {
          setJobPhotoError(
            err instanceof Error ? err.message : `Could not compress "${file.name}".`
          );
        }
      }
      if (nextImages.length > 0) {
        setJobImages((prev) => [...prev, ...nextImages].slice(0, 5));
      }
    } finally {
      setCompressingJobImages(false);
    }
  };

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
        contactPhone: jobPhone,
        contactWhatsapp: jobWhatsapp,
        contactEmail: jobEmail,
        images: jobImages,
      });
      setJobTitle('');
      setJobTitleBn('');
      setJobBudget('');
      setJobCompany('');
      setJobContact('');
      setJobPhone('');
      setJobWhatsapp('');
      setJobEmail('');
      setJobDescription('');
      setJobDescriptionBn('');
      setJobImages([]);
      setJobPhotoError(null);
      await onDataChanged();
      setFeedback({
        type: 'success',
        text: isAdminUser
          ? 'Job post checked by AI Safety and published live! (বিজ্ঞাপনটি প্রকাশিত হয়েছে।)'
          : 'Job submitted & checked by AI Safety! Pending Admin approval before appearing publicly. (আপনার কাজের বিজ্ঞাপনটি জমা হয়েছে; অ্যাডমিন অনুমোদনের পর প্রকাশিত হবে।)',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatSubmitError(err, 'Failed to post job listing. Please try again.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    // Copy FileList BEFORE resetting input value for Android Chrome compatibility.
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const file = files[0];
    if (!file) return;

    setPhotoError(null);
    setCompressingPhoto(true);
    try {
      const compressedDataUrl = await compressProfilePhoto(file);
      setProfAvatarUrl(compressedDataUrl);
      setAvatarPreviewError(false);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Could not process image. Please try another photo.'
      );
    } finally {
      setCompressingPhoto(false);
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
        avatarUrl: profAvatarUrl,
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
          ? 'Your Skill Profile has been updated and checked by AI Safety! (আপনার প্রোফাইল আপডেট হয়েছে।)'
          : isAdminUser
          ? 'Your Skill Profile is now live in Skill Profiles! (আপনার দক্ষতা প্রোফাইল প্রকাশিত হয়েছে।)'
          : 'Skill Profile submitted & checked by AI Safety! It is pending Admin approval before appearing publicly. (আপনার দক্ষতা প্রোফাইলটি জমা হয়েছে; অ্যাডমিন অনুমোদনের পর প্রকাশিত হবে।)',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatSubmitError(err, 'Failed to save skill profile. Please try again.'),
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
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Post Work or Showcase Your Skill · কাজ বা দক্ষতা পোস্ট করুন
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Publish a freelance/local job opening for moderation, or create your public Skill Profile so clients can hire you directly.
        </p>
      </div>

      {/* Auth Gate */}
      {!user ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
          <UserCheck className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Sign in to post jobs or create your Skill Profile
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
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
      ) : (
        <>
          {!user.emailVerified && (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/70 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <MailCheck className="w-4 h-4 text-amber-800 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-900 dark:text-amber-200">
                  Tip: Verify your email (<strong>{user.email}</strong>) via the link in your inbox for full account recovery.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleRefreshVerification}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3 h-3 ${verifying ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleResendEmail}
                  className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-semibold text-amber-950 dark:text-amber-200 hover:bg-amber-100 cursor-pointer disabled:opacity-60"
                >
                  Resend Link
                </button>
              </div>
            </div>
          )}

          {/* Mode Switcher */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setFormTab('job');
                setFeedback(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                formTab === 'job'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>
                {existingProfile
                  ? 'Edit Skill Profile · প্রোফাইল আপডেট'
                  : 'Create Skill Profile · দক্ষ কর্মী প্রোফাইল'}
              </span>
            </button>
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

          {formTab === 'job' ? (
            <form
              onSubmit={handleJobSubmit}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Job Title (English) *</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={FIELD_LIMITS.titleMax}
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Need Graphic Designer for Social Posts"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Job Title in Bangla (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.titleMax}
                    value={jobTitleBn}
                    onChange={(e) => setJobTitleBn(e.target.value)}
                    placeholder="যেমন: সোশ্যাল মিডিয়ার জন্য গ্রাফিক ডিজাইনার প্রয়োজন"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Category *</label>
                  <select
                    value={jobCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value as WorkCategory;
                      setJobCategory(nextCat);
                      const firstSub =
                        WORK_CATEGORIES.find((c) => c.id === nextCat)?.subSkills[0] || '';
                      setJobSubSkill(firstSub);
                    }}
                    className={INPUT_CLASS}
                  >
                    {WORK_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Specific Skill / Role *</label>
                  <select
                    value={jobSubSkill}
                    onChange={(e) => setJobSubSkill(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {selectedCategoryMeta.subSkills.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Work Type *</label>
                  <select
                    value={jobWorkType}
                    onChange={(e) => setJobWorkType(e.target.value as WorkType)}
                    className={INPUT_CLASS}
                  >
                    <option value="online-remote">Online Remote</option>
                    <option value="local-district">Local District</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>District / Location *</label>
                  <select
                    value={jobDistrict}
                    onChange={(e) => setJobDistrict(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Budget or Salary *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.budgetMax}
                    value={jobBudget}
                    onChange={(e) => setJobBudget(e.target.value)}
                    placeholder="e.g. ৳15,000 - ৳22,000 / mo"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Company / Client Name *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.companyMax}
                    value={jobCompany}
                    onChange={(e) => setJobCompany(e.target.value)}
                    placeholder="e.g. Cumilla Creative Agency"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Primary Contact Summary *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={FIELD_LIMITS.contactMax}
                  value={jobContact}
                  onChange={(e) => setJobContact(e.target.value)}
                  placeholder="e.g. WhatsApp: +880 17XXXXXXXX · hr@company.com"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>WhatsApp (1-Tap Button, ঐচ্ছিক)</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.phoneMax}
                    value={jobWhatsapp}
                    onChange={(e) => setJobWhatsapp(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Phone (1-Tap Call, ঐচ্ছিক)</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.phoneMax}
                    value={jobPhone}
                    onChange={(e) => setJobPhone(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Email (1-Tap Mail, ঐচ্ছিক)</label>
                  <input
                    type="email"
                    maxLength={FIELD_LIMITS.emailMax}
                    value={jobEmail}
                    onChange={(e) => setJobEmail(e.target.value)}
                    placeholder="jobs@company.com"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Work Details (English) *</label>
                  <textarea
                    required
                    rows={4}
                    minLength={10}
                    maxLength={FIELD_LIMITS.descriptionMax}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Describe responsibilities, required skills, and timeline..."
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Work Details in Bangla (ঐচ্ছিক)</label>
                  <textarea
                    rows={4}
                    maxLength={FIELD_LIMITS.descriptionMax}
                    value={jobDescriptionBn}
                    onChange={(e) => setJobDescriptionBn(e.target.value)}
                    placeholder="কাজের বিবরণ, যোগ্যতা ও সময়সীমা বাংলায় লিখতে পারেন..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {/* Job / Work Photos (1-5 Optional) */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={LABEL_CLASS}>
                    Job / Work Photos · কাজের বা অফিসের ছবি (ঐচ্ছিক, ১–৫টি)
                  </span>
                  <span className="text-xs font-mono-tabular font-semibold text-emerald-800 dark:text-emerald-400">
                    {jobImages.length}/5 photos attached
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    id="job-photos-input"
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={jobImages.length >= 5 || compressingJobImages}
                    onChange={handleJobImagesChange}
                    className="sr-only"
                  />
                  <label
                    htmlFor="job-photos-input"
                    aria-disabled={jobImages.length >= 5 || compressingJobImages}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                      jobImages.length >= 5 || compressingJobImages
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed pointer-events-none'
                        : 'bg-slate-900 dark:bg-emerald-700 text-white hover:bg-slate-800 dark:hover:bg-emerald-600 cursor-pointer'
                    }`}
                  >
                    {compressingJobImages ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                    <span>
                      {compressingJobImages
                        ? 'Compressing photos...'
                        : jobImages.length >= 5
                        ? 'Max 5 Photos Reached'
                        : 'Add Job Photos · ছবি যোগ করুন'}
                    </span>
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Shop/office photo, job circular, or sample work. Automatically compressed in browser (max 5).
                  </p>
                </div>

                {jobPhotoError && (
                  <p className="text-xs font-medium text-red-700 dark:text-red-400">
                    {jobPhotoError}
                  </p>
                )}

                {(jobImages.length > 0 || compressingJobImages) && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 pt-1">
                    {jobImages.map((imgSrc, idx) => (
                      <div
                        key={`job-img-${idx}`}
                        className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                      >
                        <img
                          src={imgSrc}
                          alt={`Job attachment ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setJobImages((prev) => prev.filter((_, i) => i !== idx));
                            setJobPhotoError(null);
                          }}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {compressingJobImages && jobImages.length < 5 && (
                      <div className="aspect-square rounded-lg border border-dashed border-emerald-400 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30 flex flex-col items-center justify-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-[10px] font-semibold">Processing...</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {feedback && feedback.type === 'error' && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-xl border bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 text-xs sm:text-sm"
                >
                  <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  All submissions undergo AI Safety check and Owner Admin approval to prevent scams.
                </p>
                <button
                  type="submit"
                  disabled={submitting || compressingJobImages}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  {(submitting || compressingJobImages) && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>
                    {compressingJobImages
                      ? 'Compressing photos...'
                      : submitting
                      ? 'AI Checking & Submitting...'
                      : 'Submit Job Post'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleProfileSubmit}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5"
            >
              {/* Profile Photo Upload & Preview */}
              <div className="pb-5 border-b border-slate-200 dark:border-slate-800 space-y-3">
                <span className={LABEL_CLASS}>
                  Profile Photo · প্রোফাইল ছবি আপলোড করুন (ঐচ্ছিক)
                </span>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-slate-200 dark:border-slate-700 bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center shrink-0">
                    {profAvatarUrl && !avatarPreviewError ? (
                      <img
                        src={profAvatarUrl}
                        alt="Profile photo preview"
                        referrerPolicy={profAvatarUrl.startsWith('data:') ? undefined : 'no-referrer'}
                        onError={() => setAvatarPreviewError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-emerald-800 dark:text-emerald-300 font-bold text-lg flex items-center justify-center">
                        {profName.trim() ? (
                          profName
                            .trim()
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((p) => p[0]?.toUpperCase() || '')
                            .join('')
                        ) : (
                          <Camera className="w-6 h-6" />
                        )}
                      </span>
                    )}
                    {compressingPhoto && (
                      <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center text-white">
                        <Loader2 className="w-5 h-5 animate-spin" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        id="profile-photo-input"
                        type="file"
                        accept="image/*"
                        disabled={compressingPhoto}
                        onChange={handlePhotoChange}
                        className="sr-only"
                      />
                      <label
                        htmlFor="profile-photo-input"
                        aria-disabled={compressingPhoto}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-600 transition-colors ${
                          compressingPhoto ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{compressingPhoto ? 'Compressing photo...' : 'Upload Photo · ছবি বাছাই'}</span>
                      </label>

                      {profAvatarUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfAvatarUrl(null);
                            setAvatarPreviewError(false);
                            setPhotoError(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Remove Photo</span>
                        </button>
                      )}

                      {user?.photoURL && profAvatarUrl !== user.photoURL && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfAvatarUrl(user.photoURL);
                            setAvatarPreviewError(false);
                            setPhotoError(null);
                          }}
                          className="px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                        >
                          Use Google Photo
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Automatically cropped &amp; compressed (200×200px JPEG) in your browser — 100% free, works on mobile &amp; desktop.
                    </p>
                    {photoError && (
                      <p className="text-xs font-medium text-red-700 dark:text-red-400">
                        {photoError}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Your Full Name (English) *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.nameMax}
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    placeholder="e.g. Tariqul Islam"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Name in Bangla (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.nameMax}
                    value={profNameBn}
                    onChange={(e) => setProfNameBn(e.target.value)}
                    placeholder="যেমন: তারিকুল ইসলাম"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Main Skill / Title *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.nameMax}
                    value={profMainSkill}
                    onChange={(e) => setProfMainSkill(e.target.value)}
                    placeholder="e.g. Graphic Designer & Video Editor"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Category *</label>
                  <select
                    value={profCategory}
                    onChange={(e) => setProfCategory(e.target.value as WorkCategory)}
                    className={INPUT_CLASS}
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
                  <label className={LABEL_CLASS}>Experience *</label>
                  <input
                    type="text"
                    required
                    minLength={1}
                    maxLength={FIELD_LIMITS.experienceMax}
                    value={profExperience}
                    onChange={(e) => setProfExperience(e.target.value)}
                    placeholder="e.g. 3 Years"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Expected Rate / Salary *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.budgetMax}
                    value={profExpectedRate}
                    onChange={(e) => setProfExpectedRate(e.target.value)}
                    placeholder="e.g. ৳18,000/mo or $10/hr"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>District *</label>
                  <select
                    value={profDistrict}
                    onChange={(e) => setProfDistrict(e.target.value)}
                    className={INPUT_CLASS}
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
                  <label className={LABEL_CLASS}>Professional Bio (English) *</label>
                  <textarea
                    required
                    rows={4}
                    minLength={10}
                    maxLength={FIELD_LIMITS.bioMax}
                    value={profBio}
                    onChange={(e) => setProfBio(e.target.value)}
                    placeholder="Describe your experience, tools, and strengths..."
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Bio in Bangla (ঐচ্ছিক)</label>
                  <textarea
                    rows={4}
                    maxLength={FIELD_LIMITS.bioMax}
                    value={profBioBn}
                    onChange={(e) => setProfBioBn(e.target.value)}
                    placeholder="আপনার দক্ষতা ও অভিজ্ঞতা বাংলায় লিখুন..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Portfolio URL (ঐচ্ছিক)</label>
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.portfolioMax}
                    value={profPortfolio}
                    onChange={(e) => setProfPortfolio(e.target.value)}
                    placeholder="https://behance.net/yourname"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Contact Phone</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.phoneMax}
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>WhatsApp Number</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.phoneMax}
                    value={profWhatsapp}
                    onChange={(e) => setProfWhatsapp(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Public Contact Email</label>
                  <input
                    type="email"
                    maxLength={FIELD_LIMITS.emailMax}
                    value={profEmail}
                    onChange={(e) => setProfEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {feedback && feedback.type === 'error' && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-xl border bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 text-xs sm:text-sm"
                >
                  <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  New profiles undergo AI Safety check and Admin review before appearing publicly.
                </p>
                <button
                  type="submit"
                  disabled={submitting || compressingPhoto}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {(submitting || compressingPhoto) && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>
                    {compressingPhoto
                      ? 'Compressing photo...'
                      : submitting
                      ? 'AI Checking & Saving...'
                      : existingProfile
                      ? 'Update Skill Profile'
                      : 'Submit Skill Profile'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* User's Own Submissions */}
          {(myJobs.length > 0 || myProfiles.length > 0) && (
            <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Your Submissions · আপনার পোস্টসমূহ
              </h2>

              <div className="space-y-3">
                {myJobs.map((job) => (
                  <div
                    key={job.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Job Post ·{' '}
                        <span
                          className={`font-semibold ${
                            job.status === 'approved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : job.status === 'rejected'
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          Status: {job.status}
                        </span>
                        {job.images && job.images.length > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-medium text-emerald-700 dark:text-emerald-400">
                              {job.images.length} {job.images.length === 1 ? 'photo' : 'photos'}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {job.title}
                      </h3>
                      {job.images && job.images.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {job.images.map((imgUrl, idx) => (
                            <img
                              key={`${job.id}-mine-${idx}`}
                              src={imgUrl}
                              alt={`${job.title} photo ${idx + 1}`}
                              className="w-12 h-12 rounded-md object-cover border border-slate-200 dark:border-slate-700"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteJobListing(job.id);
                        await onDataChanged();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/70 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 self-start sm:self-auto cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                ))}

                {myProfiles.map((prof) => (
                  <div
                    key={prof.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Skill Profile ·{' '}
                        <span
                          className={`font-semibold ${
                            prof.status === 'approved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : prof.status === 'rejected'
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          Status: {prof.status}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {prof.name} — {prof.mainSkill}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteSkillProfile(prof.id);
                        await onDataChanged();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/70 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 self-start sm:self-auto cursor-pointer"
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
