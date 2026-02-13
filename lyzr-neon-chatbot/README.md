# Lyzr Chatbot with Neon Database

A modern AI chatbot powered by Lyzr AI and Neon Serverless Postgres.

## Features

- 🤖 Lyzr AI Agent integration  
- 💾 Neon Serverless PostgreSQL database
- 🎨 Modern dark-themed UI
- 📝 Markdown response rendering
- 🔄 Real-time WebSocket events (thinking indicators)
- 📊 Comprehensive logging

## Setup

### 1. Create a Neon Database

1. Go to [Neon Console](https://console.neon.tech)
2. Create a new project
3. Copy your connection string

### 2. Configure Environment Variables

Create `.env.local` with:

```env
DATABASE_URL=postgresql://user:password@your-project.neon.tech/neondb
LYZR_API_KEY=your_lyzr_api_key
LYZR_AGENT_ID=your_agent_id
```

### 3. Install & Migrate

```bash
npm install
npx drizzle-kit push
```

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
src/
├── app/
│   ├── api/chat/route.ts    # Chat API endpoint
│   ├── page.tsx             # Main UI
│   └── globals.css          # Styles
└── db/
    ├── index.ts             # Neon client
    └── schema.ts            # Database schema
```

## Deploy to Vercel

1. Push to GitHub
2. Import into Vercel
3. Add environment variables
4. Deploy

## Database Schema

**messages**
- `id` (uuid)
- `session_id` (text)
- `role` (text)
- `content` (text)
- `created_at` (timestamp)

**logs**
- `id` (uuid)
- `event` (text)
- `details` (text)
- `session_id` (text)
- `created_at` (timestamp)
