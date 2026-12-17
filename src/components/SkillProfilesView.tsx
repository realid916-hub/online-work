import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Search,
  MapPin,
  ExternalLink,
  Phone,
  MessageCircle,
  Mail,
  Briefcase,
  UserPlus,
  BadgeCheck,
  Heart,
  Share2,
  Star,
  X,
  Check,
  Send,
} from 'lucide-react';
import {
  DISTRICTS,
  FIELD_LIMITS,
  WORK_CATEGORIES,
  type AppTab,
  type SkillProfile,
  type SkillReview,
  type WorkCategory,
} from '../types';
import { submitSkillReview } from '../services/marketplaceService';
import { shareListing, toTelHref, toWhatsAppHref } from '../utils/contactHelpers';

interface SkillProfilesViewProps {
  profiles: SkillProfile[];
  reviews: SkillReview[];
  loading: boolean;
  user: User | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  savedProfileIds: string[];
  onToggleSaveProfile: (profileId: string) => void;
  onReviewAdded: (review: SkillReview) => void;
  onOpenAuth: () => void;
  onNavigateTab: (tab: AppTab) => void;
}

function AvatarVisual({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={`${name} profile portrait`}
        referrerPolicy={avatarUrl.startsWith('data:') ? undefined : 'no-referrer'}
        onError={() => setImgFailed(true)}
        className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
      />
    );
  }

  return (
    <div
      aria-label={`${name} avatar`}
      className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold text-lg shrink-0"
    >
      {initials || 'OW'}
    </div>
  );
}

export function SkillProfilesView({
  profiles,
  reviews,
  loading,
  user,
  searchQuery,
  onSearchChange,
  savedProfileIds,
  onToggleSaveProfile,
  onReviewAdded,
  onOpenAuth,
  onNavigateTab,
}: SkillProfilesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | WorkCategory>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All Bangladesh');
  const [savedOnly, setSavedOnly] = useState(false);
  const [activeProfile, setActiveProfile] = useState<SkillProfile | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Review form state inside detail modal
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const savedSet = useMemo(() => new Set(savedProfileIds), [savedProfileIds]);

  const reviewsByProfile = useMemo(() => {
    const map = new Map<string, SkillReview[]>();
    for (const r of reviews) {
      const list = map.get(r.profileId) || [];
      list.push(r);
      map.set(r.profileId, list);
    }
    return map;
  }, [reviews]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profiles.filter((p) => {
      if (savedOnly && !savedSet.has(p.id)) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (
        selectedDistrict !== 'All Bangladesh' &&
        p.district.toLowerCase() !== selectedDistrict.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.nameBn || '').toLowerCase().includes(q) ||
        p.mainSkill.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q) ||
        (p.bioBn || '').toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q)
      );
    });
  }, [profiles, searchQuery, savedOnly, savedSet, selectedCategory, selectedDistrict]);

  const getCategoryShort = (cat: WorkCategory) => {
    return WORK_CATEGORIES.find((c) => c.id === cat)?.shortLabel || cat;
  };

  const getRatingSummary = (profileId: string) => {
    const list = reviewsByProfile.get(profileId) || [];
    if (list.length === 0) return null;
    const avg = list.reduce((sum, r) => sum + r.rating, 0) / list.length;
    return { avg: avg.toFixed(1), count: list.length };
  };

  const handleShare = async (profile: SkillProfile) => {
    const outcome = await shareListing({
      title: `${profile.name} — ${profile.mainSkill}`,
      text: `${profile.mainSkill} (${profile.expectedRate}) · ${profile.district}`,
    });
    if (outcome === 'copied' || outcome === 'shared') {
      setCopiedId(profile.id);
      setTimeout(() => setCopiedId((prev) => (prev === profile.id ? null : prev)), 2000);
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !commentInput.trim()) return;
    setSubmittingReview(true);
    setReviewMsg(null);
    try {
      const created = await submitSkillReview({
        profileId: activeProfile.id,
        rating: ratingInput,
        comment: commentInput,
      });
      onReviewAdded(created);
      setCommentInput('');
      setRatingInput(5);
      setReviewMsg('ধন্যবাদ! আপনার রেটিং ও রিভিউ যুক্ত হয়েছে। (Thank you! Review published.)');
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Could not post review right now.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeReviews = activeProfile ? reviewsByProfile.get(activeProfile.id) || [] : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Skill Profiles · দক্ষ কর্মী ও ফ্রিল্যান্সার
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
            Browse verified freelancers, office specialists, and local technicians ready for hire across Bangladesh.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('post-work')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Create My Skill Profile</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, skill, graphic design, tutor..."
              aria-label="Search skill profiles"
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as 'all' | WorkCategory)}
              aria-label="Filter profiles by category"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="all">All Categories · সকল ক্যাটাগরি</option>
              {WORK_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              aria-label="Filter profiles by district"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d === 'All Bangladesh' ? 'All Districts · সারাদেশ' : d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              savedOnly
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-300'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${savedOnly ? 'fill-rose-600 text-rose-600' : ''}`}
            />
            <span>Saved Profiles ({savedProfileIds.length})</span>
          </button>

          <span className="text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
            {filteredProfiles.length} {filteredProfiles.length === 1 ? 'profile' : 'profiles'}
          </span>
        </div>
      </div>

      {/* Profiles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
            />
          ))}
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {savedOnly
              ? 'No saved skill profiles yet · কোনো প্রোফাইল সেভ করা হয়নি'
              : 'No matching profiles found · কোনো প্রোফাইল পাওয়া যায়নি'}
          </h3>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setSelectedCategory('all');
              setSelectedDistrict('All Bangladesh');
              setSavedOnly(false);
            }}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-600 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProfiles.map((profile) => {
            const ratingSummary = getRatingSummary(profile.id);
            const isSaved = savedSet.has(profile.id);
            const isCopied = copiedId === profile.id;

            return (
              <article
                key={profile.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <AvatarVisual name={profile.name} avatarUrl={profile.avatarUrl} />
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveProfile(profile);
                            setReviewMsg(null);
                          }}
                          className="text-left text-lg font-bold text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 truncate cursor-pointer"
                        >
                          {profile.name}
                        </button>
                        {profile.verified && (
                          <span
                            title="Verified by Admin"
                            className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0"
                          >
                            <BadgeCheck className="w-4 h-4" />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                      {profile.nameBn && (
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {profile.nameBn}
                        </p>
                      )}
                      <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-400 leading-snug">
                        {profile.mainSkill}
                      </p>
                    </div>
                  </div>

                  {/* Unboxed Metadata Line + Rating */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>{getCategoryShort(profile.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.experience} exp</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {profile.district}
                    </span>
                    {ratingSummary && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 font-mono-tabular">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>
                            {ratingSummary.avg} ({ratingSummary.count})
                          </span>
                        </span>
                      </>
                    )}
                  </div>

                  <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    <p className="line-clamp-3">{profile.bio}</p>
                    {profile.bioBn && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 pt-1 line-clamp-2">
                        {profile.bioBn}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-4 mt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Expected Rate</span>
                    <span className="font-bold text-slate-900 dark:text-white font-mono-tabular">
                      {profile.expectedRate}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProfile(profile);
                        setReviewMsg(null);
                      }}
                      className="flex-1 py-2 px-3 rounded-lg bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-700 dark:hover:bg-emerald-600 transition-colors cursor-pointer"
                    >
                      Profile &amp; Reviews
                    </button>

                    {profile.portfolioUrl && (
                      <a
                        href={profile.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Portfolio</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {/* 1-Tap Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    {profile.contactWhatsapp && (
                      <a
                        href={toWhatsAppHref(profile.contactWhatsapp, profile.mainSkill)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="WhatsApp"
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WA</span>
                      </a>
                    )}
                    {profile.contactPhone && (
                      <a
                        href={toTelHref(profile.contactPhone)}
                        title="Call"
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call</span>
                      </a>
                    )}
                    {profile.contactEmail && (
                      <a
                        href={`mailto:${profile.contactEmail}`}
                        title="Email"
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email</span>
                      </a>
                    )}

                    <div className="ml-auto flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleShare(profile)}
                        aria-label={`Share ${profile.name}`}
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSaveProfile(profile.id)}
                        aria-label={isSaved ? 'Unsave profile' : 'Save profile'}
                        className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                          isSaved
                            ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-rose-300'
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${isSaved ? 'fill-rose-600 text-rose-600' : ''}`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Skill Profile Detail & Reviews Modal */}
      {activeProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-detail-title"
        >
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-start gap-4 min-w-0">
                <AvatarVisual name={activeProfile.name} avatarUrl={activeProfile.avatarUrl} />
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2
                      id="profile-detail-title"
                      className="text-xl font-bold text-slate-900 dark:text-white"
                    >
                      {activeProfile.name}
                    </h2>
                    {activeProfile.verified && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <BadgeCheck className="w-4 h-4" />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>
                  {activeProfile.nameBn && (
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {activeProfile.nameBn}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-400">
                    {activeProfile.mainSkill}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveProfile(null)}
                aria-label="Close profile modal"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    District
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {activeProfile.district}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Experience
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {activeProfile.experience}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Expected Rate
                  </span>
                  <span className="font-bold text-emerald-800 dark:text-emerald-400 font-mono-tabular">
                    {activeProfile.expectedRate}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                <p>{activeProfile.bio}</p>
                {activeProfile.bioBn && (
                  <p className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    {activeProfile.bioBn}
                  </p>
                )}
              </div>

              {/* Direct Contact & Actions */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Direct Hire &amp; Contact · সরাসরি যোগাযোগ করুন
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {activeProfile.contactWhatsapp && (
                    <a
                      href={toWhatsAppHref(activeProfile.contactWhatsapp, activeProfile.mainSkill)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {activeProfile.contactPhone && (
                    <a
                      href={toTelHref(activeProfile.contactPhone)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{activeProfile.contactPhone}</span>
                    </a>
                  )}
                  {activeProfile.contactEmail && (
                    <a
                      href={`mailto:${activeProfile.contactEmail}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{activeProfile.contactEmail}</span>
                    </a>
                  )}
                  {activeProfile.portfolioUrl && (
                    <a
                      href={activeProfile.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <span>Portfolio</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleShare(activeProfile)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{copiedId === activeProfile.id ? 'Copied' : 'Share'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSaveProfile(activeProfile.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                      savedSet.has(activeProfile.id)
                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        savedSet.has(activeProfile.id) ? 'fill-rose-600 text-rose-600' : ''
                      }`}
                    />
                    <span>{savedSet.has(activeProfile.id) ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </div>

              {/* Star Ratings & Reviews */}
              <section className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Client Ratings &amp; Reviews · রিভিউ ({activeReviews.length})
                  </h3>
                </div>

                {activeReviews.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No reviews yet. Be the first client to share honest feedback!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {activeReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {rev.authorName}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-amber-500">
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star
                                key={idx}
                                className={`w-3.5 h-3.5 ${
                                  idx < rev.rating
                                    ? 'fill-amber-500 text-amber-500'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                            ))}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                          {rev.comment}
                        </p>
                        <p className="text-[11px] text-slate-400">{rev.createdAtLabel}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Review Form */}
                {user ? (
                  <form
                    onSubmit={handleReviewSubmit}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Leave a Star Rating · রেটিং দিন
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => setRatingInput(starVal)}
                            aria-label={`Rate ${starVal} stars`}
                            className="p-0.5 cursor-pointer"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                starVal <= ratingInput
                                  ? 'fill-amber-500 text-amber-500'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      required
                      rows={2}
                      minLength={2}
                      maxLength={FIELD_LIMITS.reviewCommentMax}
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder="Write short feedback in Bangla or English..."
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    {reviewMsg && (
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        {reviewMsg}
                      </p>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{submittingReview ? 'Submitting...' : 'Submit Review'}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      Sign in to leave a rating or review for {activeProfile.name}.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProfile(null);
                        onOpenAuth();
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Sign In
                    </button>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
