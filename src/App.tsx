import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signOutUser, syncUserDocument, testConnection } from './firebase';
import { SAMPLE_JOBS, SAMPLE_SKILL_PROFILES } from './data/seedData';
import {
  fetchAllJobsForAdmin,
  fetchAllSkillProfilesForAdmin,
  fetchApprovedJobs,
  fetchApprovedSkillProfiles,
  fetchMyJobs,
  fetchMySkillProfiles,
} from './services/marketplaceService';
import {
  ADMIN_EMAIL,
  type AppTab,
  type JobListing,
  type SkillProfile,
  type WorkCategory,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { AuthModal } from './components/AuthModal';
import { FindWorkView } from './components/FindWorkView';
import { SkillProfilesView } from './components/SkillProfilesView';
import { PostWorkSkillView } from './components/PostWorkSkillView';
import { AiCareerHelperView } from './components/AiCareerHelperView';
import { AdminView } from './components/AdminView';
import { Footer } from './components/Footer';

function OnlineWorkApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('find-work');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [firestoreJobs, setFirestoreJobs] = useState<JobListing[]>([]);
  const [firestoreProfiles, setFirestoreProfiles] = useState<SkillProfile[]>([]);
  const [myJobs, setMyJobs] = useState<JobListing[]>([]);
  const [myProfiles, setMyProfiles] = useState<SkillProfile[]>([]);
  const [adminJobs, setAdminJobs] = useState<JobListing[]>([]);
  const [adminProfiles, setAdminProfiles] = useState<SkillProfile[]>([]);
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

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const [jobsData, profilesData] = await Promise.all([
        fetchApprovedJobs(),
        fetchApprovedSkillProfiles(),
      ]);
      setFirestoreJobs(jobsData);
      setFirestoreProfiles(profilesData);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const loadUserData = useCallback(
    async (currentUser: User | null) => {
      if (!currentUser) {
        setMyJobs([]);
        setMyProfiles([]);
        setAdminJobs([]);
        setAdminProfiles([]);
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
          const [allJobs, allProfiles] = await Promise.all([
            fetchAllJobsForAdmin(),
            fetchAllSkillProfilesForAdmin(),
          ]);
          setAdminJobs(allJobs);
          setAdminProfiles(allProfiles);
        } finally {
          setLoadingAdmin(false);
        }
      } else {
        setAdminJobs([]);
        setAdminProfiles([]);
      }
    },
    []
  );

  const refreshAll = useCallback(async () => {
    await Promise.all([loadPublicData(), loadUserData(auth.currentUser)]);
  }, [loadPublicData, loadUserData]);

  useEffect(() => {
    testConnection();
    loadPublicData();

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser && nextUser.emailVerified) {
        await syncUserDocument();
      }
      await loadUserData(nextUser);
    });
    return unsubscribe;
  }, [loadPublicData, loadUserData]);

  const combinedJobs = [...firestoreJobs, ...SAMPLE_JOBS];
  const combinedProfiles = [...firestoreProfiles, ...SAMPLE_SKILL_PROFILES];
  const pendingAdminCount = adminJobs.filter((j) => j.status === 'pending').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={authReady ? user : null}
        isAdmin={isAdmin}
        pendingCount={pendingAdminCount}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={async () => {
          await signOutUser();
          setActiveTab('find-work');
        }}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'find-work' && (
          <FindWorkView
            jobs={combinedJobs}
            loading={loadingPublic}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'skill-profiles' && (
          <SkillProfilesView
            profiles={combinedProfiles}
            loading={loadingPublic}
            onNavigateTab={setActiveTab}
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
              setActiveTab('post-work');
            }}
          />
        )}

        {activeTab === 'admin' && (
          <AdminView
            user={user}
            isAdmin={isAdmin}
            adminJobs={adminJobs}
            adminProfiles={adminProfiles}
            loading={loadingAdmin}
            onOpenAuth={() => setAuthModalOpen(true)}
            onRefresh={refreshAll}
          />
        )}
      </main>

      <Footer onSelectTab={setActiveTab} />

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
