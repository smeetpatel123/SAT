'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Section, ConceptProgress, UserProfile } from '@/lib/types';
import Sidebar from './Sidebar';
import ChatInterface from './ChatInterface';
import WelcomeScreen from './WelcomeScreen';

interface Props {
  user: UserProfile;
  progressMap: Record<string, ConceptProgress>;
  masteredCount: number;
  totalConcepts: number;
  hasAccess: boolean;
  sections: Section[];
}

export default function DashboardClient({
  user,
  progressMap: initialProgressMap,
  masteredCount: initialMasteredCount,
  totalConcepts,
  hasAccess,
  sections,
}: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState(initialProgressMap);
  const [masteredCount, setMasteredCount] = useState(initialMasteredCount);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const overallProgress = Math.round((masteredCount / totalConcepts) * 100);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  function handleSelectConcept(conceptId: string, sectionId: string) {
    if (!hasAccess) return;
    setSelectedConceptId(conceptId);
    setSelectedSectionId(sectionId);
    setSidebarOpen(false);

    // Mark as in_progress if not already started
    const current = progressMap[conceptId];
    if (!current || current.status === 'not_started') {
      updateProgress(conceptId, sectionId, {
        status: 'in_progress',
        mastery_percentage: current?.mastery_percentage ?? 0,
        questions_attempted: current?.questions_attempted ?? 0,
        questions_correct: current?.questions_correct ?? 0,
      });
    }
  }

  const updateProgress = useCallback(
    async (
      conceptId: string,
      sectionId: string,
      updates: Partial<ConceptProgress>
    ) => {
      const current = progressMap[conceptId];
      const newProgress: ConceptProgress = {
        concept_id: conceptId,
        section_id: sectionId,
        status: updates.status ?? current?.status ?? 'in_progress',
        mastery_percentage: updates.mastery_percentage ?? current?.mastery_percentage ?? 0,
        questions_attempted: updates.questions_attempted ?? current?.questions_attempted ?? 0,
        questions_correct: updates.questions_correct ?? current?.questions_correct ?? 0,
        last_session_at: new Date().toISOString(),
      };

      setProgressMap((prev) => ({ ...prev, [conceptId]: newProgress }));

      if (newProgress.status === 'mastered' && current?.status !== 'mastered') {
        setMasteredCount((prev) => prev + 1);
      }

      // Persist to Supabase
      try {
        await fetch('/api/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newProgress),
        });
      } catch {
        // Silent fail — progress will sync on next visit
      }
    },
    [progressMap]
  );

  const selectedConcept = selectedConceptId
    ? (() => {
        for (const section of sections) {
          const concept = section.concepts.find((c) => c.id === selectedConceptId);
          if (concept) return concept;
        }
        return null;
      })()
    : null;

  const selectedSection = selectedSectionId
    ? sections.find((s) => s.id === selectedSectionId) ?? null
    : null;

  return (
    <div className="flex h-full" style={{ backgroundColor: 'var(--bg-main)' }}>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 lg:hidden"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed inset-y-0 left-0 z-30 w-72 transform transition-transform duration-300
          lg:relative lg:translate-x-0 lg:flex-shrink-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
        style={{ backgroundColor: 'var(--bg-sidebar)' }}
      >
        <Sidebar
          sections={sections}
          progressMap={progressMap}
          overallProgress={overallProgress}
          masteredCount={masteredCount}
          totalConcepts={totalConcepts}
          selectedConceptId={selectedConceptId}
          hasAccess={hasAccess}
          user={user}
          onSelectConcept={handleSelectConcept}
          onLogout={handleLogout}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile top bar */}
        <div
          className="flex items-center justify-between px-4 py-3 lg:hidden"
          style={{
            backgroundColor: 'var(--bg-sidebar)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Open menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
            {selectedConcept ? selectedConcept.name : 'SAT Mastery'}
          </span>
          <div className="w-9" />
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-hidden">
          {!hasAccess ? (
            <PaywallScreen user={user} />
          ) : selectedConcept && selectedSection ? (
            <ChatInterface
              key={selectedConceptId}
              concept={selectedConcept}
              section={selectedSection}
              progress={progressMap[selectedConceptId!] ?? null}
              onUpdateProgress={(updates) =>
                updateProgress(selectedConceptId!, selectedSectionId!, updates)
              }
            />
          ) : (
            <WelcomeScreen
              user={user}
              overallProgress={overallProgress}
              masteredCount={masteredCount}
              totalConcepts={totalConcepts}
              progressMap={progressMap}
              sections={sections}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function PaywallScreen({ user }: { user: UserProfile }) {
  const [loading, setLoading] = useState(false);

  async function handleUpgrade() {
    setLoading(true);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, userId: user.id }),
      });
      const { url } = await res.json();
      if (url) window.location.href = url;
    } catch {
      setLoading(false);
    }
  }

  const trialEnd = new Date(user.trial_ends_at);
  const isTrialExpired =
    user.subscription_status === 'trial' && trialEnd <= new Date();

  return (
    <div className="flex items-center justify-center h-full px-4">
      <div
        className="max-w-md w-full rounded-2xl p-8 text-center shadow-2xl"
        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border)' }}
      >
        <div className="text-4xl mb-4">🔒</div>
        <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
          {isTrialExpired ? 'Your Free Trial Has Ended' : 'Subscription Required'}
        </h2>
        <p className="mb-6 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {isTrialExpired
            ? 'Your 7-day free trial has expired. Subscribe to continue mastering SAT concepts with your AI tutor.'
            : 'Subscribe to unlock full access to all SAT concepts and your personal AI tutor.'}
        </p>

        <div
          className="rounded-xl p-4 mb-6"
          style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border)' }}
        >
          <div className="text-3xl font-bold" style={{ color: 'var(--accent-light)' }}>
            $49
            <span className="text-base font-normal" style={{ color: 'var(--text-secondary)' }}>
              /month
            </span>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-left" style={{ color: 'var(--text-secondary)' }}>
            {[
              'All 31 SAT concepts covered',
              'Personalized AI tutoring',
              'Real-time progress tracking',
              'Unlimited practice questions',
            ].map((f) => (
              <li key={f} className="flex items-center gap-2">
                <span style={{ color: 'var(--success)' }}>✓</span> {f}
              </li>
            ))}
          </ul>
        </div>

        <button
          onClick={handleUpgrade}
          disabled={loading}
          className="w-full py-3 rounded-xl font-semibold text-white transition-all disabled:opacity-60"
          style={{ backgroundColor: 'var(--accent)' }}
          onMouseEnter={(e) =>
            !loading && (e.currentTarget.style.backgroundColor = 'var(--accent-hover)')
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = 'var(--accent)')
          }
        >
          {loading ? 'Redirecting to checkout…' : 'Subscribe Now — $49/month'}
        </button>
        <p className="mt-3 text-xs" style={{ color: 'var(--text-muted)' }}>
          Secure payment powered by Stripe. Cancel anytime.
        </p>
      </div>
    </div>
  );
}
