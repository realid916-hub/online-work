import { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  ExternalLink,
  Phone,
  MessageCircle,
  Mail,
  Briefcase,
  UserPlus,
} from 'lucide-react';
import {
  DISTRICTS,
  WORK_CATEGORIES,
  type AppTab,
  type SkillProfile,
  type WorkCategory,
} from '../types';

interface SkillProfilesViewProps {
  profiles: SkillProfile[];
  loading: boolean;
  onNavigateTab: (tab: AppTab) => void;
}

function AvatarVisual({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  const [imgFailed, setImgFailed] = useState(false);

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
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
      />
    );
  }

  return (
    <div
      aria-label={`${name} avatar`}
      className="w-16 h-16 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center font-bold text-lg shrink-0"
    >
      {initials || 'OW'}
    </div>
  );
}

export function SkillProfilesView({
  profiles,
  loading,
  onNavigateTab,
}: SkillProfilesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | WorkCategory>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All Bangladesh');
  const [expandedContactId, setExpandedContactId] = useState<string | null>(null);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profiles.filter((p) => {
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
  }, [profiles, searchQuery, selectedCategory, selectedDistrict]);

  const getCategoryShort = (cat: WorkCategory) => {
    return WORK_CATEGORIES.find((c) => c.id === cat)?.shortLabel || cat;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Skill Profiles · দক্ষ কর্মী ও ফ্রিল্যান্সার
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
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
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, skill, graphic design, tutor..."
            aria-label="Search skill profiles"
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as 'all' | WorkCategory)}
            aria-label="Filter profiles by category"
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

        <div className="md:col-span-3">
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            aria-label="Filter profiles by district"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d === 'All Bangladesh' ? 'All Districts · সারাদেশ' : d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Profiles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-xl border border-slate-200 bg-white p-6 animate-pulse" />
          ))}
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">
            No matching profiles found · কোনো প্রোফাইল পাওয়া যায়নি
          </h3>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedDistrict('All Bangladesh');
            }}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProfiles.map((profile) => {
            const isContactOpen = expandedContactId === profile.id;
            return (
              <article
                key={profile.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <AvatarVisual name={profile.name} avatarUrl={profile.avatarUrl} />
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-lg font-bold text-slate-900 truncate">
                        {profile.name}
                      </h2>
                      {profile.nameBn && (
                        <p className="text-xs font-medium text-slate-500">{profile.nameBn}</p>
                      )}
                      <p className="text-sm font-semibold text-emerald-800 leading-snug">
                        {profile.mainSkill}
                      </p>
                    </div>
                  </div>

                  {/* Unboxed Metadata Line */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span>{getCategoryShort(profile.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.experience} exp</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {profile.district}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-sm text-slate-600 leading-relaxed">
                    <p>{profile.bio}</p>
                    {profile.bioBn && (
                      <p className="text-xs text-slate-700 pt-1">{profile.bioBn}</p>
                    )}
                  </div>
                </div>

                <div className="pt-4 mt-5 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500">Expected Rate</span>
                    <span className="font-bold text-slate-900 font-mono-tabular">
                      {profile.expectedRate}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedContactId(isContactOpen ? null : profile.id)
                      }
                      className="flex-1 py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
                    >
                      {isContactOpen ? 'Hide Contact' : 'Contact · যোগাযোগ'}
                    </button>

                    {profile.portfolioUrl && (
                      <a
                        href={profile.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Portfolio</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {isContactOpen && (
                    <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs text-slate-700">
                      {profile.contactPhone && (
                        <div className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <a
                            href={`tel:${profile.contactPhone.replace(/\s+/g, '')}`}
                            className="font-mono-tabular font-medium hover:underline"
                          >
                            {profile.contactPhone}
                          </a>
                        </div>
                      )}
                      {profile.contactWhatsapp && (
                        <div className="flex items-center gap-2">
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span className="font-mono-tabular">
                            WhatsApp: {profile.contactWhatsapp}
                          </span>
                        </div>
                      )}
                      {profile.contactEmail && (
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <a
                            href={`mailto:${profile.contactEmail}`}
                            className="font-medium hover:underline truncate"
                          >
                            {profile.contactEmail}
                          </a>
                        </div>
                      )}
                      {!profile.contactPhone &&
                        !profile.contactWhatsapp &&
                        !profile.contactEmail && (
                          <p className="text-slate-500">
                            No direct contact details provided.
                          </p>
                        )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
