insert into auth.users(id) values ('00000000-0000-0000-0000-00000000aa01'),('00000000-0000-0000-0000-00000000bb02');
-- an existing user row with unrelated fields that must survive every sync
insert into public.user_data(user_id,data,updated_at) values ('00000000-0000-0000-0000-00000000aa01',
  '{"other_feature":{"keep":true},"fc":{"cols":[{"id":"c1","name":"Stadt","updated":"2026-12-01T00:00:00Z","cards":[{"id":"k1","de":"Stadt","updated":"2026-12-01T00:00:00Z"}]}]}}','2026-12-01 00:00:00+00');
