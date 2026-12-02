-- Depois de criar o utilizador em Authentication > Users > Add user (com "Auto Confirm User"),
-- trocar o email abaixo e executar no SQL Editor:
insert into public.admins (user_id)
select id from auth.users where lower(email) = lower('EMAIL_DO_MARCO@exemplo.pt')
on conflict do nothing;
