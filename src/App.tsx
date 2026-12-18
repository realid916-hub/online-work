import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signOutUser, syncUserDocument, testConnection } from './firebase';
import {
  DEFAULT_SPONSOR_BANNER,
  SAMPLE_JOBS,
  SAMPLE_REVIEWS,
  SAMPLE_SKILL_PROFILES,
} from './data/seedData';
import {
  fetchAllJobsForAdmin,
  fetchAllReviews,
  fetchAllSkillProfilesForAdmin,
  fetchApprovedJobs,
  fetchApprovedSkillProfiles,
  fetchContactMessagesForAdmin,
  fetchFeaturedSponsor,
  fetchMyJobs,
  fetchMySkillProfiles,
} from './services/marketplaceService';
import {
  ADMIN_EMAIL,
  type AppTab,
  type ContactMessage,
  type JobListing,
  type SkillProfile,
  type SkillReview,
  type SponsorBanner,
  type WorkCategory,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { AuthModal } from './components/AuthModal';
import { FindWorkView } from './components/FindWorkView';
import { SkillProfilesView } from './components/SkillProfilesView';
import { PostWorkSkillView } from './components/PostWorkSkillView';
import { AiCareerHelperView } from './components/AiCareerHelperView';
import { BeginnerGuideView } from './components/BeginnerGuideView';
import {
  AboutUsView,
  ContactUsView,
  PrivacyPolicyView,
  TermsSafetyView,
} from './components/InfoPagesView';
import { AdminView } from './components/AdminView';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';

const THEME_STORAGE_KEY = 'online_work_theme';
const SAVED_JOBS_KEY = 'online_work_saved_jobs_v2';
const SAVED_PROFILES_KEY = 'online_work_saved_profiles_v2';

function readStoredIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage error
  }
  return 'light';
}

function OnlineWorkApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('find-work');
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [savedJobIds, setSavedJobIds] = useState<string[]>(() => readStoredIds(SAVED_JOBS_KEY));
  const [savedProfileIds, setSavedProfileIds] = useState<string[]>(() =>
    readStoredIds(SAVED_PROFILES_KEY)
  );

  const [firestoreJobs, setFirestoreJobs] = useState<JobListing[]>([]);
  const [firestoreProfiles, setFirestoreProfiles] = useState<SkillProfile[]>([]);
  const [firestoreReviews, setFirestoreReviews] = useState<SkillReview[]>([]);
  const [sponsorBanner, setSponsorBanner] = useState<SponsorBanner>(DEFAULT_SPONSOR_BANNER);

  const [myJobs, setMyJobs] = useState<JobListing[]>([]);
  const [myProfiles, setMyProfiles] = useState<SkillProfile[]>([]);
  const [adminJobs, setAdminJobs] = useState<JobListing[]>([]);
  const [adminProfiles, setAdminProfiles] = useState<SkillProfile[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const [prefillBio, setPrefillBio] = useState<{
    bioEn: string;
    bioBn: string;
    category: WorkCategory;
    subSkill: string;
  } | null>(null);

  const isAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  const toggleSaveJob = useCallback((jobId: string) => {
    setSavedJobIds((prev) => {
      const next = prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId];
      try {
        localStorage.setItem(SAVED_JOBS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const toggleSaveProfile = useCallback((profileId: string) => {
    setSavedProfileIds((prev) => {
      const next = prev.includes(profileId)
        ? prev.filter((id) => id !== profileId)
        : [...prev, profileId];
      try {
        localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const [jobsData, profilesData, reviewsData, remoteSponsor] = await Promise.all([
        fetchApprovedJobs(),
        fetchApprovedSkillProfiles(),
        fetchAllReviews(),
        fetchFeaturedSponsor(),
      ]);
      setFirestoreJobs(jobsData);
      setFirestoreProfiles(profilesData);
      setFirestoreReviews(reviewsData);
      if (remoteSponsor) {
        setSponsorBanner(remoteSponsor);
      }
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const loadUserData = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setMyJobs([]);
      setMyProfiles([]);
      setAdminJobs([]);
      setAdminProfiles([]);
      setContactMessages([]);
      return;
    }

    const [mineJobs, mineProfiles] = await Promise.all([
      fetchMyJobs(currentUser.uid),
      fetchMySkillProfiles(currentUser.uid),
    ]);
    setMyJobs(mineJobs);
    setMyProfiles(mineProfiles);

    const userIsAdmin =
      currentUser.emailVerified &&
      currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    if (userIsAdmin) {
      setLoadingAdmin(true);
      try {
        const [allJobs, allProfiles, allMessages] = await Promise.all([
          fetchAllJobsForAdmin(),
          fetchAllSkillProfilesForAdmin(),
          fetchContactMessagesForAdmin(),
        ]);
        setAdminJobs(allJobs);
        setAdminProfiles(allProfiles);
        setContactMessages(allMessages);
      } finally {
        setLoadingAdmin(false);
      }
    } else {
      setAdminJobs([]);
      setAdminProfiles([]);
      setContactMessages([]);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadPublicData(), loadUserData(auth.currentUser)]);
  }, [loadPublicData, loadUserData]);

  useEffect(() => {
    testConnection();
    loadPublicData();

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        await syncUserDocument();
      }
      await loadUserData(nextUser);
    });
    return unsubscribe;
  }, [loadPublicData, loadUserData]);

  const combinedJobs = useMemo(() => [...firestoreJobs, ...SAMPLE_JOBS], [firestoreJobs]);
  const combinedProfiles = useMemo(
    () => [...firestoreProfiles, ...SAMPLE_SKILL_PROFILES],
    [firestoreProfiles]
  );
  const combinedReviews = useMemo(() => {
    const seen = new Set(firestoreReviews.map((r) => r.id));
    return [...firestoreReviews, ...SAMPLE_REVIEWS.filter((r) => !seen.has(r.id))];
  }, [firestoreReviews]);

  const pendingAdminCount =
    adminJobs.filter((j) => j.status === 'pending').length +
    adminProfiles.filter((p) => p.status === 'pending').length;

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 md:pb-0 transition-colors">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        user={authReady ? user : null}
        isAdmin={isAdmin}
        pendingCount={pendingAdminCount}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={async () => {
          await signOutUser();
          setActiveTab('find-work');
        }}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {activeTab === 'find-work' && (
          <FindWorkView
            jobs={combinedJobs}
            loading={loadingPublic}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            savedJobIds={savedJobIds}
            onToggleSaveJob={toggleSaveJob}
            sponsorBanner={sponsorBanner}
            onNavigateTab={handleSelectTab}
          />
        )}

        {activeTab === 'skill-profiles' && (
          <SkillProfilesView
            profiles={combinedProfiles}
            reviews={combinedReviews}
            loading={loadingPublic}
            user={user}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            savedProfileIds={savedProfileIds}
            onToggleSaveProfile={toggleSaveProfile}
            onReviewAdded={(newReview) =>
              setFirestoreReviews((prev) => [newReview, ...prev])
            }
            onOpenAuth={() => setAuthModalOpen(true)}
            onNavigateTab={handleSelectTab}
          />
        )}

        {activeTab === 'post-work' && (
          <PostWorkSkillView
            user={user}
            myJobs={myJobs}
            myProfiles={myProfiles}
            prefillBio={prefillBio}
            onOpenAuth={() => setAuthModalOpen(true)}
            onDataChanged={refreshAll}
          />
        )}

        {activeTab === 'ai-helper' && (
          <AiCareerHelperView
            onApplyToProfile={(payload) => {
              setPrefillBio(payload);
              handleSelectTab('post-work');
            }}
          />
        )}

        {activeTab === 'guide' && <BeginnerGuideView onNavigateTab={handleSelectTab} />}

        {activeTab === 'about' && <AboutUsView />}
        {activeTab === 'privacy' && <PrivacyPolicyView />}
        {activeTab === 'terms' && <TermsSafetyView />}
        {activeTab === 'contact' && <ContactUsView />}

        {activeTab === 'admin' && (
          <AdminView
            user={user}
            isAdmin={isAdmin}
            adminJobs={adminJobs}
            adminProfiles={adminProfiles}
            sponsorBanner={sponsorBanner}
            contactMessages={contactMessages}
            loading={loadingAdmin}
            onOpenAuth={() => setAuthModalOpen(true)}
            onRefresh={refreshAll}
          />
        )}
      </main>

      <Footer onSelectTab={handleSelectTab} />

      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <OnlineWorkApp />
    </ErrorBoundary>
  );
}
