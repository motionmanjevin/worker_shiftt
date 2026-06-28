# Email confirmation (default template — no paid custom SMTP)

You do **not** need a paid custom email template. The free Supabase Confirm signup email works.

## URL Configuration (important)

Dashboard → **Authentication** → **URL Configuration**:

| Setting | Value |
|--------|--------|
| **Site URL** | `workershift://auth/callback` |
| **Redirect URLs** | `workershift://**` and `exp://**` |

Avoid `http://localhost:3000` as Site URL — confirmation will open an unreachable page (your account may still be verified).

## Flow

1. Sign up → check email → open the confirmation link **once**
2. Return to the app → **Sign in** with email + password
3. If the link shows “expired”, you already verified — just sign in
