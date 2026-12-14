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
} from 'lucide-react';
import {
  DISTRICTS,
  WORK_CATEGORIES,
  type AppTab,
  type JobListing,
  type WorkCategory,
  type WorkType,
} from '../types';

interface FindWorkViewProps {
  jobs: JobListing[];
  loading: boolean;
  onNavigateTab: (tab: AppTab) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_online_work_1797231677349.jpg';

export function FindWorkView({ jobs, loading, onNavigateTab }: FindWorkViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | WorkCategory>('all');
  const [selectedWorkType, setSelectedWorkType] = useState<'all' | WorkType>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All Bangladesh');
  const [selectedSubSkill, setSelectedSubSkill] = useState<string>('');
  const [heroImgError, setHeroImgError] = useState(false);
  const [activeJob, setActiveJob] = useState<JobListing | null>(null);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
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
  }, [jobs, searchQuery, selectedCategory, selectedWorkType, selectedDistrict, selectedSubSkill]);

  const handleCategoryPick = (cat: WorkCategory, subSkill = '') => {
    setSelectedCategory(cat);
    setSelectedSubSkill(subSkill);
    const el = document.getElementById('job-board-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const getCategoryShort = (cat: WorkCategory) => {
    return WORK_CATEGORIES.find((c) => c.id === cat)?.shortLabel || cat;
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-6 sm:p-10">
          <div className="space-y-5">
            <p className="text-sm font-semibold text-emerald-800">
              অনলাইন ফ্রিল্যান্সিং, চাকরি ও দক্ষ কর্মীর বিশ্বস্ত ঠিকানা
            </p>
            <h1
              className="font-extrabold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)' }}
            >
              Online Freelance Projects, Office Jobs &amp; Trusted Skills
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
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
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Post Work / Skill</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-8 mt-8 border-t border-slate-200">
            <div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 font-mono-tabular">
                {jobs.length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Active Openings</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 font-mono-tabular">
                3 Sectors
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Remote &amp; District</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 font-mono-tabular">
                AI Ready
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Bangla + English</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
            {!heroImgError ? (
              <img
                src={HERO_IMAGE}
                alt="Bangladeshi creative freelancer working on graphic design projects at a clean desk"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-100 text-slate-600">
                <Globe className="w-10 h-10 text-emerald-700 mb-3" />
                <p className="text-sm font-semibold text-slate-900">Online Work Bangladesh</p>
                <p className="text-xs text-slate-500 mt-1">Remote Digital &amp; Local Opportunities</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-5 text-white">
              <p className="text-xs font-medium text-emerald-200">Primary Highlight</p>
              <p className="text-sm font-semibold mt-0.5">
                Online Freelancing &amp; Digital Work · ঘরে বসেই আয় করুন
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Main Work Categories (With Online Freelancing as Primary Focus) */}
      <section aria-labelledby="categories-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="categories-heading" className="text-xl sm:text-2xl font-bold text-slate-900">
              Three Work Sectors · কাজের প্রধান তিনটি ক্ষেত্র
            </h2>
            <p className="text-sm text-slate-600 mt-1">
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
              className="text-xs font-semibold text-emerald-700 hover:underline self-start sm:self-auto cursor-pointer"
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
                    ? 'lg:col-span-2 border-emerald-300 bg-emerald-50/40'
                    : 'lg:col-span-1 border-slate-200 bg-white'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-emerald-800">
                        {isPrimary ? 'Primary Focus · প্রধান ক্ষেত্র' : 'Verified Sector'}
                      </p>
                      <h3 className="text-lg font-bold text-slate-900 mt-0.5">{cat.labelEn}</h3>
                      <p className="text-sm font-medium text-slate-700">{cat.labelBn}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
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
                              : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500 hover:text-emerald-800'
                          }`}
                        >
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => handleCategoryPick(cat.id, '')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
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
        className="rounded-xl border border-amber-200 bg-amber-50/80 px-5 py-4 flex items-start sm:items-center gap-3 text-amber-950"
      >
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
        <p className="text-sm font-semibold leading-snug">
          সতর্কতা: কোনো কাজের জন্য অগ্রিম টাকা দেবেন না। যাচাই করে যোগাযোগ করুন।
          <span className="font-normal text-amber-900 ml-2 text-xs">
            (Never pay advance fees for any job. Verify before sharing personal documents.)
          </span>
        </p>
      </div>

      {/* Job Board & Search Filters */}
      <section id="job-board-section" className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs, skills, Bangla/English..."
                aria-label="Search jobs"
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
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
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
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
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {DISTRICTS.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist === 'All Bangladesh' ? 'All Bangladesh · সারাদেশ' : dist}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Work Type Segmented Filter + Active Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setSelectedWorkType('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedWorkType === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Types
              </button>
              <button
                type="button"
                onClick={() => setSelectedWorkType('online-remote')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedWorkType === 'online-remote'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Online Remote
              </button>
              <button
                type="button"
                onClick={() => setSelectedWorkType('local-district')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedWorkType === 'local-district'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Local District
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-600">
              {selectedSubSkill && (
                <button
                  type="button"
                  onClick={() => setSelectedSubSkill('')}
                  className="inline-flex items-center gap-1 text-emerald-800 font-semibold hover:underline cursor-pointer"
                >
                  <span>Skill: {selectedSubSkill}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="font-mono-tabular font-semibold text-slate-800">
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
                className="h-52 rounded-xl border border-slate-200 bg-white p-6 animate-pulse space-y-3"
              >
                <div className="h-4 w-48 bg-slate-200 rounded" />
                <div className="h-5 w-3/4 bg-slate-200 rounded" />
                <div className="h-12 w-full bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">
              No matching jobs found · কোনো কাজ পাওয়া যায়নি
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Try clearing your search or switching district to All Bangladesh.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setSelectedWorkType('all');
                setSelectedDistrict('All Bangladesh');
                setSelectedSubSkill('');
              }}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              Show All Jobs
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredJobs.map((job) => (
              <article
                key={job.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div className="space-y-2.5">
                  {/* Zero-pill unboxed metadata */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-semibold text-emerald-800">
                      {getCategoryShort(job.category)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{job.subSkill}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.workType === 'online-remote' ? 'Online Remote' : 'Local District'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.createdAtLabel}</span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 leading-snug">
                    {job.title}
                  </h3>
                  {job.titleBn && (
                    <p className="text-sm font-medium text-slate-700 leading-snug">
                      {job.titleBn}
                    </p>
                  )}

                  <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {job.description}
                  </p>
                </div>

                <div className="pt-4 mt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-900 font-mono-tabular">
                      {job.budgetOrSalary}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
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
                    onClick={() => setActiveJob(job)}
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Details &amp; Apply
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Job Detail Modal */}
      {activeJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-detail-title"
        >
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-emerald-800">
                    {getCategoryShort(activeJob.category)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeJob.subSkill}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeJob.workType === 'online-remote' ? 'Online Remote' : 'Local District'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeJob.district}</span>
                </div>
                <h2 id="job-detail-title" className="text-xl font-bold text-slate-900">
                  {activeJob.title}
                </h2>
                {activeJob.titleBn && (
                  <p className="text-sm font-medium text-slate-700">{activeJob.titleBn}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                aria-label="Close job details"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-200 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">Client / Employer</span>
                  <span className="font-semibold text-slate-900">{activeJob.companyOrClient}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Budget / Salary</span>
                  <span className="font-bold text-emerald-800 font-mono-tabular">
                    {activeJob.budgetOrSalary}
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>{activeJob.description}</p>
                {activeJob.descriptionBn && (
                  <p className="text-slate-800 pt-2 border-t border-slate-100">
                    {activeJob.descriptionBn}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <PhoneCall className="w-4 h-4 text-emerald-700" />
                  <span>Direct Contact · যোগাযোগের তথ্য</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 select-all">
                  {activeJob.contactMethod}
                </p>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 font-medium">
                সতর্কতা: কোনো কাজের জন্য অগ্রিম টাকা দেবেন না। যাচাই করে যোগাযোগ করুন।
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
