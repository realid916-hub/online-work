export type WorkCategory = 'online-freelancing' | 'office-general' | 'local-skilled';

export type WorkType = 'online-remote' | 'local-district';

export type ListingStatus = 'pending' | 'approved' | 'rejected';

export type AppTab =
  | 'find-work'
  | 'skill-profiles'
  | 'post-work'
  | 'ai-helper'
  | 'guide'
  | 'admin'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'contact';

export interface CategoryMeta {
  id: WorkCategory;
  labelEn: string;
  labelBn: string;
  shortLabel: string;
  descriptionEn: string;
  descriptionBn: string;
  subSkills: string[];
  featured?: boolean;
}

export const WORK_CATEGORIES: CategoryMeta[] = [
  {
    id: 'online-freelancing',
    labelEn: 'Online Freelancing & Digital Work',
    labelBn: 'অনলাইন ফ্রিল্যান্সিং ও ডিজিটাল কাজ',
    shortLabel: 'Online Freelancing',
    descriptionEn: 'Primary focus: remote creative, tech, marketing, and digital projects for global and local clients.',
    descriptionBn: 'মূল গুরুত্ব: দেশি ও বিদেশি ক্লায়েন্টের জন্য রিমোট ডিজাইন, ভিডিও এডিটিং, ডেভেলপমেন্ট ও ডিজিটাল মার্কেটিং কাজ।',
    subSkills: [
      'Graphic Design',
      'Video Editing',
      'Data Entry',
      'Digital Marketing',
      'Web/App Development',
      'Content Writing',
      'YouTube Editing',
    ],
    featured: true,
  },
  {
    id: 'office-general',
    labelEn: 'General & Office Jobs',
    labelBn: 'সাধারণ ও অফিসিয়াল চাকরি',
    shortLabel: 'Office & General',
    descriptionEn: 'Full-time and part-time roles in offices, shops, logistics, and business operations.',
    descriptionBn: 'অফিস, শোরুম, ডেলিভারি ও হিসাবরক্ষণ সংক্রান্ত নিয়মিত চাকরি।',
    subSkills: [
      'Computer Operator',
      'Office Assistant',
      'Salesman / Shop Staff',
      'Delivery Rider',
      'Accountant',
    ],
  },
  {
    id: 'local-skilled',
    labelEn: 'Local Skilled Workers & Services',
    labelBn: 'স্থানীয় দক্ষ কর্মী ও সেবা',
    shortLabel: 'Local Skilled',
    descriptionEn: 'Trusted district-level technicians, home tutors, tailors, and essential service specialists.',
    descriptionBn: 'আপনার জেলার নির্ভরযোগ্য হোম টিউটর, ইলেকট্রিশিয়ান, টেকনিশিয়ান, দর্জি ও ড্রাইভার।',
    subSkills: [
      'Home Tutor (হোম টিউটর)',
      'Electrician',
      'AC/Fridge Technician',
      'Tailor',
      'Driver',
      'Plumber',
    ],
  },
];

export const DISTRICTS = [
  'All Bangladesh',
  'Cumilla',
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
] as const;

export const ADMIN_EMAIL = 'mda413699@gmail.com';
export const SAHOJ_ENGLISH_URL =
  'https://realid916-hub.github.io/sahoj-english-privacy/download.html';
export const SITE_CANONICAL_URL = 'https://realid916-hub.github.io/online-work/';

export type AiSafetyVerdict = 'safe' | 'caution' | 'high_risk';

export interface AiSafetyReview {
  verdict: AiSafetyVerdict;
  score: number;
  summaryBn: string;
  summaryEn: string;
}

export interface JobListing {
  id: string;
  title: string;
  titleBn?: string;
  category: WorkCategory;
  subSkill: string;
  workType: WorkType;
  district: string;
  budgetOrSalary: string;
  description: string;
  descriptionBn?: string;
  companyOrClient: string;
  contactMethod: string;
  contactPhone?: string;
  contactWhatsapp?: string;
  contactEmail?: string;
  images?: string[];
  aiReview?: AiSafetyReview;
  verified?: boolean;
  status: ListingStatus;
  authorId: string;
  authorName: string;
  createdAtLabel: string;
  isSample?: boolean;
}

export interface SkillProfile {
  id: string;
  name: string;
  nameBn?: string;
  avatarUrl?: string;
  mainSkill: string;
  category: WorkCategory;
  experience: string;
  expectedRate: string;
  district: string;
  bio: string;
  bioBn?: string;
  portfolioUrl?: string;
  contactPhone?: string;
  contactWhatsapp?: string;
  contactEmail?: string;
  aiReview?: AiSafetyReview;
  verified?: boolean;
  status: ListingStatus;
  authorId: string;
  isSample?: boolean;
}

export interface SkillReview {
  id: string;
  profileId: string;
  rating: number;
  comment: string;
  authorId: string;
  authorName: string;
  createdAtLabel: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  emailOrPhone: string;
  subject: string;
  message: string;
  status: 'new' | 'resolved';
  createdAtLabel: string;
}

export interface SponsorBanner {
  enabled: boolean;
  sponsorName: string;
  title: string;
  titleBn?: string;
  description: string;
  ctaText: string;
  linkUrl: string;
}

export interface CareerHelperResult {
  bioEn: string;
  bioBn: string;
  cvSummaryEn: string;
  cvSummaryBn: string;
  proposalEn: string;
  proposalBn: string;
  suggestedCategory: WorkCategory;
  suggestedSubSkill: string;
  suggestedKeywords: string[];
}

export const FIELD_LIMITS = {
  titleMax: 140,
  subSkillMax: 80,
  districtMax: 60,
  budgetMax: 80,
  descriptionMax: 2000,
  companyMax: 120,
  contactMax: 140,
  nameMax: 100,
  experienceMax: 60,
  bioMax: 1500,
  portfolioMax: 300,
  phoneMax: 60,
  emailMax: 140,
  reviewCommentMax: 500,
} as const;
