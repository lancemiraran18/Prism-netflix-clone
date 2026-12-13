# Prism
1. Supabase: new project, run `supabase.sql` in SQL Editor.
2. Auth > Providers: enable Email, Google (needs Google Cloud OAuth client), Phone (needs SMS provider such as Twilio).
3. Copy `.env.example` to `.env.local`, fill URL + anon key. `npm install && npm run dev`
4. GitHub: `git init && git add . && git commit -m init`, then push to a new repo.
5. Vercel: import repo, add both env vars, deploy.
6. Supabase Auth > URL Configuration: set Site URL to your Vercel URL; add http://localhost:5173 to redirect URLs.
7. In `index.html` replace YOUR-APP in og:image.
8. Make yourself admin (sign up first):
   `update profiles set is_admin=true where id=(select id from auth.users where email='you@example.com');`
