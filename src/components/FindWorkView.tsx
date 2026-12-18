import { useMemo, useState } from 'react';
import {
  Search,
  AlertTriangle,
  MapPin,
  Briefcase,
  Globe,
  ArrowRight,
  X,
  PhoneCall,
  Building2,
  BadgeCheck,
  Heart,
  Share2,
  MessageCircle,
  Phone,
  Mail,
  ExternalLink,
  Check,
  Users,
  Images,
  ChevronLeft,
  ChevronRight,
  Maximize2,
} from 'lucide-react';
import {
  DISTRICTS,
  WORK_CATEGORIES,
  type AppTab,
  type JobListing,
  type SponsorBanner,
  type WorkCategory,
  type WorkType,
} from '../types';
import { HERO_BANNER_IMAGE } from '../data/seedData';
import {
  extractContactLinks,
  shareListing,
  toTelHref,
  toWhatsAppHref,
} from '../utils/contactHelpers';

interface FindWorkViewProps {
  jobs: JobListing[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  savedJobIds: string[];
  onToggleSaveJob: (jobId: string) => void;
  sponsorBanner: SponsorBanner;
  onNavigateTab: (tab: AppTab) => void;
}

export function FindWorkView({
  jobs,
  loading,
  searchQuery,
  onSearchChange,
  savedJobIds,
  onToggleSaveJob,
  sponsorBanner,
  onNavigateTab,
}: FindWorkViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | WorkCategory>('all');
  const [selectedWorkType, setSelectedWorkType] = useState<'all' | WorkType>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All Bangladesh');
  const [selectedSubSkill, setSelectedSubSkill] = useState<string>('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [activeJob, setActiveJob] = useState<JobListing | null>(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openJobModal = (job: JobListing, imgIndex = 0) => {
    setActiveJob(job);
    setSelectedImageIdx(imgIndex);
    setLightboxOpen(false);
  };

  const savedSet = useMemo(() => new Set(savedJobIds), [savedJobIds]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (savedOnly && !savedSet.has(job.id)) return false;
      if (selectedCategory !== 'all' && job.category !== selectedCategory) return false;
      if (selectedWorkType !== 'all' && job.workType !== selectedWorkType) return false;
      if (
        selectedDistrict !== 'All Bangladesh' &&
        job.district.toLowerCase() !== selectedDistrict.toLowerCase() &&
        job.district !== 'All Bangladesh'
      ) {
        return false;
      }
      if (
        selectedSubSkill &&
        !job.subSkill.toLowerCase().includes(selectedSubSkill.toLowerCase()) &&
        !job.title.toLowerCase().includes(selectedSubSkill.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        (job.titleBn || '').toLowerCase().includes(q) ||
        job.subSkill.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q) ||
        (job.descriptionBn || '').toLowerCase().includes(q) ||
        job.companyOrClient.toLowerCase().includes(q) ||
        job.district.toLowerCase().includes(q)
      );
    });
  }, [
    jobs,
    searchQuery,
    savedOnly,
    savedSet,
    selectedCategory,
    selectedWorkType,
    selectedDistrict,
    selectedSubSkill,
  ]);

  const handleCategoryPick = (cat: WorkCategory, subSkill = '') => {
    setSelectedCategory(cat);
    setSelectedSubSkill(subSkill);
    const el = document.getElementById('job-board-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const getCategoryShort = (cat: WorkCategory) => {
    return WORK_CATEGORIES.find((c) => c.id === cat)?.shortLabel || cat;
  };

  const handleShare = async (job: JobListing) => {
    const outcome = await shareListing({
      title: `${job.title} — Online Work`,
      text: `${job.title} (${job.budgetOrSalary}) · ${job.district}`,
    });
    if (outcome === 'copied' || outcome === 'shared') {
      setCopiedId(job.id);
      setTimeout(() => setCopiedId((prev) => (prev === job.id ? null : prev)), 2000);
    }
  };

  const activeContacts = activeJob ? extractContactLinks(activeJob) : {};

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Hero Smart Search Bar */}
      <section aria-label="Quick search" className="space-y-2">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-3 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="🔍 কাজ বা দক্ষ কর্মী খুঁজুন... e.g. Graphic, Tutor, Cumilla"
              aria-label="Search jobs or skilled professionals"
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#job-board-section"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-800 transition-colors whitespace-nowrap"
            >
              <span>Find Jobs ({filteredJobs.length})</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigateTab('skill-profiles')}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Skill Profiles</span>
            </button>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-10">
          <div className="space-y-5">
            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-400">
              অনলাইন ফ্রিল্যান্সিং, চাকরি ও দক্ষ কর্মীর বিশ্বস্ত ঠিকানা
            </p>
            <h1
              className="font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12] [text-wrap:balance]"
              style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3rem)' }}
            >
              Online Freelance Projects, Office Jobs &amp; Trusted Skills
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Connect directly with remote digital clients, local employers, and verified skilled professionals across Cumilla, Dhaka, Chattogram, Sylhet, Rajshahi, and all of Bangladesh.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#job-board-section"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Browse Work · কাজ খুঁজুন</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => onNavigateTab('post-work')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Post Work / Skill</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('guide')}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg text-emerald-800 dark:text-emerald-400 text-sm font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>কাজ শুরুর গাইড</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-8 mt-8 border-t border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                {jobs.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Active Openings</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                3 Sectors
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Remote &amp; District</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                AI Ready
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Bangla + English</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 relative">
            {!heroImgError ? (
              <img
                src={HERO_BANNER_IMAGE}
                alt="Bangladeshi creative freelancer working on graphic design projects at a clean desk"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <Globe className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mb-3" />
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Online Work Bangladesh
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Remote Digital &amp; Local Opportunities
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent p-5 text-white">
              <p className="text-xs font-medium text-emerald-200">Primary Highlight</p>
              <p className="text-sm font-semibold mt-0.5">
                Online Freelancing &amp; Digital Work · ঘরে বসেই আয় করুন
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Sponsor / Partner Banner Slot */}
      {sponsorBanner.enabled && (
        <section
          aria-label="Featured Partner"
          className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/25 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-800 dark:text-emerald-400 font-semibold">
              <span>Featured Partner · স্পন্সর</span>
              <span aria-hidden="true">·</span>
              <span>{sponsorBanner.sponsorName}</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {sponsorBanner.title}
            </h2>
            {sponsorBanner.titleBn && (
              <p className="text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-300">
                {sponsorBanner.titleBn}
              </p>
            )}
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {sponsorBanner.description}
            </p>
          </div>
          <a
            href={sponsorBanner.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 dark:bg-emerald-700 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 dark:hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{sponsorBanner.ctaText || 'Learn More'}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </section>
      )}

      {/* Three Main Work Categories (With Online Freelancing as Primary Focus) */}
      <section aria-labelledby="categories-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="categories-heading"
              className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
            >
              Three Work Sectors · কাজের প্রধান তিনটি ক্ষেত্র
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Click any skill below to filter matching openings immediately.
            </p>
          </div>
          {(selectedCategory !== 'all' || selectedSubSkill) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedSubSkill('');
              }}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline self-start sm:self-auto cursor-pointer"
            >
              Reset category filter
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {WORK_CATEGORIES.map((cat) => {
            const isPrimary = cat.featured;
            return (
              <div
                key={cat.id}
                className={`rounded-xl border p-6 flex flex-col justify-between transition-colors ${
                  isPrimary
                    ? 'lg:col-span-2 border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/25'
                    : 'lg:col-span-1 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                        {isPrimary ? 'Primary Focus · প্রধান ক্ষেত্র' : 'Verified Sector'}
                      </p>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                        {cat.labelEn}
                      </h3>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {cat.labelBn}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {cat.descriptionEn}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-1.5">
                    {cat.subSkills.map((skill) => {
                      const active =
                        selectedCategory === cat.id &&
                        selectedSubSkill.toLowerCase() === skill.toLowerCase();
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => handleCategoryPick(cat.id, skill)}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500 hover:text-emerald-800 dark:hover:text-emerald-300'
                          }`}
                        >
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-200/80 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleCategoryPick(cat.id, '')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    <span>View all in {cat.shortLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Safety Banner in Bangla */}
      <div
        role="alert"
        className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/80 dark:bg-amber-950/30 px-5 py-4 flex items-start sm:items-center gap-3 text-amber-950 dark:text-amber-200"
      >
        <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
        <p className="text-sm font-semibold leading-snug">
          সতর্কতা: কোনো কাজের জন্য অগ্রিম টাকা দেবেন না। যাচাই করে যোগাযোগ করুন।
          <span className="font-normal text-amber-900 dark:text-amber-300 ml-2 text-xs">
            (Never pay advance fees for any job. Verify before sharing personal documents.)
          </span>
        </p>
      </div>

      {/* Job Board & Search Filters */}
      <section id="job-board-section" className="space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search jobs, skills, Bangla/English..."
                aria-label="Filter job listings"
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
              />
            </div>

            {/* Category Select */}
            <div className="md:col-span-4">
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value as 'all' | WorkCategory);
                  setSelectedSubSkill('');
                }}
                aria-label="Filter by category"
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

            {/* District Select */}
            <div className="md:col-span-3">
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                aria-label="Filter by district"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {DISTRICTS.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist === 'All Bangladesh' ? 'All Bangladesh · সারাদেশ' : dist}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Work Type Segmented Filter + Saved Filter + Active Summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setSelectedWorkType('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    selectedWorkType === 'all'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  All Types
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWorkType('online-remote')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    selectedWorkType === 'online-remote'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Online Remote
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWorkType('local-district')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    selectedWorkType === 'local-district'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Local District
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSavedOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  savedOnly
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-300'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${savedOnly ? 'fill-rose-600 text-rose-600' : ''}`}
                />
                <span>Saved ({savedJobIds.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              {selectedSubSkill && (
                <button
                  type="button"
                  onClick={() => setSelectedSubSkill('')}
                  className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                >
                  <span>Skill: {selectedSubSkill}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-100">
                {filteredJobs.length} {filteredJobs.length === 1 ? 'opening' : 'openings'} found
              </span>
            </div>
          </div>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
              >
                <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-12 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
              </div>
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
            <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {savedOnly
                ? 'No saved jobs yet · কোনো কাজ সেভ করা হয়নি'
                : 'No matching jobs found · কোনো কাজ পাওয়া যায়নি'}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              {savedOnly
                ? 'Tap the Save ❤️ button on any job card to bookmark it here for quick access.'
                : 'Try clearing your search or switching district to All Bangladesh.'}
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setSelectedCategory('all');
                setSelectedWorkType('all');
                setSelectedDistrict('All Bangladesh');
                setSelectedSubSkill('');
                setSavedOnly(false);
              }}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-600 cursor-pointer"
            >
              Show All Jobs
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredJobs.map((job) => {
              const contacts = extractContactLinks(job);
              const isSaved = savedSet.has(job.id);
              const isCopied = copiedId === job.id;

              return (
                <article
                  key={job.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-2.5">
                    {/* Zero-pill unboxed metadata */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                        {getCategoryShort(job.category)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{job.subSkill}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {job.workType === 'online-remote' ? 'Online Remote' : 'Local District'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{job.createdAtLabel}</span>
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

                    {job.images && job.images.length > 0 && (
                      <button
                        type="button"
                        onClick={() => openJobModal(job, 0)}
                        className="relative block w-full h-44 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 group cursor-pointer"
                      >
                        <img
                          src={job.images[0]}
                          alt={`${job.title} preview`}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/80 text-white text-xs font-semibold">
                          <Images className="w-3.5 h-3.5" />
                          <span>
                            {job.images.length} {job.images.length === 1 ? 'photo' : 'photos'}
                          </span>
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openJobModal(job, 0)}
                      className="text-left block w-full group cursor-pointer"
                    >
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                        {job.title}
                      </h3>
                      {job.titleBn && (
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug mt-0.5">
                          {job.titleBn}
                        </p>
                      )}
                    </button>

                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {job.description}
                    </p>
                  </div>

                  <div className="pt-4 mt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular">
                          {job.budgetOrSalary}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5" />
                            {job.companyOrClient}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {job.district}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openJobModal(job, 0)}
                        className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-700 dark:hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Details &amp; Apply
                      </button>
                    </div>

                    {/* 1-Tap Direct Contact, Share & Save Action Strip */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                      {contacts.whatsapp && (
                        <a
                          href={toWhatsAppHref(contacts.whatsapp, job.title)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      {contacts.phone && (
                        <a
                          href={toTelHref(contacts.phone)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call</span>
                        </a>
                      )}
                      {contacts.email && (
                        <a
                          href={`mailto:${contacts.email}?subject=${encodeURIComponent(`Application: ${job.title}`)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Email</span>
                        </a>
                      )}

                      <div className="ml-auto flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleShare(job)}
                          aria-label={`Share ${job.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Share2 className="w-3.5 h-3.5" />
                              <span>Share</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSaveJob(job.id)}
                          aria-label={isSaved ? 'Remove from saved' : 'Save job'}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                            isSaved
                              ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-rose-300'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${isSaved ? 'fill-rose-600 text-rose-600' : ''}`}
                          />
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Job Detail Modal */}
      {activeJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-detail-title"
        >
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                    {getCategoryShort(activeJob.category)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeJob.subSkill}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeJob.workType === 'online-remote' ? 'Online Remote' : 'Local District'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeJob.district}</span>
                  {activeJob.verified && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        <span>Verified</span>
                      </span>
                    </>
                  )}
                </div>
                <h2
                  id="job-detail-title"
                  className="text-xl font-bold text-slate-900 dark:text-white"
                >
                  {activeJob.title}
                </h2>
                {activeJob.titleBn && (
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {activeJob.titleBn}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                aria-label="Close job details"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {activeJob.images && activeJob.images.length > 0 && (() => {
                const imgs = activeJob.images;
                const safeIdx = Math.min(selectedImageIdx, imgs.length - 1);
                return (
                  <div className="space-y-2.5">
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        className="block w-full h-56 sm:h-64 cursor-zoom-in"
                      >
                        <img
                          src={imgs[safeIdx]}
                          alt={`${activeJob.title} photo ${safeIdx + 1}`}
                          className="w-full h-full object-contain bg-slate-950/5 dark:bg-slate-950/40"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        aria-label="Open fullscreen photo gallery"
                        className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/75 text-white text-xs font-semibold hover:bg-slate-900 cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>
                          {safeIdx + 1}/{imgs.length}
                        </span>
                      </button>

                      {imgs.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedImageIdx((prev) => (prev - 1 + imgs.length) % imgs.length)
                            }
                            aria-label="Previous photo"
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/75 text-white flex items-center justify-center hover:bg-slate-900 cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedImageIdx((prev) => (prev + 1) % imgs.length)}
                            aria-label="Next photo"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/75 text-white flex items-center justify-center hover:bg-slate-900 cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>

                    {imgs.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {imgs.map((imgUrl, idx) => (
                          <button
                            key={`modal-thumb-${idx}`}
                            type="button"
                            onClick={() => setSelectedImageIdx(idx)}
                            className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                              idx === safeIdx
                                ? 'border-emerald-600 ring-2 ring-emerald-500/30'
                                : 'border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt={`Thumbnail ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 text-sm">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Client / Employer
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {activeJob.companyOrClient}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Budget / Salary
                  </span>
                  <span className="font-bold text-emerald-800 dark:text-emerald-400 font-mono-tabular">
                    {activeJob.budgetOrSalary}
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                <p>{activeJob.description}</p>
                {activeJob.descriptionBn && (
                  <p className="text-slate-800 dark:text-slate-200 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {activeJob.descriptionBn}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <PhoneCall className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Direct Contact &amp; Apply · সরাসরি যোগাযোগ ও আবেদন</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white select-all">
                  {activeJob.contactMethod}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {activeContacts.whatsapp && (
                    <a
                      href={toWhatsAppHref(activeContacts.whatsapp, activeJob.title)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Apply on WhatsApp</span>
                    </a>
                  )}
                  {activeContacts.phone && (
                    <a
                      href={toTelHref(activeContacts.phone)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call Now</span>
                    </a>
                  )}
                  {activeContacts.email && (
                    <a
                      href={`mailto:${activeContacts.email}?subject=${encodeURIComponent(`Application: ${activeJob.title}`)}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Send Email</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleShare(activeJob)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{copiedId === activeJob.id ? 'Link Copied' : 'Share'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSaveJob(activeJob.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                      savedSet.has(activeJob.id)
                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        savedSet.has(activeJob.id) ? 'fill-rose-600 text-rose-600' : ''
                      }`}
                    />
                    <span>{savedSet.has(activeJob.id) ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-950 dark:text-amber-200 font-medium">
                সতর্কতা: কোনো কাজের জন্য অগ্রিম টাকা দেবেন না। যাচাই করে যোগাযোগ করুন।
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Fullscreen Lightbox for Job Photos */}
      {lightboxOpen && activeJob?.images && activeJob.images.length > 0 && (() => {
        const imgs = activeJob.images;
        const safeIdx = Math.min(selectedImageIdx, imgs.length - 1);
        return (
          <div
            className="fixed inset-0 z-[60] bg-slate-950/90 flex flex-col items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Job photo lightbox"
          >
            <div className="w-full max-w-4xl flex items-center justify-between text-white mb-3">
              <span className="text-xs sm:text-sm font-semibold truncate pr-4">
                {activeJob.title} ({safeIdx + 1} / {imgs.length})
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close fullscreen photo"
                className="w-9 h-9 rounded-lg bg-slate-800 text-white flex items-center justify-center hover:bg-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full max-w-4xl flex items-center justify-center">
              {imgs.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedImageIdx((prev) => (prev - 1 + imgs.length) % imgs.length)
                  }
                  aria-label="Previous photo"
                  className="absolute left-2 sm:left-4 w-10 h-10 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <img
                src={imgs[safeIdx]}
                alt={`${activeJob.title} enlarged view ${safeIdx + 1}`}
                className="max-h-[80vh] max-w-full object-contain rounded-lg"
              />

              {imgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSelectedImageIdx((prev) => (prev + 1) % imgs.length)}
                  aria-label="Next photo"
                  className="absolute right-2 sm:right-4 w-10 h-10 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
