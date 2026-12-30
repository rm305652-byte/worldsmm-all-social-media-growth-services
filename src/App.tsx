import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AccountsView } from './components/AccountsView';
import { ContentCalendarView } from './components/ContentCalendarView';
import { DashboardShell } from './components/DashboardShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingView } from './components/LandingView';
import { OverviewView } from './components/OverviewView';
import { SmmCatalogView } from './components/SmmCatalogView';
import { UpiPaymentModal } from './components/UpiPaymentModal';
import { ViralHooksView } from './components/ViralHooksView';
import { WalletView } from './components/WalletView';
import {
  DEFAULT_MERCHANT_UPI_ID,
  STARTER_ACCOUNTS,
  STARTER_CONTENT,
  STARTER_HOOKS,
} from './lib/catalog';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import { formatOrderCostCents, generateDocId } from './lib/format';
import {
  USD_TO_INR_RATE,
  type AccountStatus,
  type ContentFormat,
  type ContentItem,
  type ContentStatus,
  type HookCategory,
  type OrderStatus,
  type SmmOrder,
  type SmmService,
  type SocialAccount,
  type SocialPlatform,
  type UpiApp,
  type UpiPayment,
  type UserProfile,
  type ViralHook,
  type WalletTransaction,
  type WorkspaceTab,
} from './types';

function addDaysIso(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function GrowthHubApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gh_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  const [merchantUpiId, setMerchantUpiId] = useState<string>(() => {
    try {
      return localStorage.getItem('gh_merchant_upi') || DEFAULT_MERCHANT_UPI_ID;
    } catch {
      return DEFAULT_MERCHANT_UPI_ID;
    }
  });

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [orders, setOrders] = useState<SmmOrder[]>([]);
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [hooks, setHooks] = useState<ViralHook[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [upiPayments, setUpiPayments] = useState<UpiPayment[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('gh_dark_mode', String(darkMode));
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  const handleMerchantUpiIdChange = (vpa: string) => {
    setMerchantUpiId(vpa);
    try {
      localStorage.setItem('gh_merchant_upi', vpa);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setAccounts([]);
        setOrders([]);
        setContentItems([]);
        setHooks([]);
        setTransactions([]);
        setUpiPayments([]);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid;

  // Ensure user profile doc exists on sign-in
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    const userRef = doc(db, 'users', user.uid);

    const ensureProfile = async () => {
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists() && active) {
          await setDoc(userRef, {
            ownerId: user.uid,
            displayName: (user.displayName || 'Creator').slice(0, 100),
            email: (user.email || 'user@growthhub.app').slice(0, 160),
            workspaceName: 'GrowthHub Workspace',
            walletBalanceCents: 0,
            currency: 'USD',
            starterSeeded: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
    };

    void ensureProfile();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Scoped live listeners gated on authReady && uid
  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      },
    );

    const unsubAccounts = onSnapshot(
      query(collection(db, 'socialAccounts'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setAccounts(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SocialAccount, 'id'>) })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'socialAccounts');
      },
    );

    const unsubOrders = onSnapshot(
      query(collection(db, 'smmOrders'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SmmOrder, 'id'>) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setOrders(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'smmOrders');
      },
    );

    const unsubContent = onSnapshot(
      query(collection(db, 'contentItems'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setContentItems(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContentItem, 'id'>) })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'contentItems');
      },
    );

    const unsubHooks = onSnapshot(
      query(collection(db, 'viralHooks'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setHooks(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ViralHook, 'id'>) })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'viralHooks');
      },
    );

    const unsubTx = onSnapshot(
      query(collection(db, 'walletTransactions'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WalletTransaction, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setTransactions(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'walletTransactions');
      },
    );

    const unsubUpi = onSnapshot(
      query(collection(db, 'upiPayments'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UpiPayment, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setUpiPayments(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'upiPayments');
      },
    );

    return () => {
      unsubProfile();
      unsubAccounts();
      unsubOrders();
      unsubContent();
      unsubHooks();
      unsubTx();
      unsubUpi();
    };
  }, [authReady, uid]);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in with Google. Please try again.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleLoadStarter = async () => {
    if (!uid || seeding) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      for (const acc of STARTER_ACCOUNTS) {
        const id = generateDocId('acc');
        batch.set(doc(db, 'socialAccounts', id), {
          ownerId: uid,
          ...acc,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const hook of STARTER_HOOKS) {
        const id = generateDocId('hk');
        batch.set(doc(db, 'viralHooks', id), {
          ownerId: uid,
          ...hook,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const item of STARTER_CONTENT) {
        const id = generateDocId('cnt');
        batch.set(doc(db, 'contentItems', id), {
          ownerId: uid,
          title: item.title,
          platform: item.platform,
          format: item.format,
          hook: item.hook,
          caption: item.caption,
          hashtags: item.hashtags,
          scheduledDate: addDaysIso(item.scheduledOffsetDays),
          scheduledTime: item.scheduledTime,
          targetViews: item.targetViews,
          status: item.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.update(doc(db, 'users', uid), {
        starterSeeded: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'starterSeedBatch');
    } finally {
      setSeeding(false);
    }
  };

  const handleConfirmUpiPayment = async (payload: {
    amountInr: number;
    creditedUsdCents: number;
    merchantUpiId: string;
    payerUpiId: string;
    upiApp: UpiApp;
    utrNumber: string;
    paymentRefId: string;
  }) => {
    if (!uid) throw new Error('Sign in required.');
    const nextBalance = (profile?.walletBalanceCents ?? 0) + payload.creditedUsdCents;
    const txId = generateDocId('tx');
    const batch = writeBatch(db);

    batch.set(doc(db, 'upiPayments', payload.paymentRefId), {
      ownerId: uid,
      amountInr: payload.amountInr,
      creditedUsdCents: payload.creditedUsdCents,
      exchangeRate: USD_TO_INR_RATE,
      merchantUpiId: payload.merchantUpiId,
      payerUpiId: payload.payerUpiId,
      upiApp: payload.upiApp,
      utrNumber: payload.utrNumber,
      status: 'completed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'walletTransactions', txId), {
      ownerId: uid,
      type: 'deposit',
      amountCents: payload.creditedUsdCents,
      description: `UPI deposit via ${payload.upiApp} (₹${payload.amountInr.toLocaleString('en-IN')} · UTR ${payload.utrNumber})`.slice(0, 160),
      referenceOrderId: payload.paymentRefId,
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', uid), {
      walletBalanceCents: nextBalance,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'upiPayments');
    }
  };

  const handlePlaceOrder = async (payload: {
    service: SmmService;
    targetUrl: string;
    quantity: number;
    dripFeed: boolean;
    notes: string;
  }) => {
    if (!uid) throw new Error('Sign in required.');
    const totalCostCents = formatOrderCostCents(payload.service.ratePer1kCents, payload.quantity);
    const currentBalance = profile?.walletBalanceCents ?? 0;
    if (totalCostCents > currentBalance) {
      throw new Error('Insufficient wallet balance.');
    }

    const orderId = generateDocId('ord');
    const txId = generateDocId('tx');
    const batch = writeBatch(db);

    batch.set(doc(db, 'smmOrders', orderId), {
      ownerId: uid,
      serviceId: payload.service.id,
      serviceName: payload.service.name.slice(0, 120),
      platform: payload.service.platform,
      category: payload.service.category,
      targetUrl: payload.targetUrl.slice(0, 300),
      quantity: payload.quantity,
      unitRatePer1kCents: payload.service.ratePer1kCents,
      totalCostCents,
      deliveredCount: 0,
      dripFeed: payload.dripFeed,
      notes: payload.notes.slice(0, 400),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'walletTransactions', txId), {
      ownerId: uid,
      type: 'order',
      amountCents: -totalCostCents,
      description: `${payload.service.platform} ${payload.service.category} (${payload.quantity.toLocaleString()})`.slice(0, 160),
      referenceOrderId: orderId,
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', uid), {
      walletBalanceCents: Math.max(0, currentBalance - totalCostCents),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'smmOrders');
    }
  };

  const handleUpdateOrderStatus = async (
    order: SmmOrder,
    nextStatus: OrderStatus,
    deliveredCount: number,
  ) => {
    if (!uid) return;
    try {
      const clampedDelivered = Math.min(order.quantity, Math.max(0, Math.floor(deliveredCount)));
      if (nextStatus === 'cancelled') {
        const batch = writeBatch(db);
        const refundTxId = generateDocId('tx');
        batch.update(doc(db, 'smmOrders', order.id), {
          status: 'cancelled',
          deliveredCount: clampedDelivered,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'walletTransactions', refundTxId), {
          ownerId: uid,
          type: 'refund',
          amountCents: order.totalCostCents,
          description: `Refund for cancelled ${order.platform} order`.slice(0, 160),
          referenceOrderId: order.id,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', uid), {
          walletBalanceCents: (profile?.walletBalanceCents ?? 0) + order.totalCostCents,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } else {
        await updateDoc(doc(db, 'smmOrders', order.id), {
          status: nextStatus,
          deliveredCount: clampedDelivered,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `smmOrders/${order.id}`);
    }
  };

  const handleSaveContent = async (
    data: {
      title: string;
      platform: SocialPlatform;
      format: ContentFormat;
      hook: string;
      caption: string;
      hashtags: string;
      scheduledDate: string;
      scheduledTime: string;
      targetViews: number;
      status: ContentStatus;
    },
    editingId?: string,
  ) => {
    if (!uid) return;
    try {
      if (editingId) {
        await updateDoc(doc(db, 'contentItems', editingId), {
          ...data,
          updatedAt: serverTimestamp(),
        });
      } else {
        const id = generateDocId('cnt');
        await setDoc(doc(db, 'contentItems', id), {
          ownerId: uid,
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'contentItems');
    }
  };

  const handleUpdateContentStatus = async (item: ContentItem, status: ContentStatus) => {
    try {
      await updateDoc(doc(db, 'contentItems', item.id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `contentItems/${item.id}`);
    }
  };

  const handleDeleteContent = async (item: ContentItem) => {
    try {
      await deleteDoc(doc(db, 'contentItems', item.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `contentItems/${item.id}`);
    }
  };

  const handleSaveAccount = async (
    data: {
      platform: SocialPlatform;
      handle: string;
      displayName: string;
      followersCount: number;
      engagementRate: number;
      monthlyReach: number;
      status: AccountStatus;
    },
    editingId?: string,
  ) => {
    if (!uid) return;
    try {
      if (editingId) {
        await updateDoc(doc(db, 'socialAccounts', editingId), {
          handle: data.handle,
          displayName: data.displayName,
          followersCount: data.followersCount,
          engagementRate: data.engagementRate,
          monthlyReach: data.monthlyReach,
          updatedAt: serverTimestamp(),
        });
      } else {
        const id = generateDocId('acc');
        await setDoc(doc(db, 'socialAccounts', id), {
          ownerId: uid,
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'socialAccounts');
    }
  };

  const handleToggleAccountStatus = async (account: SocialAccount) => {
    const nextStatus: AccountStatus = account.status === 'active' ? 'paused' : 'active';
    try {
      await updateDoc(doc(db, 'socialAccounts', account.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `socialAccounts/${account.id}`);
    }
  };

  const handleDeleteAccount = async (account: SocialAccount) => {
    try {
      await deleteDoc(doc(db, 'socialAccounts', account.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `socialAccounts/${account.id}`);
    }
  };

  const handleCreateHook = async (data: {
    title: string;
    platform: SocialPlatform | 'All';
    category: HookCategory;
    hookText: string;
    bodyTemplate: string;
    ctaText: string;
  }) => {
    if (!uid) return;
    try {
      const id = generateDocId('hk');
      await setDoc(doc(db, 'viralHooks', id), {
        ownerId: uid,
        ...data,
        usageCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'viralHooks');
    }
  };

  const handleCopyHook = async (hook: ViralHook) => {
    try {
      await updateDoc(doc(db, 'viralHooks', hook.id), {
        usageCount: hook.usageCount + 1,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `viralHooks/${hook.id}`);
    }
  };

  const handleDeleteHook = async (hook: ViralHook) => {
    try {
      await deleteDoc(doc(db, 'viralHooks', hook.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `viralHooks/${hook.id}`);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] dark:bg-[#0B0F17]">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading GrowthHub...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingView
        onSignIn={handleSignIn}
        signingIn={signingIn}
        authError={authError}
      />
    );
  }

  const walletBalanceCents = profile?.walletBalanceCents ?? 0;

  return (
    <>
      <DashboardShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        workspaceName={profile?.workspaceName || 'GrowthHub Workspace'}
        userDisplayName={profile?.displayName || user.displayName || 'Creator'}
        userEmail={profile?.email || user.email || ''}
        walletBalanceCents={walletBalanceCents}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onOpenUpi={() => setUpiModalOpen(true)}
        onSignOut={handleSignOut}
      >
        {activeTab === 'overview' && (
          <OverviewView
            accounts={accounts}
            orders={orders}
            contentItems={contentItems}
            walletBalanceCents={walletBalanceCents}
            starterSeeded={profile?.starterSeeded ?? false}
            seeding={seeding}
            onLoadStarter={handleLoadStarter}
            onNavigate={setActiveTab}
            onOpenUpi={() => setUpiModalOpen(true)}
          />
        )}

        {activeTab === 'orders' && (
          <SmmCatalogView
            orders={orders}
            walletBalanceCents={walletBalanceCents}
            onPlaceOrder={handlePlaceOrder}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onOpenUpi={() => setUpiModalOpen(true)}
          />
        )}

        {activeTab === 'calendar' && (
          <ContentCalendarView
            items={contentItems}
            hooks={hooks}
            onSaveItem={handleSaveContent}
            onUpdateStatus={handleUpdateContentStatus}
            onDeleteItem={handleDeleteContent}
          />
        )}

        {activeTab === 'accounts' && (
          <AccountsView
            accounts={accounts}
            onSaveAccount={handleSaveAccount}
            onToggleStatus={handleToggleAccountStatus}
            onDeleteAccount={handleDeleteAccount}
          />
        )}

        {activeTab === 'hooks' && (
          <ViralHooksView
            hooks={hooks}
            onCreateHook={handleCreateHook}
            onCopyHook={handleCopyHook}
            onDeleteHook={handleDeleteHook}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView
            walletBalanceCents={walletBalanceCents}
            merchantUpiId={merchantUpiId}
            onMerchantUpiIdChange={handleMerchantUpiIdChange}
            upiPayments={upiPayments}
            transactions={transactions}
            onOpenUpi={() => setUpiModalOpen(true)}
          />
        )}
      </DashboardShell>

      <UpiPaymentModal
        open={upiModalOpen}
        onClose={() => setUpiModalOpen(false)}
        merchantUpiId={merchantUpiId}
        onMerchantUpiIdChange={handleMerchantUpiIdChange}
        currentBalanceCents={walletBalanceCents}
        onConfirmPayment={handleConfirmUpiPayment}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GrowthHubApp />
    </ErrorBoundary>
  );
}
