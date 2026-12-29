import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  loadCachedGuides,
  loadCachedPermits,
  loadCachedTrails,
  saveCachedGuides,
  saveCachedPermits,
  saveCachedTrails,
} from './lib/offlineCache';
import { calculateClimbFees, generatePermitCode } from './lib/rules';
import { INITIAL_GUIDES, INITIAL_PERMITS, INITIAL_TRAILS } from './lib/seedData';
import type {
  ActiveWorkspace,
  Guide,
  GuideAvailability,
  Permit,
  Trail,
  VerificationStatus,
} from './types/trailpass';
import { AdminDashboardView } from './components/AdminDashboardView';
import { BookingModal } from './components/BookingModal';
import { GuideDeskView } from './components/GuideDeskView';
import { Header } from './components/Header';
import { HikerTrailsView } from './components/HikerTrailsView';
import { PermitsView } from './components/PermitsView';

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveWorkspace>('trails');
  const [trails, setTrails] = useState<Trail[]>(() => loadCachedTrails(INITIAL_TRAILS));
  const [guides, setGuides] = useState<Guide[]>(() => loadCachedGuides(INITIAL_GUIDES));
  const [permits, setPermits] = useState<Permit[]>(() => loadCachedPermits(INITIAL_PERMITS));
  const [bookingTrailId, setBookingTrailId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const isCloudAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  function showNotice(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }

  // Persist offline-accessible state locally so QR passes & trails work without signal
  useEffect(() => {
    saveCachedTrails(trails);
  }, [trails]);

  useEffect(() => {
    saveCachedGuides(guides);
  }, [guides]);

  useEffect(() => {
    saveCachedPermits(permits);
  }, [permits]);

  // Startup connectivity probe + Firebase auth listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load Firestore data once auth is ready when signed in as verified user
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    async function loadPublicCollections() {
      try {
        const [trailsSnap, guidesSnap] = await Promise.all([
          getDocs(query(collection(db, 'trails'), limit(30))),
          getDocs(query(collection(db, 'guides'), limit(50))),
        ]);
        if (cancelled) return;
        if (!trailsSnap.empty) {
          setTrails(
            trailsSnap.docs.map((d) => {
              const data = d.data() as Record<string, unknown>;
              return {
                ...data,
                id: d.id,
                updatedAt:
                  typeof data.updatedAt === 'string'
                    ? data.updatedAt
                    : new Date().toISOString(),
              } as Trail;
            })
          );
        }
        if (!guidesSnap.empty) {
          setGuides(
            guidesSnap.docs.map((d) => {
              const data = d.data() as Record<string, unknown>;
              return {
                ...data,
                id: d.id,
                languages: Array.isArray(data.languages) ? (data.languages as string[]) : [],
                updatedAt:
                  typeof data.updatedAt === 'string'
                    ? data.updatedAt
                    : new Date().toISOString(),
              } as Guide;
            })
          );
        }
      } catch {
        // Keep cached offline seed data when network/rules block unauthenticated reads
      }
    }

    loadPublicCollections();

    if (user?.emailVerified) {
      async function loadScopedPermits() {
        const path = 'permits';
        try {
          const permitQuery = isCloudAdmin
            ? query(collection(db, path), limit(100))
            : query(collection(db, path), where('hikerUid', '==', user!.uid), limit(50));
          const snap = await getDocs(permitQuery);
          if (cancelled || snap.empty) return;
          const loaded = snap.docs.map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              ...data,
              id: d.id,
              createdAt:
                typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
              updatedAt:
                typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
            } as Permit;
          });
          setPermits(loaded);
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, path);
        }
      }
      loadScopedPermits().catch(() => {
        // Handled and logged via handleFirestoreError
      });
    }

    return () => {
      cancelled = true;
    };
  }, [authReady, user, isCloudAdmin]);

  async function handleSeedCloud() {
    if (!isCloudAdmin) {
      showNotice('Sign in as the LGU admin account to sync seed data to Firestore.');
      return;
    }
    try {
      const batch = writeBatch(db);
      for (const trail of INITIAL_TRAILS) {
        batch.set(doc(db, 'trails', trail.id), {
          ...trail,
          updatedAt: serverTimestamp(),
        });
      }
      for (const guide of INITIAL_GUIDES) {
        batch.set(doc(db, 'guides', guide.id), {
          ...guide,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showNotice('Synced Davao trails and accredited guides to Firestore.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'trails/guides');
    }
  }

  async function handleSignIn() {
    try {
      await signInWithGoogle();
      showNotice('Signed in with Google.');
    } catch {
      showNotice('Google sign-in was cancelled or blocked by the browser.');
    }
  }

  async function handleSignOut() {
    await signOutUser();
    showNotice('Signed out. Offline cache remains available.');
  }

  async function handleConfirmBooking(payload: {
    trail: Trail;
    guide: Guide;
    climbDate: string;
    hikerCount: number;
    leadHikerName: string;
    emergencyContact: string;
    notes: string;
  }) {
    const fees = calculateClimbFees(payload.trail, payload.guide.dailyRate, payload.hikerCount);
    const id = `permit-${Date.now()}`;
    const permitCode = generatePermitCode(payload.trail.id, payload.climbDate, permits.length + 1005);
    const nowIso = new Date().toISOString();

    const newPermit: Permit = {
      id,
      permitCode,
      trailId: payload.trail.id,
      trailName: payload.trail.name,
      hikerUid: user?.uid ?? 'demo-hiker',
      leadHikerName: payload.leadHikerName,
      emergencyContact: payload.emergencyContact,
      guideId: payload.guide.id,
      guideUid: payload.guide.ownerId,
      guideName: payload.guide.fullName,
      climbDate: payload.climbDate,
      hikerCount: payload.hikerCount,
      guidesRequired: fees.guidesRequired,
      environmentalSubtotal: fees.environmentalSubtotal,
      lguSubtotal: fees.lguSubtotal,
      denrSubtotal: fees.denrSubtotal,
      guideSubtotal: fees.guideSubtotal,
      totalFee: fees.totalFee,
      status: 'Pending',
      notes: payload.notes,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setPermits((prev) => [newPermit, ...prev]);
    setTrails((prev) =>
      prev.map((t) =>
        t.id === payload.trail.id
          ? {
              ...t,
              bookedToday: Math.min(t.dailyCap, t.bookedToday + payload.hikerCount),
              updatedAt: nowIso,
            }
          : t
      )
    );
    setBookingTrailId(null);
    setActiveView('permits');
    showNotice(`Permit ${permitCode} issued and cached offline.`);

    if (user?.emailVerified) {
      try {
        await setDoc(doc(db, 'permits', id), {
          ...newPermit,
          hikerUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `permits/${id}`);
      }
    }
  }

  async function handleCancelPermit(permitId: string) {
    const target = permits.find((p) => p.id === permitId);
    if (!target) return;
    const nowIso = new Date().toISOString();
    setPermits((prev) =>
      prev.map((p) => (p.id === permitId ? { ...p, status: 'Cancelled', updatedAt: nowIso } : p))
    );
    setTrails((prev) =>
      prev.map((t) =>
        t.id === target.trailId
          ? { ...t, bookedToday: Math.max(0, t.bookedToday - target.hikerCount), updatedAt: nowIso }
          : t
      )
    );
    showNotice(`Permit ${target.permitCode} cancelled.`);

    if (user?.emailVerified) {
      try {
        await updateDoc(doc(db, 'permits', permitId), {
          status: 'Cancelled',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `permits/${permitId}`);
      }
    }
  }

  async function handleUpdateTrail(
    trailId: string,
    patch: Partial<
      Pick<
        Trail,
        'status' | 'dailyCap' | 'advisory' | 'environmentalFee' | 'lguPermitFee' | 'denrFee'
      >
    >
  ) {
    const nowIso = new Date().toISOString();
    setTrails((prev) =>
      prev.map((t) => (t.id === trailId ? { ...t, ...patch, updatedAt: nowIso } : t))
    );
    showNotice('Trail updated and published.');

    if (isCloudAdmin) {
      try {
        await updateDoc(doc(db, 'trails', trailId), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `trails/${trailId}`);
      }
    }
  }

  async function handleUpdateGuideAvailability(guideId: string, availability: GuideAvailability) {
    const nowIso = new Date().toISOString();
    setGuides((prev) =>
      prev.map((g) => (g.id === guideId ? { ...g, availability, updatedAt: nowIso } : g))
    );
    showNotice(`Guide availability set to ${availability}.`);

    if (isCloudAdmin) {
      try {
        await updateDoc(doc(db, 'guides', guideId), {
          availability,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `guides/${guideId}`);
      }
    }
  }

  async function handleUpdateGuideVerification(
    guideId: string,
    verificationStatus: VerificationStatus
  ) {
    const nowIso = new Date().toISOString();
    setGuides((prev) =>
      prev.map((g) => (g.id === guideId ? { ...g, verificationStatus, updatedAt: nowIso } : g))
    );
    showNotice(`Guide accreditation marked ${verificationStatus}.`);

    if (isCloudAdmin) {
      try {
        await updateDoc(doc(db, 'guides', guideId), {
          verificationStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `guides/${guideId}`);
      }
    }
  }

  async function handleAcceptPermit(permitId: string) {
    const nowIso = new Date().toISOString();
    setPermits((prev) =>
      prev.map((p) => (p.id === permitId ? { ...p, status: 'Confirmed', updatedAt: nowIso } : p))
    );
    showNotice('Climb booking accepted.');

    if (user?.emailVerified && isCloudAdmin) {
      try {
        await updateDoc(doc(db, 'permits', permitId), {
          status: 'Confirmed',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `permits/${permitId}`);
      }
    }
  }

  async function handleCheckInPermit(permitId: string) {
    const timestamp = formatCurrentTime();
    const nowIso = new Date().toISOString();
    setPermits((prev) =>
      prev.map((p) =>
        p.id === permitId ? { ...p, status: 'Active', checkInAt: timestamp, updatedAt: nowIso } : p
      )
    );
    showNotice(`Hiker check-in logged at ${timestamp}.`);

    if (user?.emailVerified && isCloudAdmin) {
      try {
        await updateDoc(doc(db, 'permits', permitId), {
          status: 'Active',
          checkInAt: timestamp,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `permits/${permitId}`);
      }
    }
  }

  async function handleCheckOutPermit(permitId: string) {
    const timestamp = formatCurrentTime();
    const nowIso = new Date().toISOString();
    setPermits((prev) =>
      prev.map((p) =>
        p.id === permitId
          ? { ...p, status: 'Completed', checkOutAt: timestamp, updatedAt: nowIso }
          : p
      )
    );
    showNotice(`Hiker check-out logged at ${timestamp}.`);

    if (user?.emailVerified && isCloudAdmin) {
      try {
        await updateDoc(doc(db, 'permits', permitId), {
          status: 'Completed',
          checkOutAt: timestamp,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `permits/${permitId}`);
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#18201B] flex flex-col">
      <Header
        active={activeView}
        onNavigate={setActiveView}
        onOpenBooking={() => {
          const openTrail = trails.find((t) => t.status === 'Open') ?? trails[0];
          setBookingTrailId(openTrail?.id ?? '');
        }}
      />

      <main className="flex-1">
        {activeView === 'trails' && (
          <HikerTrailsView
            trails={trails}
            guides={guides}
            permitCount={permits.length}
            onBookTrail={(trail) => setBookingTrailId(trail.id)}
            onOpenPermits={() => setActiveView('permits')}
          />
        )}

        {activeView === 'permits' && (
          <PermitsView
            permits={permits}
            onCancelPermit={handleCancelPermit}
            onOpenBooking={() => {
              const openTrail = trails.find((t) => t.status === 'Open') ?? trails[0];
              setBookingTrailId(openTrail?.id ?? '');
            }}
          />
        )}

        {activeView === 'guide' && (
          <GuideDeskView
            guides={guides}
            permits={permits}
            onUpdateAvailability={handleUpdateGuideAvailability}
            onAcceptPermit={handleAcceptPermit}
            onCheckInPermit={handleCheckInPermit}
            onCheckOutPermit={handleCheckOutPermit}
          />
        )}

        {activeView === 'admin' && (
          <AdminDashboardView
            trails={trails}
            guides={guides}
            permits={permits}
            userEmail={user?.email ?? null}
            isCloudAdmin={isCloudAdmin}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSeedCloud={handleSeedCloud}
            onUpdateTrail={handleUpdateTrail}
            onUpdateGuideVerification={handleUpdateGuideVerification}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-[#E0E5DF] bg-white py-5 no-print">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-[#66736A]">
          <span>TrailPass · Davao Region Local Permit, Guide &amp; Trail Status System</span>
          <span>Offline QR cache enabled</span>
        </div>
      </footer>

      {bookingTrailId !== null && (
        <BookingModal
          trails={trails}
          guides={guides}
          initialTrailId={bookingTrailId}
          onClose={() => setBookingTrailId(null)}
          onConfirmBooking={handleConfirmBooking}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 bg-[#18201B] text-white text-xs font-medium rounded-lg shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
