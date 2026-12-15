import { useState, type FormEvent } from 'react';
import { Copy, Check, ArrowRight, AlertCircle, Loader2, Sparkles } from 'lucide-react';
import {
  DISTRICTS,
  WORK_CATEGORIES,
  type CareerHelperResult,
  type WorkCategory,
} from '../types';
import { generateCareerMaterials } from '../services/careerHelperService';

interface AiCareerHelperViewProps {
  onApplyToProfile: (payload: {
    bioEn: string;
    bioBn: string;
    category: WorkCategory;
    subSkill: string;
  }) => void;
}

const EXAMPLE_PROMPTS = [
  'আমি গ্রাফিক্স ডিজাইন ও কম্পিউটার টাইপিং পারি, ইউটিউব থাম্বনেইল বানাতে পারি।',
  'আমি ২ বছর ধরে এসি ও ফ্রিজ মেরামত এবং ঘরের ইলেকট্রিক কাজ করছি।',
  'I know React, HTML/CSS, and Facebook digital marketing for small businesses.',
];

export function AiCareerHelperView({ onApplyToProfile }: AiCareerHelperViewProps) {
  const [skillsInput, setSkillsInput] = useState('');
  const [experience, setExperience] = useState('');
  const [district, setDistrict] = useState('Cumilla');
  const [targetCategory, setTargetCategory] = useState<'auto' | WorkCategory>('auto');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CareerHelperResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = skillsInput.trim();
    if (trimmed.length < 4) {
      setError(
        'Please describe your skills in at least 4 characters (দয়া করে আপনার দক্ষতা সম্পর্কে কয়েকটি শব্দ লিখুন)।'
      );
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await generateCareerMaterials({
        skillsInput: trimmed,
        experience,
        district,
        targetCategory,
      });
      setResult(data);
    } catch {
      setError('Could not generate career materials right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const normalizedCategory = (cat: string): WorkCategory => {
    if (cat === 'office-general' || cat === 'local-skilled') return cat;
    return 'online-freelancing';
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          AI Career &amp; Bio Helper · এআই ক্যারিয়ার ও বায়ো সহায়ক
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Write what you can do in simple Bangla or English — get a client-ready Skill Profile Bio, CV Summary, and Freelance Proposal in both languages.
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5"
      >
        <div className="space-y-2">
          <label
            htmlFor="skills-input"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            Describe your skills in simple Bangla or English · আপনি কী কী কাজ পারেন তা সহজ ভাষায় লিখুন
          </label>
          <textarea
            id="skills-input"
            required
            rows={4}
            minLength={4}
            maxLength={1000}
            value={skillsInput}
            onChange={(e) => setSkillsInput(e.target.value)}
            placeholder="যেমন: আমি গ্রাফিক্স ডিজাইন ও কম্পিউটার টাইপিং পারি। ফটোশপে ব্যানার ও ইউটিউব থাম্বনেইল বানাতে পারি..."
            className="w-full px-4 py-3 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-slate-500 dark:text-slate-400">Try an example:</span>
            {EXAMPLE_PROMPTS.map((ex, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSkillsInput(ex)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-800 dark:hover:text-emerald-400 text-left cursor-pointer"
              >
                {ex.slice(0, 44)}...
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Experience (ঐচ্ছিক)
            </label>
            <input
              type="text"
              maxLength={80}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="e.g. 2 years / Fresh"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              District
            </label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Work Sector
            </label>
            <select
              value={targetCategory}
              onChange={(e) => setTargetCategory(e.target.value as 'auto' | WorkCategory)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="auto">Auto-detect from my skills</option>
              {WORK_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Bio &amp; Proposal...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Bio, CV &amp; Proposal</span>
              </>
            )}
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Suggested Role · {result.suggestedSubSkill}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Keywords: {result.suggestedKeywords.join(' · ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onApplyToProfile({
                  bioEn: result.bioEn,
                  bioBn: result.bioBn,
                  category: normalizedCategory(result.suggestedCategory),
                  subSkill: result.suggestedSubSkill,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Use in My Skill Profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {[
            {
              key: 'bio',
              title: '1. Skill Profile Bio · প্রোফাইল পরিচিতি',
              en: result.bioEn,
              bn: result.bioBn,
            },
            {
              key: 'cv',
              title: '2. CV / Resume Summary · সিভি সামারি',
              en: result.cvSummaryEn,
              bn: result.cvSummaryBn,
            },
            {
              key: 'proposal',
              title: '3. Freelance & Job Proposal · কাজের আবেদন / প্রপোজাল',
              en: result.proposalEn,
              bn: result.proposalBn,
            },
          ].map((section) => (
            <section
              key={section.key}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {section.title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      English
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${section.key}-en`, section.en)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {copiedKey === `${section.key}-en` ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {section.en}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      বাংলা (Bangla)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${section.key}-bn`, section.bn)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      {copiedKey === `${section.key}-bn` ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>কপি হয়েছে</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {section.bn}
                  </p>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
