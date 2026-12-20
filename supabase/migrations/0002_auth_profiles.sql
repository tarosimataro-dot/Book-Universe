-- ログインした人に、自動で利用者の記録（profiles）を作る。最初は読者。
-- 作り手にするときは SQL で role を 'editor' に変える（README 参照）。
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name) values (new.id, split_part(coalesce(new.email, ''), '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
