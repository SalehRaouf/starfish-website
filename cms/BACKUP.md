# Backup and restore

The CMS's Export content backup button exports content JSON only. It does not back up uploaded files, user passwords, enquiries or history.

For a complete independent-CMS backup:

1. Pause the application process so no content/media changes occur during backup.
2. Use the same DATA_DIR environment setting and run:

       node server/backup.mjs /private/backups/starfish-2026-11-06

   Choose a new directory outside DATA_DIR. The backup includes SQLite data and uploaded media. It contains password hashes and customer information; keep it private, encrypted at rest where possible, and access-controlled. Do not email it or upload it into the website Media library.
3. Restart the application. Keep backups outside the application/release directory and copy them to protected off-server storage. Set a retention schedule and test restoring regularly.

To restore, stop the server, preserve the current DATA_DIR as a rollback copy, and copy the backup's cms.sqlite and media directory into an empty DATA_DIR. Ensure the application user has access. Never restore over an active SQLite connection or combine an old database with unrelated live media. Start the server and verify accounts, published content, uploads and enquiry records. Remove restored sessions/invitations before reopening access if the backup may contain valid old authentication material; a server administrator can clear those two tables offline.

Retain the code package, environment configuration separately in secret storage, and the matching data backup. Replacing code must never delete DATA_DIR. The initial ZIP contains no production database, default password, session token, reset token or API key.
