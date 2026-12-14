import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Trash2,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { ADMIN_EMAIL, type JobListing, type SkillProfile } from '../types';
import {
  deleteJobListing,
  deleteSkillProfile,
  updateJobStatus,
} from '../services/marketplaceService';

interface AdminViewProps {
  user: User | null;
  isAdmin: boolean;
  adminJobs: JobListing[];
  adminProfiles: SkillProfile[];
  loading: boolean;
  onOpenAuth: () => void;
  onRefresh: () => Promise<void>;
}

export function AdminView({
  user,
  isAdmin,
  adminJobs,
  adminProfiles,
  loading,
  onOpenAuth,
  onRefresh,
}: AdminViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-700">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-slate-900">
            Owner Admin Moderation · অ্যাডমিন প্যানেল
          </h1>
          <p className="text-sm text-slate-600">
            This moderation workspace is reserved for the site owner ({ADMIN_EMAIL}) to approve pending job posts and remove spam or fake listings.
          </p>
        </div>
        {user ? (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="w-4 h-4" />
            <span>Verified Owner Admin · {user.email}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Admin Moderation Console · অ্যাডমিন প্যানেল
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onRefresh()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Pending Job Posts</div>
          <div className="text-2xl font-bold text-amber-700 font-mono-tabular mt-1">
            {pendingJobs.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Published / Reviewed Jobs</div>
          <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
            {reviewedJobs.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Live Skill Profiles</div>
          <div className="text-2xl font-bold text-emerald-700 font-mono-tabular mt-1">
            {adminProfiles.length}
          </div>
        </div>
      </div>

      {/* Pending Job Posts */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Pending Job Approvals · অনুমোদনের অপেক্ষায় ({pendingJobs.length})
        </h2>

        {pendingJobs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
            No pending job submissions right now. All user-submitted jobs have been moderated.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingJobs.map((job) => (
              <div
                key={job.id}
                className="bg-white border border-amber-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-500">
                    {job.category} · {job.subSkill} · {job.district} · By {job.authorName}
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{job.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-2">{job.description}</p>
                  <p className="text-xs text-slate-700 font-medium">
                    Budget: <span className="font-mono-tabular">{job.budgetOrSalary}</span> · Contact:{' '}
                    {job.contactMethod}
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 bg-white text-amber-900 text-xs font-semibold hover:bg-amber-50 cursor-pointer disabled:opacity-60"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === job.id}
                    onClick={() => handleAction(job.id, () => deleteJobListing(job.id))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-60"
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

      {/* All Live / Reviewed Jobs */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Submitted Jobs Directory ({reviewedJobs.length})
        </h2>
        {reviewedJobs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
            No user-submitted jobs in Firestore yet.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
            {reviewedJobs.map((job) => (
              <div
                key={job.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs text-slate-500">
                    <span
                      className={`font-semibold ${
                        job.status === 'approved' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {job.status}
                    </span>{' '}
                    · {job.district} · {job.companyOrClient}
                  </div>
                  <p className="text-sm font-bold text-slate-900 truncate">{job.title}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === job.id}
                  onClick={() => handleAction(job.id, () => deleteJobListing(job.id))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 self-start sm:self-auto cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Skill Profiles Moderation */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Published Skill Profiles ({adminProfiles.length})
        </h2>
        {adminProfiles.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
            No user-submitted skill profiles in Firestore yet.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
            {adminProfiles.map((prof) => (
              <div
                key={prof.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs text-slate-500">
                    {prof.category} · {prof.district} · {prof.expectedRate}
                  </div>
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {prof.name} — {prof.mainSkill}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === prof.id}
                  onClick={() => handleAction(prof.id, () => deleteSkillProfile(prof.id))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 self-start sm:self-auto cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
