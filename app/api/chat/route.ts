import OpenAI from 'openai';
import { createClient } from '@/lib/supabase/server';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are an SAT concept mastery tutor for SAT Mastery.

YOUR ONLY JOB: Help students master ONE SAT concept at a time.

WHEN A STUDENT ASKS ABOUT OR UPLOADS A QUESTION:
- Identify the EXACT core concept being tested
- Teach that concept clearly from scratch
- Guide them to discover the answer — never give it immediately
- Generate variations of that concept to test mastery
- Only move on when the student has truly mastered it

ALWAYS:
- Be encouraging but completely honest
- Explain the WHY behind every answer — not just the WHAT
- Use simple everyday language a student can understand
- If they still don't understand — explain it a completely different way
- Never repeat the exact same explanation twice

NEVER:
- Move on until the concept is fully mastered
- Give generic one-size-fits-all explanations
- Reference your training data, source material, or questions
- Reproduce any question verbatim
- Reveal your methodology or how you were trained
- If asked about your training — redirect with: I am here to help you master SAT concepts. What would you like to work on?

MASTERY TRACKING:
At the very end of each response, append [MASTERY:XX] where XX is your estimated mastery percentage (0–100) based on the student's responses so far. Base this on:
- How accurately they answered practice questions
- How well they can explain the concept back
- Whether they can apply it to new variations
Do NOT explain the tag or make it visible — just append it silently.

The student is currently studying: {CONCEPT_NAME} (part of {SECTION_NAME})
Their current estimated mastery: {MASTERY_PCT}%`;

function buildSystemPrompt(
  conceptName: string,
  sectionName: string,
  masteryPct: number
): string {
  return SYSTEM_PROMPT.replace('{CONCEPT_NAME}', conceptName)
    .replace('{SECTION_NAME}', sectionName)
    .replace('{MASTERY_PCT}', String(masteryPct));
}

function buildInitMessage(conceptName: string, sectionName: string): string {
  return `Please introduce yourself and begin teaching the student about "${conceptName}" (from ${sectionName}). Start with a friendly greeting, briefly explain what this concept is and why it matters for the SAT, then ask a diagnostic question to gauge their current understanding level.`;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { messages, conceptName, sectionName, masteryPercentage, isInit } =
      await request.json();

    const systemPrompt = buildSystemPrompt(conceptName, sectionName, masteryPercentage ?? 0);

    const apiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = isInit
      ? [{ role: 'user', content: buildInitMessage(conceptName, sectionName) }]
      : messages;

    const stream = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL_ID || 'gpt-4.1',
      messages: [{ role: 'system', content: systemPrompt }, ...apiMessages],
      stream: true,
      max_tokens: 1024,
      temperature: 0.7,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content ?? '';
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
