import { getGenerativeModel, Schema } from 'firebase/ai';
import { getFirebaseAI } from '../firebase';
import type { CareerHelperResult, WorkCategory } from '../types';

export interface CareerHelperInput {
  skillsInput: string;
  experience?: string;
  district?: string;
  targetCategory?: 'auto' | WorkCategory;
}

interface SkillBlueprint {
  keywords: string[];
  category: WorkCategory;
  subSkillEn: string;
  subSkillBn: string;
  tags: string[];
  strengthEn: string;
  strengthBn: string;
}

const SKILL_BLUEPRINTS: SkillBlueprint[] = [
  {
    keywords: ['graphic', 'গ্রাফিক্স', 'গ্রাফিক', 'photoshop', 'illustrator', 'canva', 'thumbnail', 'থাম্বনেইল', 'logo', 'লোগো', 'banner', 'ব্যানার', 'design', 'ডিজাইন'],
    category: 'online-freelancing',
    subSkillEn: 'Graphic Design',
    subSkillBn: 'গ্রাফিক ডিজাইন',
    tags: ['Graphic Design', 'Social Media Posters', 'YouTube Thumbnails', 'Brand Identity', 'Photoshop & Canva'],
    strengthEn: 'eye-catching social media visuals, YouTube thumbnails, and clean brand layouts',
    strengthBn: 'আকর্ষণীয় সোশ্যাল মিডিয়া পোস্টার, ইউটিউব থাম্বনেইল ও আধুনিক ব্র্যান্ড ডিজাইন',
  },
  {
    keywords: ['video', 'ভিডিও', 'premiere', 'capcut', 'youtube', 'ইউটিউব', 'editing', 'এডিটিং', 'reels', 'shorts'],
    category: 'online-freelancing',
    subSkillEn: 'Video & YouTube Editing',
    subSkillBn: 'ভিডিও ও ইউটিউব এডিটিং',
    tags: ['Video Editing', 'YouTube Editing', 'Reels & Shorts', 'Motion Subtitles', 'Audio Cleanup'],
    strengthEn: 'engaging YouTube videos, short-form reels, clean pacing, and bilingual subtitles',
    strengthBn: 'মানসম্মত ইউটিউব ভিডিও, শর্টস/রিলস, সাবটাইটেল ও স্পষ্ট অডিও মিক্সিং',
  },
  {
    keywords: ['web', 'ওয়েব', 'ওয়েব', 'react', 'html', 'css', 'javascript', 'wordpress', 'app', 'অ্যাপ', 'developer', 'ডেভেলপার', 'coding', 'software'],
    category: 'online-freelancing',
    subSkillEn: 'Web/App Development',
    subSkillBn: 'ওয়েব ও অ্যাপ ডেভেলপমেন্ট',
    tags: ['Web Development', 'Responsive UI', 'Frontend & Apps', 'Fast Performance', 'Clean Code'],
    strengthEn: 'mobile-friendly websites, business landing pages, and reliable web applications',
    strengthBn: 'মোবাইল-বান্ধব ওয়েবসাইট, বিজনেস পেজ ও দ্রুতগতির ওয়েব অ্যাপ্লিকেশন',
  },
  {
    keywords: ['marketing', 'মার্কেটিং', 'facebook', 'ফেসবুক', 'ads', 'অ্যাডস', 'seo', 'boost', 'social media', 'সোশ্যাল'],
    category: 'online-freelancing',
    subSkillEn: 'Digital Marketing',
    subSkillBn: 'ডিজিটাল মার্কেটিং',
    tags: ['Digital Marketing', 'Facebook Ads', 'Audience Targeting', 'Page Management', 'Lead Generation'],
    strengthEn: 'targeted Meta ad campaigns, page growth strategies, and measurable customer leads',
    strengthBn: 'সঠিক অডিয়েন্স টার্গেটিং, ফেসবুক অ্যাড ক্যাম্পেইন ও কাস্টমার লিড বৃদ্ধি',
  },
  {
    keywords: ['writing', 'রাইটিং', 'content', 'কনটেন্ট', 'article', 'blog', 'translation', 'অনুবাদ', 'copywriting'],
    category: 'online-freelancing',
    subSkillEn: 'Content Writing',
    subSkillBn: 'কনটেন্ট রাইটিং',
    tags: ['Content Writing', 'Bangla & English Copy', 'Product Descriptions', 'SEO Articles', 'Proofreading'],
    strengthEn: 'clear, well-researched Bangla and English articles, product copy, and social posts',
    strengthBn: 'সহজবোধ্য ও নির্ভুল বাংলা-ইংরেজি আর্টিকেল, পণ্যের বিবরণ ও সোশ্যাল মিডিয়া লেখা',
  },
  {
    keywords: ['data entry', 'ডেটা এন্ট্রি', 'typing', 'টাইপিং', 'excel', 'এক্সেল', 'word', 'bijoy', 'avro', 'কম্পিউটার', 'computer'],
    category: 'office-general',
    subSkillEn: 'Computer Operator & Data Entry',
    subSkillBn: 'কম্পিউটার অপারেটর ও ডেটা এন্ট্রি',
    tags: ['Data Entry', 'Bangla & English Typing', 'MS Excel & Word', 'Google Sheets', 'Documentation'],
    strengthEn: 'accurate Bangla-English typing, spreadsheet reporting, and organized office documentation',
    strengthBn: 'দ্রুত ও নির্ভুল বাংলা-ইংরেজি টাইপিং, এক্সেল হিসাব ও অফিস ডকুমেন্টেশন',
  },
  {
    keywords: ['account', 'অ্যাকাউন্ট', 'হিসাব', 'tally', 'ledger', 'finance', 'billing'],
    category: 'office-general',
    subSkillEn: 'Accountant',
    subSkillBn: 'অ্যাকাউন্ট্যান্ট (হিসাবরক্ষক)',
    tags: ['Accounting', 'Daily Ledger', 'Invoicing', 'Excel & Tally', 'Inventory Check'],
    strengthEn: 'accurate daily bookkeeping, supplier billing, and clear monthly financial summaries',
    strengthBn: 'দৈনিক আয়-ব্যয় হিসাব, ইনভয়েস প্রস্তুত ও স্টক-রিপোর্ট রক্ষণাবেক্ষণ',
  },
  {
    keywords: ['sales', 'সেলস', 'shop', 'দোকান', 'showroom', 'delivery', 'ডেলিভারি', 'rider', 'office assistant'],
    category: 'office-general',
    subSkillEn: 'Sales & Office Operations',
    subSkillBn: 'সেলস ও অফিস সহায়তা',
    tags: ['Customer Care', 'Sales Support', 'Order Coordination', 'Time Management', 'Teamwork'],
    strengthEn: 'courteous customer service, reliable daily operations, and punctual order handling',
    strengthBn: 'ভদ্র কাস্টমার সেবা, সময়নিষ্ঠ দায়িত্ব পালন ও নিয়মিত অফিস/সেলস সহায়তা',
  },
  {
    keywords: ['tutor', 'টিউটর', 'teacher', 'শিক্ষক', 'পড়ানো', 'পড়ানো', 'tuition', 'টিউশন', 'math', 'english', 'science'],
    category: 'local-skilled',
    subSkillEn: 'Home Tutor (হোম টিউটর)',
    subSkillBn: 'হোম টিউটর',
    tags: ['Home Tutoring', 'Concept Clarity', 'Exam Preparation', 'Weekly Progress', 'Patient Guidance'],
    strengthEn: 'structured lesson plans, patient concept building, and regular exam preparation',
    strengthBn: 'যত্নসহকারে পাঠদান, দুর্বল বিষয়ে বিশেষ অনুশীলন ও পরীক্ষার নিয়মিত প্রস্তুতি',
  },
  {
    keywords: ['ac', 'এসি', 'fridge', 'ফ্রিজ', 'refrigerator', 'electric', 'ইলেকট্রিক', 'plumber', 'প্লাম্বার', 'technician', 'টেকনিশিয়ান', 'repair', 'মেরামত'],
    category: 'local-skilled',
    subSkillEn: 'Technical & Electrical Services',
    subSkillBn: 'ইলেকট্রিক্যাল ও টেকনিক্যাল সেবা',
    tags: ['Troubleshooting', 'AC & Fridge Repair', 'Safe Wiring', 'On-Time Visit', 'Transparent Pricing'],
    strengthEn: 'safe fault diagnosis, clean installation, and dependable on-site repair service',
    strengthBn: 'নিরাপদ ও নির্ভুল সমস্যা নির্ণয়, মানসম্মত মেরামত ও সময়মতো সেবা প্রদান',
  },
  {
    keywords: ['tailor', 'দর্জি', 'সেলাই', 'sewing', 'driver', 'ড্রাইভার', 'driving', 'গাড়ি', 'গাড়ি'],
    category: 'local-skilled',
    subSkillEn: 'Skilled Local Specialist',
    subSkillBn: 'দক্ষ স্থানীয় কর্মী',
    tags: ['Hands-On Craft', 'Punctual Service', 'Safety & Quality', 'Local Coverage', 'Dependable Work'],
    strengthEn: 'careful craftsmanship, punctual service, and trustworthy day-to-day execution',
    strengthBn: 'নিখুঁত কাজ, সময়নিষ্ঠা ও নির্ভরযোগ্য স্থানীয় সেবা',
  },
];

function detectBlueprint(skillsInput: string, targetCategory?: 'auto' | WorkCategory): SkillBlueprint {
  const lower = skillsInput.toLowerCase();
  const matched = SKILL_BLUEPRINTS.find((bp) =>
    bp.keywords.some((kw) => lower.includes(kw.toLowerCase()))
  );

  if (matched) {
    if (targetCategory && targetCategory !== 'auto') {
      return { ...matched, category: targetCategory };
    }
    return matched;
  }

  const fallbackCat: WorkCategory =
    targetCategory && targetCategory !== 'auto' ? targetCategory : 'online-freelancing';

  if (fallbackCat === 'office-general') {
    return SKILL_BLUEPRINTS.find((b) => b.subSkillEn === 'Computer Operator & Data Entry')!;
  }
  if (fallbackCat === 'local-skilled') {
    return SKILL_BLUEPRINTS.find((b) => b.subSkillEn === 'Technical & Electrical Services')!;
  }
  return {
    keywords: [],
    category: 'online-freelancing',
    subSkillEn: 'Digital & Freelance Specialist',
    subSkillBn: 'ডিজিটাল ও ফ্রিল্যান্সিং কর্মী',
    tags: ['Freelance Services', 'Client Communication', 'On-Time Delivery', 'Bangla & English', 'Quality Focus'],
    strengthEn: 'dependable project execution, clear communication, and timely delivery',
    strengthBn: 'নির্ভরযোগ্য কাজের মান, স্পষ্ট যোগাযোগ ও সময়মতো ডেলিভারি',
  };
}

function buildSmartFallbackResult(input: CareerHelperInput): CareerHelperResult {
  const rawSkills = input.skillsInput.trim();
  const expText = (input.experience || '').trim();
  const distText = (input.district || 'Bangladesh').trim();
  const bp = detectBlueprint(rawSkills, input.targetCategory);

  const expPhraseEn = expText ? `with ${expText} of hands-on experience` : 'committed to reliable, high-quality results';
  const expPhraseBn = expText ? `${expText} অভিজ্ঞতাসহ` : 'দক্ষতা ও নিষ্ঠার সাথে';
  const locationPhraseEn = distText && distText !== 'All Bangladesh' ? `Based in ${distText}, Bangladesh` : 'Available across Bangladesh & remotely';
  const locationPhraseBn = distText && distText !== 'All Bangladesh' ? `${distText} থেকে` : 'সারাদেশে ও রিমোটলি';

  const bioEn = `${bp.subSkillEn} specialist ${expPhraseEn}. ${locationPhraseEn}, I focus on delivering ${bp.strengthEn}. My background covers: "${rawSkills.slice(0, 180)}". Ready for both project-based freelance work and long-term collaboration with clear communication and on-time delivery.`;

  const bioBn = `আমি একজন দক্ষ ${bp.subSkillBn} কর্মী (${expPhraseBn})। ${locationPhraseBn} ${bp.strengthBn} সংক্রান্ত কাজ বিশ্বস্ততার সাথে সম্পন্ন করি। আমার মূল কাজের ক্ষেত্র: "${rawSkills.slice(0, 180)}"। সময়মতো মানসম্মত কাজ ডেলিভারি এবং দীর্ঘমেয়াদী পেশাদার সহযোগিতার জন্য প্রস্তুত।`;

  const cvSummaryEn = `• Role Focus: ${bp.subSkillEn}${expText ? ` (${expText})` : ''}\n• Core Capabilities: ${bp.tags.slice(0, 4).join(', ')}\n• Work Readiness: ${locationPhraseEn}; disciplined workflow, responsive communication, and quality-checked delivery.`;

  const cvSummaryBn = `• মূল পেশাগত দক্ষতা: ${bp.subSkillBn}${expText ? ` (${expText})` : ''}\n• কাজের অভিজ্ঞতা ও বিষয়: ${rawSkills.slice(0, 140)}\n• কর্মপদ্ধতি: ${locationPhraseBn} নির্ধারিত সময়ের মধ্যে নির্ভুল ও মানসম্মত কাজ সম্পন্ন করার নিশ্চয়তা।`;

  const proposalEn = `Assalamu Alaikum / Hello,\n\nI noticed your requirement and would be glad to help as a ${bp.subSkillEn} specialist ${expPhraseEn}. I regularly handle ${bp.strengthEn}, and I will keep you updated at every step so the work matches your exact expectations.\n\nPlease share your project scope and timeline so we can get started smoothly.\n\nBest regards,\nAvailable via Online Work (${distText})`;

  const proposalBn = `আসসালামু আলাইকুম / শুভেচ্ছা,\n\nআপনার কাজের বিজ্ঞাপনটি দেখে আগ্রহী হয়েছি। আমি ${expPhraseBn} ${bp.subSkillBn} বিষয়ে নিয়মিত কাজ করি এবং ${bp.strengthBn} নির্ভুলভাবে সম্পন্ন করতে পারি। আপনার প্রয়োজন ও সময়সীমা অনুযায়ী দ্রুত ও মানসম্মত ডেলিভারি দেওয়ার চেষ্টা করবো।\n\nকাজের বিস্তারিত জানালে এখনই শুরু করতে পারি। ধন্যবাদ।`;

  return {
    bioEn,
    bioBn,
    cvSummaryEn,
    cvSummaryBn,
    proposalEn,
    proposalBn,
    suggestedCategory: bp.category,
    suggestedSubSkill: bp.subSkillEn,
    suggestedKeywords: bp.tags,
  };
}

function normalizeJsonPayload(rawText: string): Partial<CareerHelperResult> | null {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  if (!cleaned || cleaned.startsWith('<')) return null;
  try {
    return JSON.parse(cleaned) as Partial<CareerHelperResult>;
  } catch {
    return null;
  }
}

export async function generateCareerMaterials(
  input: CareerHelperInput
): Promise<CareerHelperResult> {
  const skillsInput = input.skillsInput.trim();
  const experience = (input.experience || '').trim().slice(0, 80);
  const district = (input.district || '').trim().slice(0, 60);
  const targetCategory =
    input.targetCategory && input.targetCategory !== 'auto' ? input.targetCategory : '';

  const prompt = [
    'A Bangladeshi job seeker or freelancer wrote the following description of their skills and background:',
    `Skills & Notes: "${skillsInput}"`,
    experience ? `Experience: "${experience}"` : '',
    district ? `Location/District: "${district}"` : '',
    targetCategory ? `Preferred Category: "${targetCategory}"` : '',
    '',
    'Generate practical, honest, client-ready career materials in BOTH English and natural Bangladeshi Bangla:',
    '1. bioEn: A concise, trustworthy Skill Profile Bio (3-4 sentences, under 600 chars) suitable for Online Work profile.',
    '2. bioBn: Natural, professional Bangla version of the Skill Profile Bio (under 600 chars).',
    '3. cvSummaryEn: A crisp 3-bullet CV Summary in English highlighting core strengths and reliability.',
    '4. cvSummaryBn: Natural Bangla CV Summary (3 bullets) highlighting core strengths and reliability.',
    '5. proposalEn: A polite, persuasive short Freelance / Job Application Proposal in English ready to send to a client.',
    '6. proposalBn: A polite, persuasive short Job / Freelance Proposal in natural Bangla ready to send to an employer or client.',
    '7. suggestedCategory: Exactly one of "online-freelancing", "office-general", or "local-skilled".',
    '8. suggestedSubSkill: Best matching specific role title (e.g. "Graphic Design", "Computer Operator", "AC/Fridge Technician").',
    '9. suggestedKeywords: 4 to 6 short skill keywords.',
  ]
    .filter(Boolean)
    .join('\n');

  const responseSchema = Schema.object({
    properties: {
      bioEn: Schema.string(),
      bioBn: Schema.string(),
      cvSummaryEn: Schema.string(),
      cvSummaryBn: Schema.string(),
      proposalEn: Schema.string(),
      proposalBn: Schema.string(),
      suggestedCategory: Schema.string(),
      suggestedSubSkill: Schema.string(),
      suggestedKeywords: Schema.array({ items: Schema.string() }),
    },
  });

  const ai = getFirebaseAI();
  const candidateModels = ['gemini-2.5-flash', 'gemini-3.5-flash-lite'];

  for (const modelName of candidateModels) {
    try {
      const model = getGenerativeModel(ai, {
        model: modelName,
        systemInstruction:
          'You are a practical bilingual (Bangla + English) career coach helping Bangladeshi freelancers, office job seekers, and skilled workers present their skills clearly without buzzwords or exaggeration.',
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const result = await model.generateContent(prompt);
      const rawText = result.response.text();
      const parsed = normalizeJsonPayload(rawText);

      if (
        parsed &&
        typeof parsed.bioEn === 'string' &&
        parsed.bioEn.trim() &&
        typeof parsed.bioBn === 'string' &&
        parsed.bioBn.trim() &&
        typeof parsed.cvSummaryEn === 'string' &&
        typeof parsed.cvSummaryBn === 'string' &&
        typeof parsed.proposalEn === 'string' &&
        typeof parsed.proposalBn === 'string'
      ) {
        const cat: WorkCategory =
          parsed.suggestedCategory === 'office-general' ||
          parsed.suggestedCategory === 'local-skilled'
            ? parsed.suggestedCategory
            : 'online-freelancing';

        return {
          bioEn: parsed.bioEn.trim(),
          bioBn: parsed.bioBn.trim(),
          cvSummaryEn: parsed.cvSummaryEn.trim(),
          cvSummaryBn: parsed.cvSummaryBn.trim(),
          proposalEn: parsed.proposalEn.trim(),
          proposalBn: parsed.proposalBn.trim(),
          suggestedCategory: cat,
          suggestedSubSkill:
            typeof parsed.suggestedSubSkill === 'string' && parsed.suggestedSubSkill.trim()
              ? parsed.suggestedSubSkill.trim()
              : 'Digital Specialist',
          suggestedKeywords: Array.isArray(parsed.suggestedKeywords)
            ? parsed.suggestedKeywords.filter((k): k is string => typeof k === 'string').slice(0, 6)
            : [],
        };
      }
    } catch {
      // Try next model or fall through cleanly to smart bilingual fallback generator
    }
  }

  return buildSmartFallbackResult(input);
}
