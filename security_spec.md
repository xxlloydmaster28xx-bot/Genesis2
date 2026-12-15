# Security Specification — Love Letter Arcade

## Data Invariants
1. `/app_config/global` is publicly readable (`allow get`) so any recipient opening the promposal link receives the developer's latest phrases, QR codes, and links without needing to log in.
2. `/app_config/global` writes are restricted exclusively to verified admin accounts (`isAdmin()`), preventing unauthenticated or unauthorized visitors from altering the promposal.
3. `/arcade_stats/global` enforces strict type, key allowlisting, server timestamp (`request.time`), and strictly-increasing `highScore` (`3120..9999999`) so scores cannot be corrupted or reset downward.
4. Collection `list` queries are disabled across all collections to prevent scraping.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated `write` to `/app_config/global` -> PERMISSION_DENIED.
2. Signed-in non-admin `write` to `/app_config/global` -> PERMISSION_DENIED.
3. Admin `write` with `email_verified == false` -> PERMISSION_DENIED.
4. Admin `write` with extra shadow field `{ isVerified: true }` -> PERMISSION_DENIED (`hasOnly` check).
5. Admin `write` with `updatedBy` spoofed to another UID -> PERMISSION_DENIED.
6. Admin `write` with client-forged `updatedAt` timestamp -> PERMISSION_DENIED.
7. Admin `write` with `finaleExtraMessage` > 5000 chars -> PERMISSION_DENIED.
8. Admin `write` with `finaleLinks` > 10 items -> PERMISSION_DENIED.
9. `list` query on `/app_config` -> PERMISSION_DENIED.
10. `/arcade_stats/global` update attempting to lower `highScore` -> PERMISSION_DENIED.
11. `/arcade_stats/global` write with string `highScore` or negative value -> PERMISSION_DENIED.
12. `write` to `/admins/{uid}` by non-admin -> PERMISSION_DENIED.
13. Admin `write` with `telegramChatId` > 64 chars or `telegramEndpointUrl` > 300 chars -> PERMISSION_DENIED (bot token itself lives strictly in server-side env `TELEGRAM_BOT_TOKEN`, never in Firestore).
