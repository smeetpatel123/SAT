'use client';

import { useState } from 'react';
import { Section, ConceptProgress, UserProfile } from '@/lib/types';

interface Props {
  sections: Section[];
  progressMap: Record<string, ConceptProgress>;
  overallProgress: number;
  masteredCount: number;
  totalConcepts: number;
  selectedConceptId: string | null;
  hasAccess: boolean;
  user: UserProfile;
  onSelectConcept: (conceptId: string, sectionId: string) => void;
  onLogout: () => void;
}

const SUBJECT_LABELS: Record<string, string> = {
  math: 'MATH',
  reading: 'READING & WRITING',
};

export default function Sidebar({
  sections,
  progressMap,
  overallProgress,
  masteredCount,
  totalConcepts,
  selectedConceptId,
  hasAccess,
  user,
  onSelectConcept,
  onLogout,
}: Props) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    () => new Set(sections.map((s) => s.id))
  );

  function toggleSection(sectionId: string) {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  }

  function getStatusIcon(conceptId: string) {
    const p = progressMap[conceptId];
    if (!p || p.status === 'not_started') return null;
    if (p.status === 'mastered') {
      return (
        <span
          className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ backgroundColor: 'var(--success)', color: '#fff' }}
          title="Mastered"
        >
          ✓
        </span>
      );
    }
    // in_progress
    return (
      <span
        className="flex-shrink-0 w-2 h-2 rounded-full mt-0.5"
        style={{ backgroundColor: 'var(--warning)' }}
        title="In Progress"
      />
    );
  }

  function getSectionMasteredCount(section: Section) {
    return section.concepts.filter(
      (c) => progressMap[c.id]?.status === 'mastered'
    ).length;
  }

  const mathSections = sections.filter((s) => s.subject === 'math');
  const readingSections = sections.filter((s) => s.subject === 'reading');
  const subjectGroups = [
    { label: SUBJECT_LABELS.math, items: mathSections },
    { label: SUBJECT_LABELS.reading, items: readingSections },
  ];

  const displayName =
    user.full_name?.split(' ')[0] ?? user.email.split('@')[0] ?? 'Student';

  return (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div
        className="px-4 py-4 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            🎓
          </div>
          <span className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
            SAT Mastery
          </span>
        </div>
      </div>

      {/* Overall progress */}
      <div
        className="px-4 py-3 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Overall Progress
          </span>
          <span className="text-xs font-bold" style={{ color: 'var(--accent-light)' }}>
            {masteredCount}/{totalConcepts}
          </span>
        </div>
        <div
          className="h-2 rounded-full overflow-hidden"
          style={{ backgroundColor: 'var(--bg-main)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${overallProgress}%`,
              backgroundColor: 'var(--accent)',
            }}
          />
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          {overallProgress}% mastered
        </p>
      </div>

      {/* Concept list */}
      <div className="flex-1 overflow-y-auto py-2">
        {subjectGroups.map((group) => (
          <div key={group.label}>
            <div
              className="px-4 py-2 text-xs font-semibold tracking-widest"
              style={{ color: 'var(--text-muted)' }}
            >
              {group.label}
            </div>
            {group.items.map((section) => {
              const isExpanded = expandedSections.has(section.id);
              const sectionMastered = getSectionMasteredCount(section);

              return (
                <div key={section.id}>
                  {/* Section header */}
                  <button
                    onClick={() => toggleSection(section.id)}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-left transition-colors"
                    style={{
                      color: 'var(--text-primary)',
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.backgroundColor = 'transparent')
                    }
                  >
                    <span className="text-base leading-none">{section.emoji}</span>
                    <span className="flex-1 text-sm font-medium">{section.name}</span>
                    <span
                      className="text-xs px-1.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          sectionMastered === section.concepts.length
                            ? 'rgba(16,185,129,0.15)'
                            : 'var(--bg-main)',
                        color:
                          sectionMastered === section.concepts.length
                            ? 'var(--success)'
                            : 'var(--text-muted)',
                      }}
                    >
                      {sectionMastered}/{section.concepts.length}
                    </span>
                    <svg
                      className="w-3.5 h-3.5 flex-shrink-0 transition-transform duration-200"
                      style={{
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        color: 'var(--text-muted)',
                      }}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Concepts list */}
                  {isExpanded && (
                    <div>
                      {section.concepts.map((concept) => {
                        const isSelected = selectedConceptId === concept.id;
                        const p = progressMap[concept.id];
                        const isMastered = p?.status === 'mastered';

                        return (
                          <button
                            key={concept.id}
                            onClick={() =>
                              hasAccess && onSelectConcept(concept.id, section.id)
                            }
                            disabled={!hasAccess}
                            className="w-full flex items-center gap-2 pl-10 pr-4 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed"
                            style={{
                              backgroundColor: isSelected
                                ? 'rgba(124,58,237,0.15)'
                                : 'transparent',
                              color: isSelected
                                ? 'var(--accent-light)'
                                : isMastered
                                ? 'var(--text-secondary)'
                                : 'var(--text-secondary)',
                              borderLeft: isSelected
                                ? '2px solid var(--accent)'
                                : '2px solid transparent',
                            }}
                            onMouseEnter={(e) => {
                              if (!isSelected && hasAccess)
                                e.currentTarget.style.backgroundColor =
                                  'var(--bg-hover)';
                            }}
                            onMouseLeave={(e) => {
                              if (!isSelected)
                                e.currentTarget.style.backgroundColor =
                                  'transparent';
                            }}
                          >
                            <span className="flex-1 leading-tight">{concept.name}</span>
                            {getStatusIcon(concept.id)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom: user info + logout */}
      <div
        className="flex-shrink-0 px-4 py-3"
        style={{ borderTop: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2.5 mb-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
          >
            {displayName[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className="text-sm font-medium truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {displayName}
            </p>
            <p
              className="text-xs truncate"
              style={{ color: 'var(--text-muted)' }}
            >
              {user.subscription_status === 'active'
                ? '✦ Pro subscriber'
                : user.subscription_status === 'trial'
                ? '⏳ Free trial'
                : '⚠ Subscription ended'}
            </p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full text-xs py-1.5 rounded-lg transition-colors"
          style={{
            color: 'var(--text-muted)',
            border: '1px solid var(--border)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'var(--text-secondary)';
            e.currentTarget.style.borderColor = 'var(--text-muted)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--text-muted)';
            e.currentTarget.style.borderColor = 'var(--border)';
          }}
        >
          Log Out
        </button>
      </div>
    </div>
  );
}
