import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { analyzeListingForSafety } from './moderationAiService';
import {
  ADMIN_EMAIL,
  FIELD_LIMITS,
  type AiSafetyReview,
  type ContactMessage,
  type JobListing,
  type ListingStatus,
  type SkillProfile,
  type SkillReview,
  type SponsorBanner,
  type WorkCategory,
  type WorkType,
} from '../types';

const LOCAL_REVIEWS_KEY = 'online_work_local_reviews_v2';

function formatRelativeDate(ts: unknown): string {
  if (ts instanceof Timestamp) {
    const diffMs = Date.now() - ts.toDate().getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 2) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return ts.toDate().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }
  return 'Recently';
}

function getTimestampSeconds(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.seconds;
  return 0;
}

function mapAiReview(raw: unknown): AiSafetyReview | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  if (
    (r.verdict === 'safe' || r.verdict === 'caution' || r.verdict === 'high_risk') &&
    typeof r.score === 'number' &&
    typeof r.summaryBn === 'string' &&
    typeof r.summaryEn === 'string'
  ) {
    return {
      verdict: r.verdict,
      score: r.score,
      summaryBn: r.summaryBn,
      summaryEn: r.summaryEn,
    };
  }
  return undefined;
}

function mapJobDoc(id: string, data: Record<string, unknown>): JobListing & { _sortSec: number } {
  const images = Array.isArray(data.images)
    ? data.images
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .slice(0, 5)
    : [];

  return {
    id,
    title: String(data.title || ''),
    titleBn: data.titleBn ? String(data.titleBn) : undefined,
    category: data.category as WorkCategory,
    subSkill: String(data.subSkill || ''),
    workType: data.workType as WorkType,
    district: String(data.district || 'All Bangladesh'),
    budgetOrSalary: String(data.budgetOrSalary || ''),
    description: String(data.description || ''),
    descriptionBn: data.descriptionBn ? String(data.descriptionBn) : undefined,
    companyOrClient: String(data.companyOrClient || ''),
    contactMethod: String(data.contactMethod || ''),
    contactPhone: data.contactPhone ? String(data.contactPhone) : undefined,
    contactWhatsapp: data.contactWhatsapp ? String(data.contactWhatsapp) : undefined,
    contactEmail: data.contactEmail ? String(data.contactEmail) : undefined,
    images,
    aiReview: mapAiReview(data.aiReview),
    verified: Boolean(data.verified),
    status: data.status as ListingStatus,
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || ''),
    createdAtLabel: formatRelativeDate(data.createdAt),
    _sortSec: getTimestampSeconds(data.createdAt),
  };
}

function mapProfileDoc(
  id: string,
  data: Record<string, unknown>
): SkillProfile & { _sortSec: number } {
  return {
    id,
    name: String(data.name || ''),
    nameBn: data.nameBn ? String(data.nameBn) : undefined,
    avatarUrl:
      typeof data.avatarUrl === 'string' && data.avatarUrl.trim().length > 0
        ? data.avatarUrl
        : undefined,
    mainSkill: String(data.mainSkill || ''),
    category: data.category as WorkCategory,
    experience: String(data.experience || ''),
    expectedRate: String(data.expectedRate || ''),
    district: String(data.district || 'All Bangladesh'),
    bio: String(data.bio || ''),
    bioBn: data.bioBn ? String(data.bioBn) : undefined,
    portfolioUrl: data.portfolioUrl ? String(data.portfolioUrl) : undefined,
    contactPhone: data.contactPhone ? String(data.contactPhone) : undefined,
    contactWhatsapp: data.contactWhatsapp ? String(data.contactWhatsapp) : undefined,
    contactEmail: data.contactEmail ? String(data.contactEmail) : undefined,
    aiReview: mapAiReview(data.aiReview),
    verified: Boolean(data.verified),
    status: data.status as ListingStatus,
    authorId: String(data.authorId || ''),
    _sortSec: getTimestampSeconds(data.updatedAt || data.createdAt),
  };
}

export async function fetchApprovedJobs(): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('status', '==', 'approved'), limit(60));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => mapJobDoc(d.id, d.data()));
    items.sort((a, b) => b._sortSec - a._sortSec);
    return items.map(({ _sortSec, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyJobs(uid: string): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('authorId', '==', uid), limit(30));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => mapJobDoc(d.id, d.data()));
    items.sort((a, b) => b._sortSec - a._sortSec);
    return items.map(({ _sortSec, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllJobsForAdmin(): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => mapJobDoc(d.id, d.data()));
    items.sort((a, b) => b._sortSec - a._sortSec);
    return items.map(({ _sortSec, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateJobInput {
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
}

export async function createJobListing(input: CreateJobInput): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign-in is required to post a job.');
  }

  const isAdminUser =
    user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const cleanImages = Array.isArray(input.images)
    ? input.images
        .filter((img): img is string => typeof img === 'string' && img.trim().length > 0)
        .slice(0, 5)
    : [];
  for (const img of cleanImages) {
    if (img.length >= 155000) {
      throw new Error(
        'One of the uploaded job photos exceeds 155,000 characters (~155 KB). Please remove it or upload a smaller image.'
      );
    }
  }

  const aiReview =
    input.aiReview ||
    (await analyzeListingForSafety({
      kind: 'job',
      title: input.title,
      titleBn: input.titleBn,
      description: input.description,
      descriptionBn: input.descriptionBn,
      budgetOrRate: input.budgetOrSalary,
      contactInfo: [
        input.contactMethod,
        input.contactPhone,
        input.contactWhatsapp,
        input.contactEmail,
      ]
        .filter(Boolean)
        .join(' '),
      district: input.district,
      ownerOrCompany: input.companyOrClient,
      extraNotes: `${input.subSkill} (${input.workType})`,
    }));

  const payload: Record<string, unknown> = {
    title: input.title.trim().slice(0, FIELD_LIMITS.titleMax),
    category: input.category,
    subSkill: input.subSkill.trim().slice(0, FIELD_LIMITS.subSkillMax),
    workType: input.workType,
    district: input.district.trim().slice(0, FIELD_LIMITS.districtMax),
    budgetOrSalary: input.budgetOrSalary.trim().slice(0, FIELD_LIMITS.budgetMax),
    description: input.description.trim().slice(0, FIELD_LIMITS.descriptionMax),
    companyOrClient: input.companyOrClient.trim().slice(0, FIELD_LIMITS.companyMax),
    contactMethod: input.contactMethod.trim().slice(0, FIELD_LIMITS.contactMax),
    images: cleanImages,
    aiReview: {
      verdict: aiReview.verdict,
      score: Math.min(100, Math.max(0, Math.round(aiReview.score))),
      summaryBn: aiReview.summaryBn.trim().slice(0, 580),
      summaryEn: aiReview.summaryEn.trim().slice(0, 580),
    },
    verified: false,
    status: isAdminUser ? 'approved' : 'pending',
    authorId: user.uid,
    authorName: (user.displayName || user.email?.split('@')[0] || 'Member').slice(
      0,
      FIELD_LIMITS.nameMax
    ),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.titleBn?.trim()) {
    payload.titleBn = input.titleBn.trim().slice(0, FIELD_LIMITS.titleMax);
  }
  if (input.descriptionBn?.trim()) {
    payload.descriptionBn = input.descriptionBn.trim().slice(0, FIELD_LIMITS.descriptionMax);
  }
  if (input.contactPhone?.trim()) {
    payload.contactPhone = input.contactPhone.trim().slice(0, FIELD_LIMITS.phoneMax);
  }
  if (input.contactWhatsapp?.trim()) {
    payload.contactWhatsapp = input.contactWhatsapp.trim().slice(0, FIELD_LIMITS.phoneMax);
  }
  if (input.contactEmail?.trim()) {
    payload.contactEmail = input.contactEmail.trim().slice(0, FIELD_LIMITS.emailMax);
  }

  const path = 'jobs';
  try {
    const docRef = await addDoc(collection(db, path), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJobStatus(jobId: string, status: ListingStatus): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function approveAndVerifyJob(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      status: 'approved',
      verified: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateJobAiReview(jobId: string, aiReview: AiSafetyReview): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      aiReview: {
        verdict: aiReview.verdict,
        score: Math.min(100, Math.max(0, Math.round(aiReview.score))),
        summaryBn: aiReview.summaryBn.trim().slice(0, 580),
        summaryEn: aiReview.summaryEn.trim().slice(0, 580),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleJobVerified(jobId: string, verified: boolean): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteJobListing(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await deleteDoc(doc(db, 'jobs', jobId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchApprovedSkillProfiles(): Promise<SkillProfile[]> {
  const path = 'skillProfiles';
  try {
    const q = query(collection(db, path), where('status', '==', 'approved'), limit(60));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => mapProfileDoc(d.id, d.data()));
    items.sort((a, b) => b._sortSec - a._sortSec);
    return items.map(({ _sortSec, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMySkillProfiles(uid: string): Promise<SkillProfile[]> {
  const path = 'skillProfiles';
  try {
    const q = query(collection(db, path), where('authorId', '==', uid), limit(10));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const { _sortSec, ...rest } = mapProfileDoc(d.id, d.data());
      return rest;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSkillProfilesForAdmin(): Promise<SkillProfile[]> {
  const path = 'skillProfiles';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => mapProfileDoc(d.id, d.data()));
    items.sort((a, b) => b._sortSec - a._sortSec);
    return items.map(({ _sortSec, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface UpsertSkillProfileInput {
  existingId?: string;
  name: string;
  nameBn?: string;
  avatarUrl?: string | null;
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
}

export async function upsertSkillProfile(input: UpsertSkillProfileInput): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign-in is required to publish a skill profile.');
  }

  const isAdminUser =
    user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const profileId = input.existingId || `profile_${user.uid}`;
  const path = `skillProfiles/${profileId}`;

  const cleanOptional = (val: string | null | undefined, max: number) => {
    const trimmed = (val || '').trim();
    return trimmed ? trimmed.slice(0, max) : undefined;
  };

  const cleanAvatarUrl = (val: string | null | undefined): string | null | undefined => {
    if (val === null) return null;
    if (val === undefined) return undefined;
    const trimmed = val.trim();
    if (!trimmed) return null;
    if (trimmed.length > 100000) {
      throw new Error('Profile photo is too large. Please upload a smaller photo.');
    }
    return trimmed;
  };

  const normalizedAvatar = cleanAvatarUrl(input.avatarUrl);

  const aiReview =
    input.aiReview ||
    (await analyzeListingForSafety({
      kind: 'profile',
      title: input.mainSkill,
      titleBn: input.nameBn,
      description: input.bio,
      descriptionBn: input.bioBn,
      budgetOrRate: input.expectedRate,
      contactInfo: [
        input.contactPhone,
        input.contactWhatsapp,
        input.contactEmail,
        input.portfolioUrl,
      ]
        .filter(Boolean)
        .join(' '),
      district: input.district,
      ownerOrCompany: input.name,
      extraNotes: `Experience: ${input.experience}`,
    }));

  const normalizedAiReview = {
    verdict: aiReview.verdict,
    score: Math.min(100, Math.max(0, Math.round(aiReview.score))),
    summaryBn: aiReview.summaryBn.trim().slice(0, 580),
    summaryEn: aiReview.summaryEn.trim().slice(0, 580),
  };

  try {
    if (input.existingId) {
      const updatePayload: Record<string, unknown> = {
        name: input.name.trim().slice(0, FIELD_LIMITS.nameMax),
        mainSkill: input.mainSkill.trim().slice(0, FIELD_LIMITS.nameMax),
        category: input.category,
        experience: input.experience.trim().slice(0, FIELD_LIMITS.experienceMax),
        expectedRate: input.expectedRate.trim().slice(0, FIELD_LIMITS.budgetMax),
        district: input.district.trim().slice(0, FIELD_LIMITS.districtMax),
        bio: input.bio.trim().slice(0, FIELD_LIMITS.bioMax),
        aiReview: normalizedAiReview,
        updatedAt: serverTimestamp(),
      };
      if (normalizedAvatar !== undefined) {
        updatePayload.avatarUrl = normalizedAvatar;
      }
      const optFields: Array<[string, string | undefined]> = [
        ['nameBn', cleanOptional(input.nameBn, FIELD_LIMITS.nameMax)],
        ['bioBn', cleanOptional(input.bioBn, FIELD_LIMITS.bioMax)],
        ['portfolioUrl', cleanOptional(input.portfolioUrl, FIELD_LIMITS.portfolioMax)],
        ['contactPhone', cleanOptional(input.contactPhone, FIELD_LIMITS.phoneMax)],
        ['contactWhatsapp', cleanOptional(input.contactWhatsapp, FIELD_LIMITS.phoneMax)],
        ['contactEmail', cleanOptional(input.contactEmail, FIELD_LIMITS.emailMax)],
      ];
      for (const [key, val] of optFields) {
        if (val !== undefined) updatePayload[key] = val;
      }
      await updateDoc(doc(db, 'skillProfiles', profileId), updatePayload);
      return profileId;
    }

    const createPayload: Record<string, unknown> = {
      name: input.name.trim().slice(0, FIELD_LIMITS.nameMax),
      mainSkill: input.mainSkill.trim().slice(0, FIELD_LIMITS.nameMax),
      category: input.category,
      experience: input.experience.trim().slice(0, FIELD_LIMITS.experienceMax),
      expectedRate: input.expectedRate.trim().slice(0, FIELD_LIMITS.budgetMax),
      district: input.district.trim().slice(0, FIELD_LIMITS.districtMax),
      bio: input.bio.trim().slice(0, FIELD_LIMITS.bioMax),
      aiReview: normalizedAiReview,
      verified: false,
      status: isAdminUser ? 'approved' : 'pending',
      authorId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof normalizedAvatar === 'string' && normalizedAvatar.length > 0) {
      createPayload.avatarUrl = normalizedAvatar;
    }
    const optFields: Array<[string, string | undefined]> = [
      ['nameBn', cleanOptional(input.nameBn, FIELD_LIMITS.nameMax)],
      ['bioBn', cleanOptional(input.bioBn, FIELD_LIMITS.bioMax)],
      ['portfolioUrl', cleanOptional(input.portfolioUrl, FIELD_LIMITS.portfolioMax)],
      ['contactPhone', cleanOptional(input.contactPhone, FIELD_LIMITS.phoneMax)],
      ['contactWhatsapp', cleanOptional(input.contactWhatsapp, FIELD_LIMITS.phoneMax)],
      ['contactEmail', cleanOptional(input.contactEmail, FIELD_LIMITS.emailMax)],
    ];
    for (const [key, val] of optFields) {
      if (val !== undefined) createPayload[key] = val;
    }

    await setDoc(doc(db, 'skillProfiles', profileId), createPayload);
    return profileId;
  } catch (error) {
    handleFirestoreError(
      error,
      input.existingId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export interface AdminSkillProfileInput {
  name: string;
  nameBn?: string;
  avatarUrl?: string | null;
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
}

/**
 * Creates a separate approved & verified Skill Profile using an auto-generated
 * Firestore document ID (addDoc), never overwriting the Admin's own profile.
 */
export async function createAdminSkillProfile(
  input: AdminSkillProfileInput
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Admin sign-in is required.');
  }

  const cleanOptional = (val: string | null | undefined, max: number) => {
    const trimmed = (val || '').trim();
    return trimmed ? trimmed.slice(0, max) : undefined;
  };

  const trimmedAvatar = (input.avatarUrl || '').trim();
  if (trimmedAvatar.length > 100000) {
    throw new Error('Profile photo is too large. Please upload a smaller image.');
  }

  const createPayload: Record<string, unknown> = {
    name: input.name.trim().slice(0, FIELD_LIMITS.nameMax),
    mainSkill: input.mainSkill.trim().slice(0, FIELD_LIMITS.nameMax),
    category: input.category,
    experience: input.experience.trim().slice(0, FIELD_LIMITS.experienceMax),
    expectedRate: input.expectedRate.trim().slice(0, FIELD_LIMITS.budgetMax),
    district: input.district.trim().slice(0, FIELD_LIMITS.districtMax),
    bio: input.bio.trim().slice(0, FIELD_LIMITS.bioMax),
    aiReview: {
      verdict: 'safe',
      score: 100,
      summaryBn: 'অ্যাডমিন সরাসরি যাচাই করে এই দক্ষ কর্মী প্রোফাইলটি যুক্ত করেছেন।',
      summaryEn: 'Created and directly verified by the site Admin.',
    },
    verified: true,
    status: 'approved',
    authorId: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (trimmedAvatar.length > 0) {
    createPayload.avatarUrl = trimmedAvatar;
  }

  const optFields: Array<[string, string | undefined]> = [
    ['nameBn', cleanOptional(input.nameBn, FIELD_LIMITS.nameMax)],
    ['bioBn', cleanOptional(input.bioBn, FIELD_LIMITS.bioMax)],
    ['portfolioUrl', cleanOptional(input.portfolioUrl, FIELD_LIMITS.portfolioMax)],
    ['contactPhone', cleanOptional(input.contactPhone, FIELD_LIMITS.phoneMax)],
    ['contactWhatsapp', cleanOptional(input.contactWhatsapp, FIELD_LIMITS.phoneMax)],
    ['contactEmail', cleanOptional(input.contactEmail, FIELD_LIMITS.emailMax)],
  ];
  for (const [key, val] of optFields) {
    if (val !== undefined) createPayload[key] = val;
  }

  const path = 'skillProfiles';
  try {
    const docRef = await addDoc(collection(db, path), createPayload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAdminSkillProfile(
  profileId: string,
  input: AdminSkillProfileInput
): Promise<void> {
  const cleanOptional = (val: string | null | undefined, max: number) => {
    const trimmed = (val || '').trim();
    return trimmed ? trimmed.slice(0, max) : null;
  };

  const trimmedAvatar =
    input.avatarUrl === null ? null : input.avatarUrl !== undefined ? input.avatarUrl.trim() : undefined;
  if (typeof trimmedAvatar === 'string' && trimmedAvatar.length > 100000) {
    throw new Error('Profile photo is too large. Please upload a smaller image.');
  }

  const updatePayload: Record<string, unknown> = {
    name: input.name.trim().slice(0, FIELD_LIMITS.nameMax),
    mainSkill: input.mainSkill.trim().slice(0, FIELD_LIMITS.nameMax),
    category: input.category,
    experience: input.experience.trim().slice(0, FIELD_LIMITS.experienceMax),
    expectedRate: input.expectedRate.trim().slice(0, FIELD_LIMITS.budgetMax),
    district: input.district.trim().slice(0, FIELD_LIMITS.districtMax),
    bio: input.bio.trim().slice(0, FIELD_LIMITS.bioMax),
    nameBn: cleanOptional(input.nameBn, FIELD_LIMITS.nameMax),
    bioBn: cleanOptional(input.bioBn, FIELD_LIMITS.bioMax),
    portfolioUrl: cleanOptional(input.portfolioUrl, FIELD_LIMITS.portfolioMax),
    contactPhone: cleanOptional(input.contactPhone, FIELD_LIMITS.phoneMax),
    contactWhatsapp: cleanOptional(input.contactWhatsapp, FIELD_LIMITS.phoneMax),
    contactEmail: cleanOptional(input.contactEmail, FIELD_LIMITS.emailMax),
    updatedAt: serverTimestamp(),
  };

  if (trimmedAvatar !== undefined) {
    updatePayload.avatarUrl = trimmedAvatar || null;
  }

  const path = `skillProfiles/${profileId}`;
  try {
    await updateDoc(doc(db, 'skillProfiles', profileId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProfileStatus(
  profileId: string,
  status: ListingStatus
): Promise<void> {
  const path = `skillProfiles/${profileId}`;
  try {
    await updateDoc(doc(db, 'skillProfiles', profileId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function approveAndVerifyProfile(profileId: string): Promise<void> {
  const path = `skillProfiles/${profileId}`;
  try {
    await updateDoc(doc(db, 'skillProfiles', profileId), {
      status: 'approved',
      verified: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProfileAiReview(
  profileId: string,
  aiReview: AiSafetyReview
): Promise<void> {
  const path = `skillProfiles/${profileId}`;
  try {
    await updateDoc(doc(db, 'skillProfiles', profileId), {
      aiReview: {
        verdict: aiReview.verdict,
        score: Math.min(100, Math.max(0, Math.round(aiReview.score))),
        summaryBn: aiReview.summaryBn.trim().slice(0, 580),
        summaryEn: aiReview.summaryEn.trim().slice(0, 580),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleProfileVerified(
  profileId: string,
  verified: boolean
): Promise<void> {
  const path = `skillProfiles/${profileId}`;
  try {
    await updateDoc(doc(db, 'skillProfiles', profileId), {
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSkillProfile(profileId: string): Promise<void> {
  const path = `skillProfiles/${profileId}`;
  try {
    await deleteDoc(doc(db, 'skillProfiles', profileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Reviews (Firestore + Local Fallback) ---
function readLocalReviews(): SkillReview[] {
  try {
    const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SkillReview[]) : [];
  } catch {
    return [];
  }
}

function writeLocalReview(review: SkillReview): void {
  try {
    const existing = readLocalReviews();
    localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify([review, ...existing].slice(0, 100)));
  } catch {
    // Ignore storage quota issues
  }
}

export async function fetchAllReviews(): Promise<SkillReview[]> {
  const local = readLocalReviews();
  try {
    const q = query(collection(db, 'reviews'), limit(120));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        profileId: String(data.profileId || ''),
        rating: Number(data.rating || 5),
        comment: String(data.comment || ''),
        authorId: String(data.authorId || ''),
        authorName: String(data.authorName || 'Member'),
        createdAtLabel: formatRelativeDate(data.createdAt),
        _sortSec: getTimestampSeconds(data.createdAt),
      };
    });
    items.sort((a, b) => b._sortSec - a._sortSec);
    const remote = items.map(({ _sortSec, ...rest }) => rest);
    const seen = new Set(remote.map((r) => r.id));
    return [...remote, ...local.filter((l) => !seen.has(l.id))];
  } catch {
    return local;
  }
}

export async function submitSkillReview(input: {
  profileId: string;
  rating: number;
  comment: string;
}): Promise<SkillReview> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to leave a rating and review.');
  }

  const clampedRating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const cleanComment = input.comment.trim().slice(0, FIELD_LIMITS.reviewCommentMax);
  const authorName = (
    user.displayName ||
    user.email?.split('@')[0] ||
    'Verified Member'
  ).slice(0, FIELD_LIMITS.nameMax);

  const payload = {
    profileId: input.profileId,
    rating: clampedRating,
    comment: cleanComment,
    authorId: user.uid,
    authorName,
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'reviews'), payload);
    return {
      id: ref.id,
      profileId: input.profileId,
      rating: clampedRating,
      comment: cleanComment,
      authorId: user.uid,
      authorName,
      createdAtLabel: 'Just now',
    };
  } catch {
    const localReview: SkillReview = {
      id: `local_rev_${Date.now()}`,
      profileId: input.profileId,
      rating: clampedRating,
      comment: cleanComment,
      authorId: user.uid,
      authorName,
      createdAtLabel: 'Just now',
    };
    writeLocalReview(localReview);
    return localReview;
  }
}

// --- Contact Messages ---
export async function submitContactMessage(input: {
  name: string;
  emailOrPhone: string;
  subject: string;
  message: string;
}): Promise<string> {
  const path = 'contactMessages';
  try {
    const ref = await addDoc(collection(db, path), {
      name: input.name.trim().slice(0, FIELD_LIMITS.nameMax),
      emailOrPhone: input.emailOrPhone.trim().slice(0, FIELD_LIMITS.contactMax),
      subject: input.subject.trim().slice(0, FIELD_LIMITS.titleMax),
      message: input.message.trim().slice(0, FIELD_LIMITS.descriptionMax),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchContactMessagesForAdmin(): Promise<ContactMessage[]> {
  const path = 'contactMessages';
  try {
    const q = query(collection(db, path), limit(50));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        emailOrPhone: String(data.emailOrPhone || ''),
        subject: String(data.subject || ''),
        message: String(data.message || ''),
        status: (data.status === 'resolved' ? 'resolved' : 'new') as 'new' | 'resolved',
        createdAtLabel: formatRelativeDate(data.createdAt),
        _sortSec: getTimestampSeconds(data.createdAt),
      };
    });
    items.sort((a, b) => b._sortSec - a._sortSec);
    return items.map(({ _sortSec, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteContactMessage(messageId: string): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Featured Sponsor Banner (Admin Managed) ---
export async function fetchFeaturedSponsor(): Promise<SponsorBanner | null> {
  try {
    const snap = await getDoc(doc(db, 'sponsors', 'featured'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      enabled: Boolean(data.enabled),
      sponsorName: String(data.sponsorName || ''),
      title: String(data.title || ''),
      titleBn: data.titleBn ? String(data.titleBn) : undefined,
      description: String(data.description || ''),
      ctaText: String(data.ctaText || 'Learn More'),
      linkUrl: String(data.linkUrl || ''),
    };
  } catch {
    return null;
  }
}

export async function saveFeaturedSponsor(sponsor: SponsorBanner): Promise<void> {
  const path = 'sponsors/featured';
  try {
    const payload: Record<string, unknown> = {
      enabled: Boolean(sponsor.enabled),
      sponsorName: sponsor.sponsorName.trim().slice(0, 100),
      title: sponsor.title.trim().slice(0, 120),
      description: sponsor.description.trim().slice(0, 400),
      ctaText: sponsor.ctaText.trim().slice(0, 60),
      linkUrl: sponsor.linkUrl.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    };
    if (sponsor.titleBn?.trim()) {
      payload.titleBn = sponsor.titleBn.trim().slice(0, 120);
    }
    await setDoc(doc(db, 'sponsors', 'featured'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
