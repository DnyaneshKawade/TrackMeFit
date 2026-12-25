# Nightly backups (T-228)

Each night at 03:00 India time, GitHub makes a locked copy of the live database. Copies are kept for 30 days.

## One-time setup (5 minutes)

Do this only while the repository is private. The job does not run while it is public, because anyone signed in to GitHub could download the run files.

1. Make a passphrase of at least 6 random words, for example from a password manager. Write it down somewhere safe, outside GitHub. Without it, no backup can be opened.
2. Open the repository on GitHub. Click **Settings**, then **Secrets and variables**, then **Actions**.
3. Click **New repository secret**. Name: `BACKUP_PASSPHRASE`. Secret: your passphrase. Click **Add secret**.
4. `SUPABASE_DB_URL` is already there from the migrations setup. Nothing else is needed.
5. To test it now: click **Actions**, then **Backup** on the left, then **Run workflow**, then the green **Run workflow** button. After about 2 minutes the run shows a file called **database-backup**.

## Restore a backup

1. Open **Actions**, then **Backup**, then the night you want. Download **database-backup** and unzip it. You get `trackmefit-YYYY-MM-DD.tar.gz.enc`.
2. Open it (on a computer with OpenSSL, such as Git Bash on Windows):

   ```
   openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in trackmefit-YYYY-MM-DD.tar.gz.enc -out backup.tar.gz
   tar -xzf backup.tar.gz
   ```

   It asks for the passphrase. You get `roles.sql`, `schema.sql` and `data.sql`.
3. Load them into a new Supabase project, as in Supabase's guide "Backup and restore using the CLI":

   ```
   psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file schema.sql --command 'SET session_replication_role = replica' --file data.sql --dbname "NEW_DB_URL"
   ```

Photos in Storage are not in this copy.
