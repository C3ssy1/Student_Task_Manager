# Supabase Setup & Migration

This file contains the SQL and steps required to create the `tasks` table and Row-Level Security (RLS) policies used by the Student Task Manager app.

Run these steps in your Supabase project SQL editor (or via psql) to create the required schema.

-- Create enum type for task status (idempotent)
DO $$ BEGIN
    CREATE TYPE IF NOT EXISTS task_status AS ENUM ('Pending', 'In Progress', 'Completed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create tasks table if not exists
CREATE TABLE IF NOT EXISTS public.tasks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL,
    description text,
    due_date date NOT NULL,
    status task_status NOT NULL DEFAULT 'Pending',
    owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Enable Row-Level Security and add a policy so users only access their rows
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to INSERT rows with owner_id set to their id
CREATE POLICY IF NOT EXISTS "Tasks Insert Own" ON public.tasks
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = owner_id);

-- Allow authenticated users to SELECT their rows
CREATE POLICY IF NOT EXISTS "Tasks Select Own" ON public.tasks
    FOR SELECT
    TO authenticated
    USING (auth.uid() = owner_id);

-- Allow authenticated users to UPDATE their rows
CREATE POLICY IF NOT EXISTS "Tasks Update Own" ON public.tasks
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = owner_id)
    WITH CHECK (auth.uid() = owner_id);

-- Allow authenticated users to DELETE their rows
CREATE POLICY IF NOT EXISTS "Tasks Delete Own" ON public.tasks
    FOR DELETE
    TO authenticated
    USING (auth.uid() = owner_id);

Notes
- After running the SQL, ensure the Supabase project's Auth settings allow Email + Password sign-in.
- The app expects `gen_random_uuid()` to be available; if not, enable the `pgcrypto` or `pgcrypto`/`pgcrypto` extension depending on your Postgres setup. In Supabase managed Postgres, `gen_random_uuid()` is available by default.

How to apply
1. Open your Supabase project dashboard > SQL Editor.
2. Paste the SQL above and run it.
3. Confirm the `tasks` table appears in the Table editor and that RLS is enabled.

What to put in `supabase.js`
- Replace the placeholders with your project values:

```js
export const SUPABASE_URL = 'https://your-project.supabase.co';
export const SUPABASE_ANON_KEY = 'public-anon-key';
```

Security reminder
- Keep server-side keys (service_role) out of the client. The client should only use the public anon key.
