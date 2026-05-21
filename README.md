# SAT Mastery Platform

An AI-powered SAT prep web app that teaches students one concept at a time until they master it.

## Features

- 🎓 AI tutor powered by GPT-4.1 (fine-tuned model)
- 📚 31 SAT concepts across 6 sections (Math + Reading & Writing)
- 📊 Real-time progress tracking per student
- 🔒 Supabase authentication
- 💳 Stripe subscriptions ($49/month, 7-day free trial)
- 🌙 Dark navy theme, mobile responsive

## Setup Instructions

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Go to **Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`
4. Go to the **SQL Editor** and run the contents of `supabase/schema.sql`

### 2. Set Up OpenAI

1. Go to [platform.openai.com](https://platform.openai.com) and get your API key
2. Set `OPENAI_API_KEY` and `OPENAI_MODEL_ID` (your fine-tuned model ID)

### 3. Set Up Stripe

1. Go to [stripe.com](https://stripe.com) and create an account
2. Copy your test API keys → `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
3. Set up a webhook endpoint pointing to `https://your-domain.com/api/stripe/webhook`
4. Copy the webhook signing secret → `STRIPE_WEBHOOK_SECRET`

### 4. Configure Environment Variables

Copy `.env.local` and fill in all values:

```bash
cp .env.local .env.local
# Then edit .env.local with your real values
```

### 5. Run the Development Server

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### 6. Deploy to Vercel

1. Push this repo to GitHub
2. Import the project in [vercel.com](https://vercel.com)
3. Add all environment variables in Vercel's project settings
4. Update `NEXT_PUBLIC_APP_URL` to your production URL
5. Update your Stripe webhook URL to your production domain

## Project Structure

```
├── app/
│   ├── login/          # Login & signup page
│   ├── dashboard/      # Main dashboard (server component)
│   ├── api/
│   │   ├── chat/       # OpenAI streaming chat API
│   │   ├── progress/   # Progress update API
│   │   └── stripe/     # Stripe checkout & webhook
│   └── globals.css     # Global styles (dark navy theme)
├── components/
│   ├── DashboardClient.tsx  # Interactive dashboard wrapper
│   ├── Sidebar.tsx          # Concept navigation sidebar
│   ├── ChatInterface.tsx    # AI chat UI
│   └── WelcomeScreen.tsx    # Welcome/stats screen
├── lib/
│   ├── supabase/       # Supabase client utilities
│   ├── concepts.ts     # SAT sections & concepts data
│   └── types.ts        # TypeScript type definitions
├── middleware.ts        # Auth protection
└── supabase/
    └── schema.sql      # Database schema (run in Supabase SQL editor)
```

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Styling**: Tailwind CSS v4
- **Database & Auth**: Supabase
- **AI**: OpenAI API (GPT-4.1 fine-tuned)
- **Payments**: Stripe
- **Deployment**: Vercel
- **Language**: TypeScript
