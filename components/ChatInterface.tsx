'use client';

import { useState, useEffect, useRef } from 'react';
import { Concept, Section, ConceptProgress, ChatMessage } from '@/lib/types';

interface Props {
  concept: Concept;
  section: Section;
  progress: ConceptProgress | null;
  onUpdateProgress: (updates: Partial<ConceptProgress>) => void;
}

function parseMastery(content: string): { clean: string; mastery: number | null } {
  const match = content.match(/\[MASTERY:(\d+)\]/);
  if (match) {
    return { clean: content.replace(/\[MASTERY:\d+\]/g, '').trim(), mastery: parseInt(match[1], 10) };
  }
  return { clean: content, mastery: null };
}

function buildGreeting(
  concept: Concept,
  progress: ConceptProgress | null
): ChatMessage | null {
  if (progress?.status === 'mastered') {
    return {
      id: 'init',
      role: 'assistant',
      content: `Welcome back! You've already mastered **${concept.name}** — but I'm here if you want to review or go deeper. What would you like to explore?`,
      timestamp: new Date(),
    };
  }
  if (progress?.status === 'in_progress') {
    return {
      id: 'init',
      role: 'assistant',
      content: `Welcome back! Let's continue working on **${concept.name}**. Where did we leave off? Feel free to ask a question, share a problem, or just say **"continue"** and I'll pick up from where we left off.`,
      timestamp: new Date(),
    };
  }
  return null;
}

export default function ChatInterface({ concept, section, progress, onUpdateProgress }: Props) {
  const greeting = buildGreeting(concept, progress);

  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    greeting ? [greeting] : []
  );
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [masteryPct, setMasteryPct] = useState(progress?.mastery_percentage ?? 0);
  const [isMastered, setIsMastered] = useState(progress?.status === 'mastered');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const initCalledRef = useRef(false);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Trigger AI intro for brand-new concepts (no greeting = no prior session)
  useEffect(() => {
    if (initCalledRef.current) return;
    if (greeting) return; // has a pre-built greeting, no API call needed
    initCalledRef.current = true;

    // Kick off the AI introduction asynchronously — setState happens inside async flow
    void triggerInit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function triggerInit() {
    await callAI('__INIT__', []);
  }

  async function callAI(userMessage: string, currentMessages: ChatMessage[]) {
    setIsLoading(true);

    const isInit = userMessage === '__INIT__';
    const apiMessages = isInit
      ? []
      : currentMessages.map((m) => ({ role: m.role, content: m.content }));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          conceptId: concept.id,
          conceptName: concept.name,
          sectionName: section.name,
          masteryPercentage: masteryPct,
          isInit,
        }),
      });

      if (!response.ok) throw new Error('API error');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('No reader');

      let accumulated = '';
      const assistantId = `ai-${Date.now()}`;

      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: 'assistant', content: '', timestamp: new Date() },
      ]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const { clean } = parseMastery(accumulated);
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: clean } : m))
        );
      }

      const { clean: finalContent, mastery } = parseMastery(accumulated);
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: finalContent } : m))
      );

      if (mastery !== null) {
        setMasteryPct(mastery);
        const newStatus = mastery >= 80 ? 'mastered' : 'in_progress';
        if (newStatus === 'mastered' && !isMastered) setIsMastered(true);
        onUpdateProgress({ mastery_percentage: mastery, status: newStatus });
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: "I'm sorry, I ran into a technical issue. Please try again in a moment.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    };
    const updated = [...messages, userMsg];
    setMessages(updated);
    onUpdateProgress({ questions_attempted: (progress?.questions_attempted ?? 0) + 1 });
    await callAI(trimmed, updated);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  }

  function handleMarkMastered() {
    setMasteryPct(100);
    setIsMastered(true);
    onUpdateProgress({ status: 'mastered', mastery_percentage: 100 });
    setMessages((prev) => [
      ...prev,
      {
        id: `mastered-${Date.now()}`,
        role: 'assistant',
        content: `🎉 Excellent work! You've marked **${concept.name}** as mastered. Head to the sidebar to pick your next concept!`,
        timestamp: new Date(),
      },
    ]);
  }

  const masteryColor =
    masteryPct >= 80 ? 'var(--success)' : masteryPct >= 50 ? 'var(--warning)' : 'var(--accent)';

  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: 'var(--bg-main)' }}>
      {/* Header */}
      <div
        className="flex-shrink-0 px-6 py-4 flex items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border)' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-base">{section.emoji}</span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {section.name}
            </span>
          </div>
          <h2 className="font-bold text-lg leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
            {concept.name}
            {isMastered && (
              <span className="ml-2 text-sm font-normal" style={{ color: 'var(--success)' }}>
                ✓ Mastered
              </span>
            )}
          </h2>
        </div>
        <div className="flex-shrink-0 flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Mastery</span>
            <span className="text-sm font-bold" style={{ color: masteryColor }}>
              {masteryPct}%
            </span>
          </div>
          <div className="h-1.5 w-24 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-main)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${masteryPct}%`, backgroundColor: masteryColor }}
            />
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 && !isLoading && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-4xl mb-3">🤔</div>
              <p style={{ color: 'var(--text-secondary)' }}>Starting your session…</p>
            </div>
          </div>
        )}
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        {isLoading && messages.at(-1)?.role !== 'assistant' && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom input bar */}
      <div
        className="flex-shrink-0 px-4 py-4"
        style={{ backgroundColor: 'var(--bg-card)', borderTop: '1px solid var(--border)' }}
      >
        {!isMastered && masteryPct >= 60 && (
          <div className="flex justify-end mb-2">
            <button
              onClick={handleMarkMastered}
              className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
              style={{
                backgroundColor: 'rgba(16,185,129,0.15)',
                color: 'var(--success)',
                border: '1px solid rgba(16,185,129,0.3)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(16,185,129,0.25)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(16,185,129,0.15)')}
            >
              ✓ Mark as Mastered
            </button>
          </div>
        )}
        <div className="flex gap-3 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question, share a problem, or say 'quiz me'…"
            rows={1}
            disabled={isLoading}
            className="flex-1 resize-none rounded-xl px-4 py-3 text-sm outline-none transition-all max-h-32"
            style={{
              backgroundColor: 'var(--bg-main)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              lineHeight: '1.5',
            }}
            onFocus={(e) => (e.target.style.borderColor = 'var(--accent)')}
            onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
            onInput={(e) => {
              const t = e.currentTarget;
              t.style.height = 'auto';
              t.style.height = `${Math.min(t.scrollHeight, 128)}px`;
            }}
          />
          <button
            onClick={() => void handleSend()}
            disabled={isLoading || !input.trim()}
            className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: 'var(--accent)' }}
            onMouseEnter={(e) => {
              if (!isLoading && input.trim())
                e.currentTarget.style.backgroundColor = 'var(--accent-hover)';
            }}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--accent)')}
            aria-label="Send message"
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="text-xs mt-2 text-center" style={{ color: 'var(--text-muted)' }}>
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  function renderContent(text: string) {
    if (!text) return null;
    return text.split('\n').map((line, i, arr) => {
      const parts = line.split(/\*\*(.*?)\*\*/g);
      const rendered = parts.map((part, j) =>
        j % 2 === 1 ? (
          <strong key={j} style={{ fontWeight: 700 }}>{part}</strong>
        ) : (
          <span key={j}>{part}</span>
        )
      );
      return (
        <span key={i}>
          {rendered}
          {i < arr.length - 1 && <br />}
        </span>
      );
    });
  }

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mr-2 mt-1"
          style={{ backgroundColor: 'var(--accent)', fontSize: '14px' }}
        >
          🎓
        </div>
      )}
      <div
        className="max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed"
        style={{
          backgroundColor: isUser ? 'var(--accent)' : 'var(--bg-card)',
          color: isUser ? '#fff' : 'var(--text-primary)',
          borderBottomRightRadius: isUser ? '4px' : undefined,
          borderBottomLeftRadius: !isUser ? '4px' : undefined,
          border: isUser ? 'none' : '1px solid var(--border)',
        }}
      >
        {renderContent(message.content) ?? <span style={{ color: 'var(--text-muted)' }}>…</span>}
      </div>
      {isUser && (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ml-2 mt-1"
          style={{ backgroundColor: 'var(--bg-hover)', color: 'var(--text-secondary)' }}
        >
          You
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mr-2"
        style={{ backgroundColor: 'var(--accent)', fontSize: '14px' }}
      >
        🎓
      </div>
      <div
        className="px-4 py-3 rounded-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderBottomLeftRadius: '4px',
        }}
      >
        <div className="flex gap-1 items-center h-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full animate-bounce"
              style={{ backgroundColor: 'var(--text-muted)', animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
