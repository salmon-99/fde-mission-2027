# Release setup

This update extends the [Learning Hub installation](LEARNING_HUB.md). The public site and Supabase deploy separately. No messages are sent by the source update. Use a test project and test accounts before enabling real notifications.

## 1. Confirm authentication

Back up your project. Install the existing migrations in their documented order, including admin-dashboard.sql, placement-plus.sql, study-collaboration.sql and launch.sql. These sign-in checks require the following functions. If a result is null, resolve the missing prerequisite before using the release.

```sql
select to_regprocedure('public.get_my_account_access()'),
       to_regprocedure('public.launch_need_mfa()'),
       to_regprocedure('public.fde_session_ready()'),
       to_regprocedure('public.launch_usage()'),
       to_regclass('public.student_broadcasts');
```

In Supabase Authentication configure email delivery, password recovery and authenticator app support. Allow these redirect URLs under URL Configuration.

- https://salmon-99.github.io/fde-mission-2027/
- https://salmon-99.github.io/fde-mission-2027/index.html

Test Forgot password, the new password confirmation, session reload, MFA and sign-out. Enroll your administrator under Account Security. Verify access using a second authorized administrator before enforcing MFA. Open Admin → Operations center → Sign-in policy, then enable the authenticator requirement and save. This setting affects all accounts. Session Manager lets the account owner revoke other refresh sessions. Already issued access tokens can remain valid until expiry. The site blocks access if it cannot verify the session policy.

## 2. Configure optional notifications

1. Run [delivery.sql](supabase/delivery.sql) once in Supabase SQL Editor. The migration adds opt-in preferences, browser subscriptions, queue processing functions and monitoring. It does not enable notifications for existing users.
2. Run [production-checks.sql](supabase/production-checks.sql) and [worker-vault.sql](supabase/worker-vault.sql) after the database prerequisites. Keep the existing Vault entry named fde_delivery_secret. Only if missing, generate a new random secret locally and store it in Vault. Never share it in chat or commit it to the repository.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

3. Browser push uses a key pair generated on the first authenticated worker run and stored in Vault as fde_push_pair. This requires an empty device registry for first-time initialization. Existing deployments using explicit VAPID secrets must keep all three values. Changing keys can invalidate device subscriptions. For email, set the two email credentials in Supabase Edge Function Secrets. The default push contact is the portal URL.

| Secret | Value |
|---|---|
| VAPID_PUBLIC_KEY | Optional existing public key override |
| VAPID_PRIVATE_KEY | Matching private key override |
| VAPID_SUBJECT | Matching valid mailto or HTTPS contact |
| RESEND_API_KEY | Restricted sending key for Resend |
| CAMPUS_FROM_EMAIL | Sender address on a verified Resend domain |

4. From the extracted source directory, run the following commands.

```sh
npx supabase login
npx supabase link --project-ref sxppqyjqdypxecnllqlb
npx supabase functions deploy notify --no-verify-jwt
```

The public configuration response exposes two readiness flags and the public VAPID key only. Dispatch requires a matching fde_delivery_secret in Vault. The worker uses the Edge Function service role internally. Configuration flags indicate credentials are present, without proving the providers accept them.

5. Enable Cron, pg_net and Vault in Supabase. In Vault create a secret named **fde_delivery_secret** only if it is missing. Verify the project URL in [delivery-cron.sql](supabase/delivery-cron.sql) before running that script. It schedules the worker once a minute. Do not paste secrets into SQL history.

6. On your test account open Account and Alerts and enable a channel. Push requires HTTPS, browser support and permission. On iOS the installed home-screen app may be necessary. Disable push before leaving a shared device. Email goes to a confirmed account address. The notification contains a generic link, without student details. A delivery already in progress may finish after opting out.

Only new entries in student_broadcasts produce alerts. Examples include scheduled announcements, study reminders and placement updates. Older notices and the separate admin announcements feed are not replayed. Each minute processes up to eight deliveries with a maximum of four attempts per item. Jobs expire after 24 hours and old queue rows are cleaned up after 30 days. Admin → Operations center displays aggregate delivery outcomes for seven days. Sent means the provider accepted the request. Test actual receipt on a consenting test account. The supported endpoint list covers FCM, Mozilla, Apple and Windows push hosts.

```sql
select jobname,active,schedule from cron.job where jobname='fde-alerts';
select state,count(*) from public.delivery_queue group by state;
```

To stop automated dispatch, disable fde-alerts in Cron. Clear pending test messages before re-enabling delivery if necessary.

## 3. Student and administrator checks

- Dashboard → Today’s plan combines outstanding goals, recent mock results, daily challenges and interview practice.
- AI Settings lists local Ollama models and centralizes response style. See [Ollama setup](LOCAL_AI_SETUP.md). Usage logs keep up to 200 metadata entries per account on the current browser. Token counts depend on model responses. The log excludes prompts and responses. Optional saved chat history uses a separate account-specific browser key. Legacy shared chat history is not imported.
- Operations center links to approval queues, MFA policy, login devices, announcements, audit, feature controls and monitoring. Database sizes use launch_usage. Error reporting uses site_errors and records only a short code and page name.
- Ctrl+K or Command+K focuses search. Tab exposes Skip to content. Alt+Up or Alt+Down moves a focused admin heading. Escape dismisses mobile navigation.
- Static learning resources and styles use service-worker caching. Account pages, API responses and personal materials are excluded. Pages load on demand. Reconnection retries failed view loading without replaying form submissions.

## Final deployment checks

Apply the existing [Career Studio prerequisites](STUDIO.md) first. Run [production-checks.sql](supabase/production-checks.sql) once as project owner and redeploy the updated notification worker from the linked repository directory.

```sh
npx supabase functions deploy notify --no-verify-jwt
```

The worker authenticates scheduled requests using the delivery secret. Its public settings request only reports available channels and the public VAPID key. Keep the secret in Vault. The worker compares a fingerprint through a service-only database function. No secret is returned by the status panel.

1. Open Admin → Operations center → Refresh checks. Look for the expected tables, row security, scheduled jobs and Realtime publication. The release check runs with the signed-in admin session. Running it from an owner SQL session with no user identity is intentionally blocked.
2. After the next minute, confirm the notification worker has a recent timestamp. A stale timestamp can indicate a missing schedule, mismatched secret, deployment error or failed queue call. Check Edge Function logs and Cron history. The check records no recipient or content. A successful heartbeat is possible with an empty queue.
3. For a real delivery test, use a consenting test account with a confirmed email address and a supported browser subscribed to push. Target only that account. Verify the actual inbox and browser separately from the provider response. A queue state of sent indicates provider acceptance.
4. In AI Settings select an installed model, save, then click Test saved AI model. The test sends only a fixed short prompt to Ollama on that browser's computer, and records timing and token counts locally. A missing saved model triggers an error. Choose Automatic to allow the first available model.
5. Verify student, admin and recruiter sign-in with separate role-appropriate test accounts, refresh each session, sign out and check protected page access. Verify permissions before using a real placement drive.
