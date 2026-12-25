-- Cria o acesso. Trocar USUARIO e RESUMO antes de correr, e nunca guardar aqui os verdadeiros.
-- RESUMO é a senha já passada por bcrypt: htpasswd -nbBC 10 '' 'a senha' | cut -c2-
with quem as (
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'USUARIO@controle.invalid', 'RESUMO', '{"provider": "email", "providers": ["email"]}', '{}', now(), now(), '', '', '', '')
  returning id, email
)
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select id, id, jsonb_build_object('sub', id, 'email', email, 'email_verified', true), 'email', now(), now(), now() from quem;

-- Para trocar a senha:
-- update auth.users set encrypted_password = 'RESUMO', updated_at = now() where email = 'USUARIO@controle.invalid';
