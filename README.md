# Lyzr Chatbot with Supabase

A simple chatbot application built with Next.js, Lyzr AI, and Supabase.

## Features

- **Chat Interface**: Clean, modern UI using Tailwind CSS.
- **Lyzr AI Integration**: Connects to your custom Lyzr Agent.
- **Persistence**: Saves chat history to Supabase.
- **Session Management**: Maintains conversation context via Session IDs.

## Setup

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Environment Variables**:
    Rename `.env.local.example` (or create `.env.local`) and update your keys:
    ```env
    LYZR_API_KEY=your_lyzr_api_key
    LYZR_AGENT_ID=your_agent_id
    NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
    NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
    ```

3.  **Supabase Setup**:
    Run this SQL in your Supabase SQL Editor:
    ```sql
    create table messages (
      id bigint primary key generated always as identity,
      session_id text not null,
      role text not null,
      content text not null,
      created_at timestamp with time zone default timezone('utc'::text, now()) not null
    );
    ```

4.  **Run Locally**:
    ```bash
    npm run dev
    ```

## Deployment

### Vercel
1.  Push this code to a GitHub repository.
2.  Import the project into Vercel.
3.  Add the Environment Variables in the Vercel Dashboard.
4.  Deploy!

### Supabase
Ensure your Supabase project is active and the table is created. The app connects directly using the credentials provided.
