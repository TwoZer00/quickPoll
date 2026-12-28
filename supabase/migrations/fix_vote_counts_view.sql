-- fix_vote_counts_view.sql
-- vote_counts used security_invoker=true, which inherited the "votes: read own" RLS policy,
-- so each user only saw their own vote counted. Changed to security_definer so the view
-- bypasses RLS and counts all votes. Also includes api_votes for consistency with all_votes.

create or replace view vote_counts
  with (security_invoker = false)
as
  select poll_id, option_id, count(*) as votes
  from (
    select poll_id, option_id from votes
    union all
    select poll_id, option_id from api_votes
  ) combined
  group by poll_id, option_id;
