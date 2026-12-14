import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ADMIN_EMAIL,
  FIELD_LIMITS,
  type JobListing,
  type ListingStatus,
  type SkillProfile,
  type WorkCategory,
  type WorkType,
} from '../types';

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

export async function fetchApprovedJobs(): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('status', '==', 'approved'), limit(60));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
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
        status: data.status as ListingStatus,
        authorId: String(data.authorId || ''),
        authorName: String(data.authorName || ''),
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

export async function fetchMyJobs(uid: string): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('authorId', '==', uid), limit(30));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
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
        status: data.status as ListingStatus,
        authorId: String(data.authorId || ''),
        authorName: String(data.authorName || ''),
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

export async function fetchAllJobsForAdmin(): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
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
        status: data.status as ListingStatus,
        authorId: String(data.authorId || ''),
        authorName: String(data.authorName || ''),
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
}

export async function createJobListing(input: CreateJobInput): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified sign-in is required to post a job.');
  }

  const isAdminUser = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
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
    status: isAdminUser ? 'approved' : 'pending',
    authorId: user.uid,
    authorName: (user.displayName || user.email?.split('@')[0] || 'Member').slice(0, FIELD_LIMITS.nameMax),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.titleBn && input.titleBn.trim()) {
    payload.titleBn = input.titleBn.trim().slice(0, FIELD_LIMITS.titleMax);
  }
  if (input.descriptionBn && input.descriptionBn.trim()) {
    payload.descriptionBn = input.descriptionBn.trim().slice(0, FIELD_LIMITS.descriptionMax);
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
    const items = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        nameBn: data.nameBn ? String(data.nameBn) : undefined,
        avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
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
        status: data.status as ListingStatus,
        authorId: String(data.authorId || ''),
        _sortSec: getTimestampSeconds(data.updatedAt || data.createdAt),
      };
    });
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
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        nameBn: data.nameBn ? String(data.nameBn) : undefined,
        avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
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
        status: data.status as ListingStatus,
        authorId: String(data.authorId || ''),
      };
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
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        nameBn: data.nameBn ? String(data.nameBn) : undefined,
        avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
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
        status: data.status as ListingStatus,
        authorId: String(data.authorId || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface UpsertSkillProfileInput {
  existingId?: string;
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
}

export async function upsertSkillProfile(input: UpsertSkillProfileInput): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified sign-in is required to publish a skill profile.');
  }

  const profileId = input.existingId || `profile_${user.uid}`;
  const path = `skillProfiles/${profileId}`;

  const cleanOptional = (val: string | undefined, max: number) => {
    const trimmed = (val || '').trim();
    return trimmed ? trimmed.slice(0, max) : undefined;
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
        updatedAt: serverTimestamp(),
      };
      const optFields: Array<[string, string | undefined]> = [
        ['nameBn', cleanOptional(input.nameBn, FIELD_LIMITS.nameMax)],
        ['avatarUrl', cleanOptional(input.avatarUrl, 500)],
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
      status: 'approved',
      authorId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const optFields: Array<[string, string | undefined]> = [
      ['nameBn', cleanOptional(input.nameBn, FIELD_LIMITS.nameMax)],
      ['avatarUrl', cleanOptional(input.avatarUrl, 500)],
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
    handleFirestoreError(error, input.existingId ? OperationType.UPDATE : OperationType.CREATE, path);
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
