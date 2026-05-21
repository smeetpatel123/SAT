import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      concept_id,
      section_id,
      status,
      mastery_percentage,
      questions_attempted,
      questions_correct,
    } = body;

    if (!concept_id || !section_id) {
      return Response.json({ error: 'Missing concept_id or section_id' }, { status: 400 });
    }

    const { error } = await supabase.from('concept_progress').upsert(
      {
        user_id: user.id,
        concept_id,
        section_id,
        status: status ?? 'in_progress',
        mastery_percentage: mastery_percentage ?? 0,
        questions_attempted: questions_attempted ?? 0,
        questions_correct: questions_correct ?? 0,
        last_session_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,concept_id' }
    );

    if (error) {
      console.error('Progress update error:', error);
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Progress API error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
