import { getGenerativeModel, Schema } from 'firebase/ai';
import { getFirebaseAI } from '../firebase';
import type { AiSafetyReview, AiSafetyVerdict } from '../types';

export interface ModerationListingInput {
  kind: 'job' | 'profile';
  title: string;
  titleBn?: string;
  description: string;
  descriptionBn?: string;
  budgetOrRate: string;
  contactInfo: string;
  district: string;
  ownerOrCompany: string;
  extraNotes?: string;
}

const HIGH_RISK_PATTERNS: Array<{ pattern: RegExp; reasonBn: string; reasonEn: string }> = [
  {
    pattern:
      /(অগ্রিম\s*(টাকা|ফি|পেমেন্ট|চার্জ)|ভর্তি\s*ফি|রেজিস্ট্রেশন\s*ফি|জামানত|সিকিউরিটি\s*মানি|advance\s*(fee|money|payment|deposit)|registration\s*fee|security\s*deposit|send\s*money\s*(first|before))/i,
    reasonBn: 'অগ্রিম টাকা, জামানত বা রেজিস্ট্রেশন ফি চাওয়ার ঝুঁকিপূর্ণ ইঙ্গিত পাওয়া গেছে।',
    reasonEn: 'Mentions advance fee, registration fee, or upfront deposit request.',
  },
  {
    pattern:
      /(1xbet|melbet|linebet|betwinner|mostbet|casino|gambling|জুয়া|বেটিং|ক্যাসিনো|crypto\s*doubl|investment\s*double|টাকা\s*ডাবল|mlm|pyramid)/i,
    reasonBn: 'বেটিং, জুয়া, এমএলএম বা সন্দেহজনক লিংকের উপস্থিতি রয়েছে।',
    reasonEn: 'Contains gambling, betting, MLM, or suspicious money-doubling terms.',
  },
  {
    pattern:
      /(দিনে\s*[৫5-৯9],?\d{3}\+|ঘণ্টায়\s*\d{4,}|earn\s*\$?\d{4,}\s*(per\s*day|daily)|guaranteed\s*income\s*no\s*skill|বিনা\s*কাজে\s*আয়)/i,
    reasonBn: 'অবাস্তব আয়ের প্রলোভন বা অতিরিক্ত গ্যারান্টিযুক্ত আয়ের দাবি রয়েছে।',
    reasonEn: 'Contains unrealistic or guaranteed high-income claims without clear skill work.',
  },
];

const CAUTION_PATTERNS: Array<{ pattern: RegExp; reasonBn: string; reasonEn: string }> = [
  {
    pattern: /(t\.me\/|bit\.ly\/|tinyurl\.com|wa\.me\/\d{5,}|telegram\s*only|টেলিগ্রাম)/i,
    reasonBn: 'শর্ট লিংক বা শুধুমাত্র টেলিগ্রাম যোগাযোগ থাকায় যাচাই করে নেওয়া উচিত।',
    reasonEn: 'Uses shortened URLs or Telegram-only contact; verify identity before approving.',
  },
  {
    pattern: /(বিকাশ|নগদ|রকেট|bkash|nagad|rocket)/i,
    reasonBn: 'মোবাইল ব্যাংকিংয়ের উল্লেখ রয়েছে; কোনো অগ্রিম লেনদেন নয় তা নিশ্চিত করুন।',
    reasonEn: 'Mentions mobile banking (bKash/Nagad); ensure no upfront fee is involved.',
  },
];

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 70;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function normalizeVerdict(v: unknown, score: number): AiSafetyVerdict {
  if (v === 'safe' || v === 'caution' || v === 'high_risk') return v;
  if (score >= 75) return 'safe';
  if (score >= 45) return 'caution';
  return 'high_risk';
}

export function analyzeListingWithRules(input: ModerationListingInput): AiSafetyReview {
  const combinedText = [
    input.title,
    input.titleBn || '',
    input.description,
    input.descriptionBn || '',
    input.budgetOrRate,
    input.contactInfo,
    input.ownerOrCompany,
    input.extraNotes || '',
  ]
    .join(' ')
    .trim();

  const highRiskHits = HIGH_RISK_PATTERNS.filter((r) => r.pattern.test(combinedText));
  if (highRiskHits.length > 0) {
    return {
      verdict: 'high_risk',
      score: Math.max(12, 30 - highRiskHits.length * 8),
      summaryBn: highRiskHits.map((h) => h.reasonBn).join(' '),
      summaryEn: highRiskHits.map((h) => h.reasonEn).join(' '),
    };
  }

  const cautionReasonsBn: string[] = [];
  const cautionReasonsEn: string[] = [];
  let score = 92;

  for (const c of CAUTION_PATTERNS) {
    if (c.pattern.test(combinedText)) {
      cautionReasonsBn.push(c.reasonBn);
      cautionReasonsEn.push(c.reasonEn);
      score -= 20;
    }
  }

  const contactTrimmed = input.contactInfo.trim();
  const hasPhoneOrEmail =
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(contactTrimmed) ||
    /(?:\+?880|01)[0-9\s-]{7,15}/.test(contactTrimmed);

  if (!contactTrimmed || contactTrimmed.length < 5 || !hasPhoneOrEmail) {
    cautionReasonsBn.push('সঠিক ফোন নম্বর, হোয়াটসঅ্যাপ বা ইমেইল অস্পষ্ট বা অনুপস্থিত।');
    cautionReasonsEn.push('Contact phone, WhatsApp, or email appears missing or incomplete.');
    score -= 22;
  }

  if (input.description.trim().length < 25) {
    cautionReasonsBn.push('কাজ বা দক্ষতার বিবরণ বেশ সংক্ষিপ্ত।');
    cautionReasonsEn.push('Description is very brief and lacks specific work details.');
    score -= 10;
  }

  if (cautionReasonsBn.length > 0) {
    const finalScore = clampScore(score);
    return {
      verdict: finalScore < 45 ? 'high_risk' : 'caution',
      score: finalScore,
      summaryBn: cautionReasonsBn.join(' '),
      summaryEn: cautionReasonsEn.join(' '),
    };
  }

  return {
    verdict: 'safe',
    score: 94,
    summaryBn:
      input.kind === 'job'
        ? 'প্রাথমিক যাচাইয়ে বিজ্ঞাপনটি নিরাপদ ও বাস্তবসম্মত মনে হয়েছে। যোগাযোগের তথ্য সঠিক রয়েছে।'
        : 'প্রোফাইলের দক্ষতা, অভিজ্ঞতা ও যোগাযোগের তথ্য স্বাভাবিক ও নিরাপদ মনে হয়েছে।',
    summaryEn:
      input.kind === 'job'
        ? 'Looks safe and realistic with clear scope, budget, and valid contact details.'
        : 'Profile skills, expected rate, and contact details look authentic and safe.',
  };
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  if (!cleaned || cleaned.startsWith('<')) return null;
  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const AI_CHECK_TIMEOUT_MS = 4000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(null);
      });
  });
}

async function runLiveAiCheck(
  input: ModerationListingInput,
  baseline: AiSafetyReview
): Promise<AiSafetyReview | null> {
  const prompt = [
    `Inspect this Bangladeshi ${input.kind === 'job' ? 'Job Advertisement' : 'Skill Profile'} submission for Online Work fraud & quality moderation:`,
    `Title / Skill: ${input.title}${input.titleBn ? ` (${input.titleBn})` : ''}`,
    `Owner / Company: ${input.ownerOrCompany}`,
    `District: ${input.district}`,
    `Budget / Rate: ${input.budgetOrRate}`,
    `Contact Info: ${input.contactInfo || '(none provided)'}`,
    `Description: ${input.description}`,
    input.descriptionBn ? `Bangla Description: ${input.descriptionBn}` : '',
    input.extraNotes ? `Extra: ${input.extraNotes}` : '',
    '',
    'Check carefully for:',
    '1. Advance fee / bKash / Nagad / registration fee scams ("অগ্রিম টাকা", deposit before joining).',
    '2. Unrealistic income promises ("দিনে ৫০০০+ টাকা বিনা অভিজ্ঞতায়").',
    '3. Gambling, betting (1xBet/Melbet), MLM, phishing, or spam links.',
    '4. Missing, fake, or vague contact info.',
    '',
    'Return JSON with:',
    '- verdict: "safe", "caution", or "high_risk"',
    '- score: integer 0-100 (100 = completely trustworthy)',
    '- summaryBn: concise 1-2 sentence explanation in natural Bangla (under 300 chars)',
    '- summaryEn: concise 1-2 sentence explanation in English (under 350 chars)',
  ]
    .filter(Boolean)
    .join('\n');

  const responseSchema = Schema.object({
    properties: {
      verdict: Schema.string(),
      score: Schema.number(),
      summaryBn: Schema.string(),
      summaryEn: Schema.string(),
    },
  });

  try {
    const ai = getFirebaseAI();
    const candidateModels = ['gemini-2.5-flash', 'gemini-3.5-flash-lite'];

    for (const modelName of candidateModels) {
      try {
        const model = getGenerativeModel(ai, {
          model: modelName,
          systemInstruction:
            'You are a strict trust-and-safety moderator for a Bangladeshi jobs and freelancing marketplace. Protect users from advance-fee bKash scams, betting spam, and fake offers while keeping honest listings safe.',
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        });

        const res = await model.generateContent(prompt);
        const parsed = parseJsonObject(res.response.text());

        if (
          parsed &&
          typeof parsed.summaryBn === 'string' &&
          parsed.summaryBn.trim().length >= 2 &&
          typeof parsed.summaryEn === 'string' &&
          parsed.summaryEn.trim().length >= 2
        ) {
          const aiScore = clampScore(Number(parsed.score));
          const finalScore = Math.min(
            aiScore,
            baseline.verdict === 'caution' ? Math.min(aiScore, 72) : aiScore
          );
          const aiVerdict = normalizeVerdict(parsed.verdict, finalScore);

          return {
            verdict:
              baseline.verdict === 'caution' && aiVerdict === 'safe' ? 'caution' : aiVerdict,
            score: finalScore,
            summaryBn: parsed.summaryBn.trim().slice(0, 500),
            summaryEn: parsed.summaryEn.trim().slice(0, 500),
          };
        }
      } catch {
        // Fall through to next model or rule-based fallback
      }
    }
  } catch {
    // Firebase AI unavailable; use rule-based fallback
  }

  return null;
}

export async function analyzeListingForSafety(
  input: ModerationListingInput
): Promise<AiSafetyReview> {
  // Always compute rule baseline first so obvious scam keywords never slip past
  const baseline = analyzeListingWithRules(input);
  if (baseline.verdict === 'high_risk') {
    return baseline;
  }

  const aiResult = await withTimeout(runLiveAiCheck(input, baseline), AI_CHECK_TIMEOUT_MS);
  return aiResult || baseline;
}
