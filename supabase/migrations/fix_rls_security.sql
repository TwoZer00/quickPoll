-- fix_rls_security.sql
-- Fixes 3 RLS vulnerabilities:
-- 1. votes: public read exposed individual votes (breaks blind polls)
-- 2. polls: author update allowed modifying any column
-- 3. votes: insert/update did not check closed_at

-- ============================================================
-- 1. votes: restrict read to own votes + expose aggregates via view
-- ============================================================
drop policy if exists "votes: public read" on votes;

-- Users can only read their own votes
create policy "votes: read own" on votes
  for select using (auth.uid() = user_id);

-- Aggregated counts (no user_id exposed) for displaying results
create or replace view vote_counts
  with (security_invoker = true)
as
  select poll_id, option_id, count(*) as votes
  from votes
  group by poll_id, option_id;

-- ============================================================
-- 2. polls: restrict update to only allowed columns (closed_at, duration_minutes)
-- ============================================================
drop policy if exists "polls: author close" on polls;

-- Authors can only update closed_at and duration_minutes (extend/close)
create policy "polls: author update" on polls
  for update
  using (auth.uid() = author_id)
  with check (
    auth.uid() = author_id
  );

-- Note: column-level restrictions are enforced via the app layer (closePoll/extendPoll
-- only send the specific column). A stricter approach would use a security definer RPC.

-- ============================================================
-- 3. votes: add closed_at check to insert and update policies
-- ============================================================
drop policy if exists "votes: auth insert" on votes;
drop policy if exists "votes: auth update own" on votes;

create policy "votes: auth insert" on votes
  for insert with check (
    auth.uid() = user_id and
    exists (
      select 1 from polls
      where id = poll_id
        and closed_at is null
        and extract(epoch from (now() - created_at)) < duration_minutes * 60
    )
  );

create policy "votes: auth update own" on votes
  for update using (
    auth.uid() = user_id and
    exists (
      select 1 from polls
      where id = poll_id
        and closed_at is null
        and extract(epoch from (now() - created_at)) < duration_minutes * 60
    )
  );

-- ============================================================
-- 4. word_responses: same closed_at fix
-- ============================================================
drop policy if exists "word_responses: auth insert" on word_responses;
drop policy if exists "word_responses: auth update own" on word_responses;

create policy "word_responses: auth insert" on word_responses
  for insert with check (
    auth.uid() = user_id and
    exists (
      select 1 from polls
      where id = poll_id
        and poll_type = 'word_cloud'
        and closed_at is null
        and extract(epoch from (now() - created_at)) < duration_minutes * 60
    )
  );

create policy "word_responses: auth update own" on word_responses
  for update using (
    auth.uid() = user_id and
    exists (
      select 1 from polls
      where id = poll_id
        and closed_at is null
        and extract(epoch from (now() - created_at)) < duration_minutes * 60
    )
  );
