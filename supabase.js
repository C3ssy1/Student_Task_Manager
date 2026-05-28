import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

export const SUPABASE_URL = 'https://yiomzfwwnxkyqwprarjd.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlpb216Znd3bnhreXF3cHJhcmpkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5NTg5ODksImV4cCI6MjA5NTUzNDk4OX0.QShoqBRW_iDwo6e6MDO0BdeBRiE2pBIe9qlMJXtuxO0';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);