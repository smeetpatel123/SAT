import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { SAT_SECTIONS, TOTAL_CONCEPTS } from '@/lib/concepts';
import { ConceptProgress, UserProfile } from '@/lib/types';
import DashboardClient from '@/components/DashboardClient';

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Load or create profile
  let { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const trialEndsAt = new Date(new Date().getTime() + sevenDaysMs).toISOString();
    const { data: newProfile } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name ?? null,
        subscription_status: 'trial',
        trial_ends_at: trialEndsAt,
      })
      .select()
      .single();
    profile = newProfile;
  }

  // Load concept progress for this user
  const { data: progressRows } = await supabase
    .from('concept_progress')
    .select('*')
    .eq('user_id', user.id);

  // Build a map: conceptId → progress
  const progressMap: Record<string, ConceptProgress> = {};
  if (progressRows) {
    for (const row of progressRows) {
      progressMap[row.concept_id] = {
        concept_id: row.concept_id,
        section_id: row.section_id,
        status: row.status,
        mastery_percentage: row.mastery_percentage,
        questions_attempted: row.questions_attempted,
        questions_correct: row.questions_correct,
        last_session_at: row.last_session_at,
      };
    }
  }

  // Calculate overall progress
  const masteredCount = Object.values(progressMap).filter(
    (p) => p.status === 'mastered'
  ).length;
  const overallProgress = Math.round((masteredCount / TOTAL_CONCEPTS) * 100);

  const userProfile: UserProfile = {
    id: user.id,
    email: user.email ?? '',
    full_name: profile?.full_name ?? user.user_metadata?.full_name ?? null,
    subscription_status: profile?.subscription_status ?? 'trial',
    trial_ends_at: profile?.trial_ends_at ?? new Date().toISOString(),
    stripe_customer_id: profile?.stripe_customer_id ?? null,
  };

  // Determine if access is allowed
  const now = new Date();
  const trialEnd = new Date(userProfile.trial_ends_at);
  const hasAccess =
    userProfile.subscription_status === 'active' ||
    (userProfile.subscription_status === 'trial' && trialEnd > now);

  return (
    <DashboardClient
      user={userProfile}
      progressMap={progressMap}
      masteredCount={masteredCount}
      totalConcepts={TOTAL_CONCEPTS}
      hasAccess={hasAccess}
      sections={SAT_SECTIONS}
    />
  );
}
