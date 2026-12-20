import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Trash2,
  Lock,
  RefreshCw,
  BadgeCheck,
  Megaphone,
  Inbox,
  Save,
  Bot,
  Images,
  AlertTriangle,
  ShieldAlert,
  Loader2,
  UserPlus,
  Pencil,
  Camera,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  DISTRICTS,
  FIELD_LIMITS,
  WORK_CATEGORIES,
  type AiSafetyReview,
  type ContactMessage,
  type JobListing,
  type SkillProfile,
  type SponsorBanner,
  type WorkCategory,
} from '../types';
import {
  approveAndVerifyJob,
  approveAndVerifyProfile,
  createAdminSkillProfile,
  deleteContactMessage,
  deleteJobListing,
  deleteSkillProfile,
  saveFeaturedSponsor,
  toggleJobVerified,
  toggleProfileVerified,
  updateAdminSkillProfile,
  updateJobAiReview,
  updateJobStatus,
  updateProfileAiReview,
  updateProfileStatus,
} from '../services/marketplaceService';
import { analyzeListingForSafety } from '../services/moderationAiService';
import { compressProfilePhoto } from '../utils/imageCompression';
import { ZoomableImageLightbox } from './ZoomableImageLightbox';

interface AdminViewProps {
  user: User | null;
  isAdmin: boolean;
  adminJobs: JobListing[];
  adminProfiles: SkillProfile[];
  sponsorBanner: SponsorBanner;
  contactMessages: ContactMessage[];
  loading: boolean;
  onOpenAuth: () => void;
  onRefresh: () => Promise<void>;
}

const INPUT_CLASS =
  'w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600';

function AdminAvatarThumb({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatarUrl]);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (avatarUrl && !failed) {
    return (
      <img
        src={avatarUrl}
        alt={`${name} avatar`}
        referrerPolicy={avatarUrl.startsWith('data:') ? undefined : 'no-referrer'}
        onError={() => setFailed(true)}
        className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
      />
    );
  }

  return (
    <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">
      {initials || 'OW'}
    </div>
  );
}

function AiReviewPanel({ review }: { review?: AiSafetyReview }) {
  if (!review) {
    return (
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
        <Bot className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        <span>AI Safety Check not run yet — click &ldquo;Re-check with AI&rdquo; to inspect.</span>
      </div>
    );
  }

  const config =
    review.verdict === 'safe'
      ? {
          container:
            'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-200',
          label: `🟢 নিরাপদ / Safe (${review.score}/100)`,
          Icon: ShieldCheck,
        }
      : review.verdict === 'caution'
      ? {
          container:
            'border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/35 text-amber-950 dark:text-amber-200',
          label: `🟡 সতর্কতা / Caution (${review.score}/100)`,
          Icon: AlertTriangle,
        }
      : {
          container:
            'border-red-200 dark:border-red-800/80 bg-red-50/80 dark:bg-red-950/35 text-red-950 dark:text-red-200',
          label: `🔴 ঝুঁকিপূর্ণ / Risk (${review.score}/100)`,
          Icon: ShieldAlert,
        };

  const VerdictIcon = config.Icon;

  return (
    <div className={`rounded-lg border px-3.5 py-2.5 space-y-1 text-xs ${config.container}`}>
      <div className="flex flex-wrap items-center gap-2 font-bold">
        <VerdictIcon className="w-3.5 h-3.5 shrink-0" />
        <span>AI Verification: {config.label}</span>
      </div>
      <p className="font-medium leading-relaxed">{review.summaryBn}</p>
      <p className="opacity-80 leading-relaxed">{review.summaryEn}</p>
    </div>
  );
}

export function AdminView({
  user,
  isAdmin,
  adminJobs,
  adminProfiles,
  sponsorBanner,
  contactMessages,
  loading,
  onOpenAuth,
  onRefresh,
}: AdminViewProps) {
  const [activeAdminTab, setActiveAdminTab] = useState<'moderation' | 'create-profiles'>(
    'moderation'
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [aiCheckingId, setAiCheckingId] = useState<string | null>(null);
  const [sponsorDraft, setSponsorDraft] = useState<SponsorBanner>(sponsorBanner);
  const [savingSponsor, setSavingSponsor] = useState(false);
  const [sponsorStatus, setSponsorStatus] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<{
    title: string;
    images: string[];
    index: number;
  } | null>(null);

  // Admin Multi-Profile Creator state
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [workerName, setWorkerName] = useState('');
  const [workerNameBn, setWorkerNameBn] = useState('');
  const [workerAvatarUrl, setWorkerAvatarUrl] = useState<string | null>(null);
  const [workerPhotoCompressing, setWorkerPhotoCompressing] = useState(false);
  const [workerPhotoError, setWorkerPhotoError] = useState<string | null>(null);
  const [workerSkill, setWorkerSkill] = useState('');
  const [workerCategory, setWorkerCategory] = useState<WorkCategory>('local-skilled');
  const [workerExperience, setWorkerExperience] = useState('');
  const [workerRate, setWorkerRate] = useState('');
  const [workerDistrict, setWorkerDistrict] = useState<string>('Cumilla');
  const [workerBio, setWorkerBio] = useState('');
  const [workerBioBn, setWorkerBioBn] = useState('');
  const [workerPortfolio, setWorkerPortfolio] = useState('');
  const [workerPhone, setWorkerPhone] = useState('');
  const [workerWhatsapp, setWorkerWhatsapp] = useState('');
  const [workerEmail, setWorkerEmail] = useState('');
  const [savingWorker, setSavingWorker] = useState(false);
  const [workerError, setWorkerError] = useState<string | null>(null);
  const [workerSuccess, setWorkerSuccess] = useState<string | null>(null);

  useEffect(() => {
    setSponsorDraft(sponsorBanner);
  }, [sponsorBanner]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto text-slate-700 dark:text-slate-200">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Owner Admin Moderation · অ্যাডমিন প্যানেল
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This moderation workspace is reserved for the site owner ({ADMIN_EMAIL}) to approve pending job posts, toggle Verified badges, manage Featured Partner banners, and review contact messages.
          </p>
        </div>
        {user ? (
          <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/70 rounded-lg px-4 py-2.5">
            Signed in as <strong>{user.email}</strong>. Sign in with the verified owner account to unlock Admin controls.
          </p>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
          >
            Sign In as Owner Admin
          </button>
        )}
      </div>
    );
  }

  const pendingJobs = adminJobs.filter((j) => j.status === 'pending');
  const reviewedJobs = adminJobs.filter((j) => j.status !== 'pending');
  const pendingProfiles = adminProfiles.filter((p) => p.status === 'pending');
  const reviewedProfiles = adminProfiles.filter((p) => p.status !== 'pending');
  const adminCreatedProfiles = adminProfiles.filter(
    (p) => p.authorId === user.uid && p.id !== `profile_${user.uid}`
  );

  const resetWorkerForm = () => {
    setEditingProfileId(null);
    setWorkerName('');
    setWorkerNameBn('');
    setWorkerAvatarUrl(null);
    setWorkerPhotoError(null);
    setWorkerSkill('');
    setWorkerCategory('local-skilled');
    setWorkerExperience('');
    setWorkerRate('');
    setWorkerDistrict('Cumilla');
    setWorkerBio('');
    setWorkerBioBn('');
    setWorkerPortfolio('');
    setWorkerPhone('');
    setWorkerWhatsapp('');
    setWorkerEmail('');
    setWorkerError(null);
  };

  const startEditProfile = (prof: SkillProfile) => {
    setEditingProfileId(prof.id);
    setWorkerName(prof.name);
    setWorkerNameBn(prof.nameBn || '');
    setWorkerAvatarUrl(prof.avatarUrl || null);
    setWorkerPhotoError(null);
    setWorkerSkill(prof.mainSkill);
    setWorkerCategory(prof.category);
    setWorkerExperience(prof.experience);
    setWorkerRate(prof.expectedRate);
    setWorkerDistrict(prof.district);
    setWorkerBio(prof.bio);
    setWorkerBioBn(prof.bioBn || '');
    setWorkerPortfolio(prof.portfolioUrl || '');
    setWorkerPhone(prof.contactPhone || '');
    setWorkerWhatsapp(prof.contactWhatsapp || '');
    setWorkerEmail(prof.contactEmail || '');
    setWorkerError(null);
    setWorkerSuccess(null);
    setActiveAdminTab('create-profiles');
    setTimeout(() => {
      document.getElementById('admin-worker-form')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleWorkerPhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    // Copy FileList before clearing input value (Android Chrome fix)
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const file = files[0];
    if (!file) return;

    setWorkerPhotoError(null);
    setWorkerPhotoCompressing(true);
    try {
      const compressed = await compressProfilePhoto(file, 250);
      setWorkerAvatarUrl(compressed);
    } catch (err) {
      setWorkerPhotoError(err instanceof Error ? err.message : 'Could not process photo.');
    } finally {
      setWorkerPhotoCompressing(false);
    }
  };

  const handleWorkerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (workerPhotoCompressing) return;

    setWorkerError(null);
    setWorkerSuccess(null);

    if (workerName.trim().length < 2) {
      setWorkerError('Please enter the worker name (at least 2 characters).');
      return;
    }
    if (workerSkill.trim().length < 2) {
      setWorkerError('Please enter the main skill (at least 2 characters).');
      return;
    }
    if (workerBio.trim().length < 10) {
      setWorkerError('Please enter a short bio (at least 10 characters).');
      return;
    }

    setSavingWorker(true);
    try {
      const payload = {
        name: workerName,
        nameBn: workerNameBn,
        avatarUrl: workerAvatarUrl,
        mainSkill: workerSkill,
        category: workerCategory,
        experience: workerExperience,
        expectedRate: workerRate,
        district: workerDistrict,
        bio: workerBio,
        bioBn: workerBioBn,
        portfolioUrl: workerPortfolio,
        contactPhone: workerPhone,
        contactWhatsapp: workerWhatsapp,
        contactEmail: workerEmail,
      };

      if (editingProfileId) {
        await updateAdminSkillProfile(editingProfileId, payload);
        await onRefresh();
        setWorkerSuccess(`Updated "${workerName.trim()}" successfully!`);
        resetWorkerForm();
      } else {
        await createAdminSkillProfile(payload);
        await onRefresh();
        setWorkerSuccess(
          `Created verified profile for "${workerName.trim()}"! It is now live on the Skill Profiles board.`
        );
        resetWorkerForm();
      }
    } catch (err) {
      setWorkerError(err instanceof Error ? err.message : 'Failed to save skill profile.');
    } finally {
      setSavingWorker(false);
    }
  };

  const handleAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleRecheckJobAi = async (job: JobListing) => {
    setAiCheckingId(job.id);
    try {
      const review = await analyzeListingForSafety({
        kind: 'job',
        title: job.title,
        titleBn: job.titleBn,
        description: job.description,
        descriptionBn: job.descriptionBn,
        budgetOrRate: job.budgetOrSalary,
        contactInfo: [
          job.contactMethod,
          job.contactPhone,
          job.contactWhatsapp,
          job.contactEmail,
        ]
          .filter(Boolean)
          .join(' '),
        district: job.district,
        ownerOrCompany: job.companyOrClient,
        extraNotes: `${job.subSkill} (${job.workType})`,
      });
      await updateJobAiReview(job.id, review);
      await onRefresh();
    } finally {
      setAiCheckingId(null);
    }
  };

  const handleRecheckProfileAi = async (prof: SkillProfile) => {
    setAiCheckingId(prof.id);
    try {
      const review = await analyzeListingForSafety({
        kind: 'profile',
        title: prof.mainSkill,
        titleBn: prof.nameBn,
        description: prof.bio,
        descriptionBn: prof.bioBn,
        budgetOrRate: prof.expectedRate,
        contactInfo: [
          prof.contactPhone,
          prof.contactWhatsapp,
          prof.contactEmail,
          prof.portfolioUrl,
        ]
          .filter(Boolean)
          .join(' '),
        district: prof.district,
        ownerOrCompany: prof.name,
        extraNotes: `Experience: ${prof.experience}`,
      });
      await updateProfileAiReview(prof.id, review);
      await onRefresh();
    } finally {
      setAiCheckingId(null);
    }
  };

  const handleSponsorSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSponsor(true);
    setSponsorStatus(null);
    try {
      await saveFeaturedSponsor(sponsorDraft);
      await onRefresh();
      setSponsorStatus('Featured Partner Banner saved and updated live!');
    } catch (err) {
      setSponsorStatus(err instanceof Error ? err.message : 'Failed to save sponsor banner.');
    } finally {
      setSavingSponsor(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Verified Owner Admin · {user.email}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Admin Moderation Console · অ্যাডমিন প্যানেল
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onRefresh()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* Admin Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveAdminTab('moderation')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeAdminTab === 'moderation'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>
            Moderation Console
            {pendingJobs.length + pendingProfiles.length > 0
              ? ` (${pendingJobs.length + pendingProfiles.length})`
              : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveAdminTab('create-profiles')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeAdminTab === 'create-profiles'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <span>
            👥 Create Skilled Profiles (Admin — up to 10) · {adminCreatedProfiles.length}/10+
          </span>
        </button>
      </div>

      {activeAdminTab === 'create-profiles' ? (
        <div className="space-y-8">
          <section
            id="admin-worker-form"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <Users className="w-4 h-4" />
                  <span>
                    Admin Direct Publisher · Auto-Approved &amp; Verified ✓ ({adminCreatedProfiles.length} / 10+ created)
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {editingProfileId
                    ? 'Edit Skilled Worker Profile · প্রোফাইল সম্পাদনা করুন'
                    : 'Create Skilled Worker Profile · নতুন দক্ষ কর্মী যুক্ত করুন'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  Add profiles for local skilled workers who do not have accounts yet. Every profile gets its own unique Firestore document ID so your own Admin profile is never overwritten.
                </p>
              </div>
              {editingProfileId && (
                <button
                  type="button"
                  onClick={resetWorkerForm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 self-start cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel Edit</span>
                </button>
              )}
            </div>

            <form onSubmit={handleWorkerSubmit} className="space-y-5">
              {/* Sharp 250x250 Profile Photo Upload */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center shrink-0">
                  {workerAvatarUrl ? (
                    <img
                      src={workerAvatarUrl}
                      alt="Worker profile preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="w-7 h-7 text-emerald-700 dark:text-emerald-400" />
                  )}
                </div>
                <div className="space-y-2 flex-1 min-w-0">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Profile Photo (250×250 Sharp) · প্রোফাইল ছবি আপলোড করুন
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Auto center-cropped in browser without Firebase Storage (100% free plan compatible).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="admin-worker-photo-input"
                      type="file"
                      accept="image/*"
                      onChange={handleWorkerPhotoChange}
                      className="sr-only"
                    />
                    <label
                      htmlFor="admin-worker-photo-input"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors cursor-pointer"
                    >
                      {workerPhotoCompressing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {workerPhotoCompressing
                          ? 'Compressing photo...'
                          : workerAvatarUrl
                          ? 'Change Photo'
                          : 'Choose Photo'}
                      </span>
                    </label>
                    {workerAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setWorkerAvatarUrl(null)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/70 bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove Photo</span>
                      </button>
                    )}
                  </div>
                  {workerPhotoError && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {workerPhotoError}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Worker Full Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.nameMax}
                    value={workerName}
                    onChange={(e) => setWorkerName(e.target.value)}
                    placeholder="e.g. Md. Karim Uddin"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    নাম (বাংলা, Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.nameMax}
                    value={workerNameBn}
                    onChange={(e) => setWorkerNameBn(e.target.value)}
                    placeholder="যেমন: মো. করিম উদ্দিন"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Main Skill *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.nameMax}
                    value={workerSkill}
                    onChange={(e) => setWorkerSkill(e.target.value)}
                    placeholder="e.g. Home Electrician"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Category *
                  </label>
                  <select
                    value={workerCategory}
                    onChange={(e) => setWorkerCategory(e.target.value as WorkCategory)}
                    className={INPUT_CLASS}
                  >
                    {WORK_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    District *
                  </label>
                  <select
                    value={workerDistrict}
                    onChange={(e) => setWorkerDistrict(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Experience *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={1}
                    maxLength={FIELD_LIMITS.experienceMax}
                    value={workerExperience}
                    onChange={(e) => setWorkerExperience(e.target.value)}
                    placeholder="e.g. 5 Years"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Expected Rate / Fee *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={FIELD_LIMITS.budgetMax}
                    value={workerRate}
                    onChange={(e) => setWorkerRate(e.target.value)}
                    placeholder="e.g. 500 BDT / visit or Negotiable"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bio / Services Description (English) *
                  </label>
                  <textarea
                    required
                    rows={3}
                    minLength={10}
                    maxLength={FIELD_LIMITS.bioMax}
                    value={workerBio}
                    onChange={(e) => setWorkerBio(e.target.value)}
                    placeholder="Describe skills, service areas, and reliability..."
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    বিস্তারিত বিবরণ (বাংলা, Optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={FIELD_LIMITS.bioMax}
                    value={workerBioBn}
                    onChange={(e) => setWorkerBioBn(e.target.value)}
                    placeholder="কাজের অভিজ্ঞতা, এলাকা ও সেবার বিবরণ লিখুন..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    maxLength={FIELD_LIMITS.phoneMax}
                    value={workerPhone}
                    onChange={(e) => setWorkerPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    maxLength={FIELD_LIMITS.phoneMax}
                    value={workerWhatsapp}
                    onChange={(e) => setWorkerWhatsapp(e.target.value)}
                    placeholder="8801XXXXXXXXX"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    maxLength={FIELD_LIMITS.emailMax}
                    value={workerEmail}
                    onChange={(e) => setWorkerEmail(e.target.value)}
                    placeholder="worker@example.com"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Portfolio URL (Optional)
                  </label>
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.portfolioMax}
                    value={workerPortfolio}
                    onChange={(e) => setWorkerPortfolio(e.target.value)}
                    placeholder="https://..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {workerError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/35 px-4 py-3 text-xs sm:text-sm font-medium text-red-800 dark:text-red-300"
                >
                  {workerError}
                </div>
              )}

              {workerSuccess && (
                <div
                  role="status"
                  className="rounded-lg border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950/35 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200"
                >
                  {workerSuccess}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                {editingProfileId && (
                  <button
                    type="button"
                    onClick={resetWorkerForm}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingWorker || workerPhotoCompressing}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {savingWorker || workerPhotoCompressing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UserPlus className="w-4 h-4" />
                  )}
                  <span>
                    {workerPhotoCompressing
                      ? 'Compressing photo...'
                      : savingWorker
                      ? editingProfileId
                        ? 'Saving Changes...'
                        : 'Creating Profile...'
                      : editingProfileId
                      ? 'Save Profile Changes'
                      : 'Create & Verify Profile ✓'}
                  </span>
                </button>
              </div>
            </form>
          </section>

          {/* Admin-Created Worker Profiles List */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Admin-Created Worker Profiles ({adminCreatedProfiles.length} / 10+)
              </h2>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Each profile uses a unique Firestore document ID
              </span>
            </div>

            {adminCreatedProfiles.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
                No extra skilled worker profiles created yet. Use the form above to add up to 10+ local workers — they appear immediately on the public Skill Profiles board as Verified ✓.
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
                {adminCreatedProfiles.map((prof) => (
                  <div
                    key={prof.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AdminAvatarThumb name={prof.name} avatarUrl={prof.avatarUrl} />
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {prof.status}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{prof.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{prof.district}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{prof.expectedRate}</span>
                          {prof.verified && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                <BadgeCheck className="w-3.5 h-3.5" />
                                <span>Verified</span>
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {prof.name}
                          {prof.nameBn ? ` (${prof.nameBn})` : ''} — {prof.mainSkill}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === prof.id}
                        onClick={() => startEditProfile(prof)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === prof.id}
                        onClick={() =>
                          handleAction(prof.id, async () => {
                            await deleteSkillProfile(prof.id);
                            if (editingProfileId === prof.id) resetWorkerForm();
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/70 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-8">

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Pending Jobs</div>
          <div className="text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono-tabular mt-1">
            {pendingJobs.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Pending Profiles</div>
          <div className="text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono-tabular mt-1">
            {pendingProfiles.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Reviewed Jobs</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {reviewedJobs.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Skill Profiles</div>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono-tabular mt-1">
            {reviewedProfiles.filter((p) => p.status === 'approved').length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 col-span-2 sm:col-span-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">Contact Inbox</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {contactMessages.length}
          </div>
        </div>
      </div>

      {/* Pending Job Posts */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Pending Job Posts · কাজের বিজ্ঞাপন অনুমোদন ({pendingJobs.length})
        </h2>

        {pendingJobs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            No pending job submissions right now. All user-submitted jobs have been moderated.
          </div>
        ) : (
          <div className="space-y-4">
            {pendingJobs.map((job) => (
              <div
                key={job.id}
                className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {job.category} · {job.subSkill} · {job.district} · By {job.authorName}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {job.title}
                      {job.titleBn && (
                        <span className="block text-sm font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                          {job.titleBn}
                        </span>
                      )}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {job.description}
                    </p>
                    <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                      Company: {job.companyOrClient} · Budget:{' '}
                      <span className="font-mono-tabular">{job.budgetOrSalary}</span> · Contact:{' '}
                      {job.contactMethod}
                    </p>

                    {job.images && job.images.length > 0 && (
                      <div className="pt-1 space-y-1.5">
                        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                          <Images className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                          <span>Uploaded Photos ({job.images.length}) — click to enlarge</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {job.images.map((imgUrl, idx) => (
                            <button
                              key={`${job.id}-img-${idx}`}
                              type="button"
                              onClick={() =>
                                setPhotoPreview({
                                  title: job.title,
                                  images: job.images || [],
                                  index: idx,
                                })
                              }
                              className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-emerald-600 cursor-pointer"
                            >
                              <img
                                src={imgUrl}
                                alt={`${job.title} attachment ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => handleAction(job.id, () => updateJobStatus(job.id, 'approved'))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => handleAction(job.id, () => approveAndVerifyJob(job.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer disabled:opacity-60"
                    >
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>Approve &amp; Verify ✓</span>
                    </button>
                    <button
                      type="button"
                      disabled={aiCheckingId === job.id || busyId === job.id}
                      onClick={() => handleRecheckJobAi(job)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-60"
                    >
                      {aiCheckingId === job.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Bot className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      )}
                      <span>
                        {aiCheckingId === job.id ? 'Checking...' : '🤖 Re-check with AI'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => handleAction(job.id, () => updateJobStatus(job.id, 'rejected'))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-300 text-xs font-semibold hover:bg-amber-50 cursor-pointer disabled:opacity-60"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => handleAction(job.id, () => deleteJobListing(job.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-900/70 bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <AiReviewPanel review={job.aiReview} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pending Skill Profiles */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Pending Skill Profiles · দক্ষ কর্মী প্রোফাইল অনুমোদন ({pendingProfiles.length})
        </h2>

        {pendingProfiles.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            No pending skill profiles right now. All user-submitted profiles have been reviewed.
          </div>
        ) : (
          <div className="space-y-4">
            {pendingProfiles.map((prof) => (
              <div
                key={prof.id}
                className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <AdminAvatarThumb name={prof.name} avatarUrl={prof.avatarUrl} />
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {prof.category} · {prof.district} · Exp: {prof.experience} · Rate:{' '}
                        <span className="font-mono-tabular font-semibold">{prof.expectedRate}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {prof.name}
                        {prof.nameBn ? ` (${prof.nameBn})` : ''} — {prof.mainSkill}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300">{prof.bio}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {[
                          prof.contactWhatsapp && `WhatsApp: ${prof.contactWhatsapp}`,
                          prof.contactPhone && `Phone: ${prof.contactPhone}`,
                          prof.contactEmail && `Email: ${prof.contactEmail}`,
                          prof.portfolioUrl && `Portfolio: ${prof.portfolioUrl}`,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'No direct contact fields provided'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === prof.id}
                      onClick={() =>
                        handleAction(prof.id, () => updateProfileStatus(prof.id, 'approved'))
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === prof.id}
                      onClick={() => handleAction(prof.id, () => approveAndVerifyProfile(prof.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer disabled:opacity-60"
                    >
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>Approve &amp; Verify ✓</span>
                    </button>
                    <button
                      type="button"
                      disabled={aiCheckingId === prof.id || busyId === prof.id}
                      onClick={() => handleRecheckProfileAi(prof)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-60"
                    >
                      {aiCheckingId === prof.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Bot className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      )}
                      <span>
                        {aiCheckingId === prof.id ? 'Checking...' : '🤖 Re-check with AI'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === prof.id}
                      onClick={() =>
                        handleAction(prof.id, () => updateProfileStatus(prof.id, 'rejected'))
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-300 text-xs font-semibold hover:bg-amber-50 cursor-pointer disabled:opacity-60"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === prof.id}
                      onClick={() => handleAction(prof.id, () => deleteSkillProfile(prof.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-900/70 bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <AiReviewPanel review={prof.aiReview} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All Live / Reviewed Jobs + Verified Toggle */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Reviewed Jobs &amp; Verified Badges ({reviewedJobs.length})
        </h2>
        {reviewedJobs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            No reviewed jobs in Firestore yet.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
            {reviewedJobs.map((job) => (
              <div
                key={job.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                    <span
                      className={`font-semibold ${
                        job.status === 'approved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {job.status}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{job.district}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.companyOrClient}</span>
                    {job.images && job.images.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoPreview({
                              title: job.title,
                              images: job.images || [],
                              index: 0,
                            })
                          }
                          className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          <Images className="w-3.5 h-3.5" />
                          <span>{job.images.length} photos</span>
                        </button>
                      </>
                    )}
                    {job.aiReview && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {job.aiReview.verdict === 'safe'
                            ? `🟢 Safe (${job.aiReview.score})`
                            : job.aiReview.verdict === 'caution'
                            ? `🟡 Caution (${job.aiReview.score})`
                            : `🔴 Risk (${job.aiReview.score})`}
                        </span>
                      </>
                    )}
                    {job.verified && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                          <BadgeCheck className="w-3.5 h-3.5" />
                          <span>Verified</span>
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {job.title}
                  </p>
                  {job.images && job.images.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1.5">
                      {job.images.map((imgUrl, idx) => (
                        <button
                          key={`${job.id}-rev-img-${idx}`}
                          type="button"
                          onClick={() =>
                            setPhotoPreview({
                              title: job.title,
                              images: job.images || [],
                              index: idx,
                            })
                          }
                          aria-label={`View photo ${idx + 1} for ${job.title}`}
                          className="w-10 h-10 rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-emerald-600 cursor-pointer shrink-0"
                        >
                          <img
                            src={imgUrl}
                            alt={`${job.title} attachment ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={aiCheckingId === job.id || busyId === job.id}
                    onClick={() => handleRecheckJobAi(job)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                  >
                    {aiCheckingId === job.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Bot className="w-3.5 h-3.5" />
                    )}
                    <span>Re-check AI</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === job.id}
                    onClick={() =>
                      handleAction(job.id, () => toggleJobVerified(job.id, !job.verified))
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      job.verified
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>{job.verified ? 'Verified ON' : 'Verify Job'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === job.id}
                    onClick={() => handleAction(job.id, () => deleteJobListing(job.id))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/70 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Skill Profiles Moderation + Verified Toggle */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Reviewed Skill Profiles &amp; Verification ({reviewedProfiles.length})
        </h2>
        {reviewedProfiles.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            No reviewed skill profiles in Firestore yet.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
            {reviewedProfiles.map((prof) => (
              <div
                key={prof.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AdminAvatarThumb name={prof.name} avatarUrl={prof.avatarUrl} />
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                      <span
                        className={`font-semibold ${
                          prof.status === 'approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {prof.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{prof.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{prof.district}</span>
                      <span aria-hidden="true">·</span>
                      <span>{prof.expectedRate}</span>
                      {prof.aiReview && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {prof.aiReview.verdict === 'safe'
                              ? `🟢 Safe (${prof.aiReview.score})`
                              : prof.aiReview.verdict === 'caution'
                              ? `🟡 Caution (${prof.aiReview.score})`
                              : `🔴 Risk (${prof.aiReview.score})`}
                          </span>
                        </>
                      )}
                      {prof.verified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                            <BadgeCheck className="w-3.5 h-3.5" />
                            <span>Verified</span>
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {prof.name} — {prof.mainSkill}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === prof.id}
                    onClick={() => startEditProfile(prof)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={aiCheckingId === prof.id || busyId === prof.id}
                    onClick={() => handleRecheckProfileAi(prof)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                  >
                    {aiCheckingId === prof.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Bot className="w-3.5 h-3.5" />
                    )}
                    <span>Re-check AI</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === prof.id}
                    onClick={() =>
                      handleAction(prof.id, () => toggleProfileVerified(prof.id, !prof.verified))
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      prof.verified
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>{prof.verified ? 'Verified ON' : 'Verify Profile'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === prof.id}
                    onClick={() => handleAction(prof.id, () => deleteSkillProfile(prof.id))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/70 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Featured Sponsor / Partner Banner Manager */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Featured Sponsor / Partner Banner · স্পন্সর ব্যানার সেটিংস
          </h2>
        </div>

        <form
          onSubmit={handleSponsorSave}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Show Featured Partner Banner on Home Page
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Toggle ON/OFF or update sponsor link for monetization and partner promotions.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSponsorDraft((prev) => ({ ...prev, enabled: !prev.enabled }))
              }
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                sponsorDraft.enabled
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {sponsorDraft.enabled ? 'Banner: ON' : 'Banner: OFF'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sponsor / Partner Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={sponsorDraft.sponsorName}
                onChange={(e) =>
                  setSponsorDraft((prev) => ({ ...prev, sponsorName: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                CTA Button Text *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={sponsorDraft.ctaText}
                onChange={(e) =>
                  setSponsorDraft((prev) => ({ ...prev, ctaText: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Headline (English) *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={sponsorDraft.title}
                onChange={(e) =>
                  setSponsorDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Headline (Bangla, Optional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={sponsorDraft.titleBn || ''}
                onChange={(e) =>
                  setSponsorDraft((prev) => ({ ...prev, titleBn: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target URL *
            </label>
            <input
              type="url"
              required
              maxLength={300}
              value={sponsorDraft.linkUrl}
              onChange={(e) =>
                setSponsorDraft((prev) => ({ ...prev, linkUrl: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Short Description *
            </label>
            <textarea
              required
              rows={2}
              minLength={4}
              maxLength={400}
              value={sponsorDraft.description}
              onChange={(e) =>
                setSponsorDraft((prev) => ({ ...prev, description: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>

          {sponsorStatus && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {sponsorStatus}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSponsor}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSponsor ? 'Saving...' : 'Save Sponsor Banner'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Contact / Complaint Messages Inbox */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Inbox className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Contact &amp; Feedback Inbox · অভিযোগ ও পরামর্শ ({contactMessages.length})
          </h2>
        </div>

        {contactMessages.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            No contact messages received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {contactMessages.map((msg) => (
              <div
                key={msg.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    From <strong className="text-slate-800 dark:text-slate-200">{msg.name}</strong> ·{' '}
                    {msg.emailOrPhone} · {msg.createdAtLabel}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {msg.subject}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">
                    {msg.message}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === msg.id}
                  onClick={() => handleAction(msg.id, () => deleteContactMessage(msg.id))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/70 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 self-start shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
        </div>
      )}

      {/* Zoomable Photo Inspection Lightbox for Admin */}
      {photoPreview && photoPreview.images.length > 0 && (
        <ZoomableImageLightbox
          title={photoPreview.title}
          images={photoPreview.images}
          index={photoPreview.index}
          onIndexChange={(next) =>
            setPhotoPreview((prev) => (prev ? { ...prev, index: next } : null))
          }
          onClose={() => setPhotoPreview(null)}
        />
      )}
    </div>
  );
}
