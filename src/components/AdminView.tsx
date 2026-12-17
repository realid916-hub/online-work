import { useEffect, useState, type FormEvent } from 'react';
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
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  type ContactMessage,
  type JobListing,
  type SkillProfile,
  type SponsorBanner,
} from '../types';
import {
  deleteContactMessage,
  deleteJobListing,
  deleteSkillProfile,
  saveFeaturedSponsor,
  toggleJobVerified,
  toggleProfileVerified,
  updateJobStatus,
} from '../services/marketplaceService';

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
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sponsorDraft, setSponsorDraft] = useState<SponsorBanner>(sponsorBanner);
  const [savingSponsor, setSavingSponsor] = useState(false);
  const [sponsorStatus, setSponsorStatus] = useState<string | null>(null);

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

  const handleAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
      await onRefresh();
    } finally {
      setBusyId(null);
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

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Pending Job Posts</div>
          <div className="text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono-tabular mt-1">
            {pendingJobs.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Reviewed Jobs</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {reviewedJobs.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Live Skill Profiles</div>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono-tabular mt-1">
            {adminProfiles.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Contact Inbox</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {contactMessages.length}
          </div>
        </div>
      </div>

      {/* Pending Job Posts */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Pending Job Approvals · অনুমোদনের অপেক্ষায় ({pendingJobs.length})
        </h2>

        {pendingJobs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            No pending job submissions right now. All user-submitted jobs have been moderated.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingJobs.map((job) => (
              <div
                key={job.id}
                className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {job.category} · {job.subSkill} · {job.district} · By {job.authorName}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {job.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                    {job.description}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                    Budget: <span className="font-mono-tabular">{job.budgetOrSalary}</span> ·
                    Contact: {job.contactMethod}
                  </p>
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
                    <span>Delete Spam</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All Live / Reviewed Jobs + Verified Toggle */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Submitted Jobs &amp; Verified Badges ({reviewedJobs.length})
        </h2>
        {reviewedJobs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            No user-submitted jobs in Firestore yet.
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
                </div>

                <div className="flex items-center gap-2 shrink-0">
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
          Published Skill Profiles &amp; Verification ({adminProfiles.length})
        </h2>
        {adminProfiles.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            No user-submitted skill profiles in Firestore yet.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
            {adminProfiles.map((prof) => (
              <div
                key={prof.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AdminAvatarThumb name={prof.name} avatarUrl={prof.avatarUrl} />
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                      <span>{prof.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{prof.district}</span>
                      <span aria-hidden="true">·</span>
                      <span>{prof.expectedRate}</span>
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

                <div className="flex items-center gap-2 shrink-0">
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
  );
}
