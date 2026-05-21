'use client';

import { Section, ConceptProgress, UserProfile } from '@/lib/types';

interface Props {
  user: UserProfile;
  overallProgress: number;
  masteredCount: number;
  totalConcepts: number;
  progressMap: Record<string, ConceptProgress>;
  sections: Section[];
}

export default function WelcomeScreen({
  user,
  overallProgress,
  masteredCount,
  totalConcepts,
  progressMap,
  sections,
}: Props) {
  const displayName =
    user.full_name?.split(' ')[0] ?? user.email.split('@')[0] ?? 'there';

  const inProgressConcepts = Object.values(progressMap).filter(
    (p) => p.status === 'in_progress'
  );

  const trialEnd = new Date(user.trial_ends_at);
  const now = new Date();
  const daysLeft = Math.max(
    0,
    Math.ceil((trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  );

  const statsCards = [
    {
      label: 'Concepts Mastered',
      value: masteredCount,
      icon: '✓',
      color: 'var(--success)',
      bg: 'rgba(16,185,129,0.1)',
    },
    {
      label: 'In Progress',
      value: inProgressConcepts.length,
      icon: '⚡',
      color: 'var(--warning)',
      bg: 'rgba(245,158,11,0.1)',
    },
    {
      label: 'Total Concepts',
      value: totalConcepts,
      icon: '📚',
      color: 'var(--accent-light)',
      bg: 'rgba(124,58,237,0.1)',
    },
  ];

  return (
    <div
      className="h-full overflow-y-auto"
      style={{ backgroundColor: 'var(--bg-main)' }}
    >
      <div className="max-w-2xl mx-auto px-6 py-10">
        {/* Greeting */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
            Welcome back, {displayName}! 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Pick a concept from the sidebar to start your session with your AI tutor.
          </p>
        </div>

        {/* Trial banner */}
        {user.subscription_status === 'trial' && daysLeft > 0 && (
          <div
            className="rounded-xl p-4 mb-6 flex items-center gap-3"
            style={{
              backgroundColor: 'rgba(124,58,237,0.1)',
              border: '1px solid rgba(124,58,237,0.3)',
            }}
          >
            <span className="text-xl">⏳</span>
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--accent-light)' }}>
                {daysLeft} day{daysLeft !== 1 ? 's' : ''} left in your free trial
              </p>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Keep studying! Subscribe for $49/month to continue after your trial.
              </p>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {statsCards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl p-4"
              style={{
                backgroundColor: card.bg,
                border: `1px solid ${card.color}33`,
              }}
            >
              <div className="text-2xl font-bold" style={{ color: card.color }}>
                {card.value}
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {card.label}
              </div>
            </div>
          ))}
        </div>

        {/* Overall progress bar */}
        <div
          className="rounded-xl p-5 mb-8"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Overall SAT Mastery
            </span>
            <span className="text-sm font-bold" style={{ color: 'var(--accent-light)' }}>
              {overallProgress}%
            </span>
          </div>
          <div
            className="h-3 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-main)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${overallProgress}%`,
                background: 'linear-gradient(90deg, var(--accent), var(--accent-light))',
              }}
            />
          </div>
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
            {masteredCount} of {totalConcepts} concepts mastered
          </p>
        </div>

        {/* Continue studying (if any in-progress) */}
        {inProgressConcepts.length > 0 && (
          <div
            className="rounded-xl p-5 mb-6"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border)',
            }}
          >
            <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
              ⚡ Continue Where You Left Off
            </h2>
            <div className="space-y-2">
              {inProgressConcepts.slice(0, 3).map((p) => {
                let conceptName = p.concept_id;
                for (const section of sections) {
                  const concept = section.concepts.find(
                    (c) => c.id === p.concept_id
                  );
                  if (concept) {
                    conceptName = concept.name;
                    break;
                  }
                }
                return (
                  <div
                    key={p.concept_id}
                    className="flex items-center gap-3 py-2"
                  >
                    <div
                      className="flex-1 text-sm"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {conceptName}
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-1.5 w-20 rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--bg-main)' }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${p.mastery_percentage}%`,
                            backgroundColor: 'var(--warning)',
                          }}
                        />
                      </div>
                      <span
                        className="text-xs w-8 text-right"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {p.mastery_percentage}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <p
              className="text-xs mt-3"
              style={{ color: 'var(--text-muted)' }}
            >
              Click a concept in the sidebar to continue studying.
            </p>
          </div>
        )}

        {/* How it works */}
        <div
          className="rounded-xl p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border)',
          }}
        >
          <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
            🚀 How SAT Mastery Works
          </h2>
          <div className="space-y-3">
            {[
              {
                step: '1',
                title: 'Select a concept',
                desc: 'Choose any SAT topic from the sidebar on the left.',
              },
              {
                step: '2',
                title: 'Learn with your AI tutor',
                desc: 'Your personal tutor explains, quizzes, and guides you step-by-step.',
              },
              {
                step: '3',
                title: 'Master it',
                desc: 'Once you truly understand the concept, it gets marked as mastered.',
              },
              {
                step: '4',
                title: 'Move to the next',
                desc: 'Systematically work through all 31 SAT concepts at your own pace.',
              },
            ].map((item) => (
              <div key={item.step} className="flex items-start gap-3">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
                >
                  {item.step}
                </div>
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {item.title}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
