-- Torna um usuário administrador. Troque o e-mail abaixo pelo e-mail da conta
-- que você criou em Authentication > Users, e rode no SQL Editor.
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE email = 'TROQUE-PELO-EMAIL@exemplo.com'
ON CONFLICT DO NOTHING;

-- Confere (deve listar 1 linha por administrador):
SELECT u.email, r.role FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id;
