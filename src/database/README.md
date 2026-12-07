# Database migrations

## Local development

Copy `.env.example` to `.env`, then start PostGIS with `docker compose up -d`.
The local database listens on port 5432 and stores its files in the named
`postgres_data` volume.

Generate and run migrations during development with:

```sh
npm run migration:generate -- src/database/migrations/DescribeChange
npm run migration:run
npm run migration:show
npm run migration:revert
npm run migration:check
```

## Render deployment

Run migrations as a separate deploy step using Render's pre-deploy command
when it is available on the selected plan:

```sh
npm run migration:run:prod
```

If pre-deploy commands are unavailable on the selected plan, set the web
service's start command to:

```sh
npm run migration:run:prod && npm run start:prod
```

Do not enable `migrationsRun: true` in the running application.

Before the first deploy, confirm that PostGIS and pgcrypto are available on the
Render database:

```sql
SELECT name, default_version
FROM pg_available_extensions
WHERE name IN ('postgis', 'pgcrypto');
```

Render's internal database URL can use plaintext, so set `DATABASE_SSL=false`
when using it. Render's external URL requires TLS; use `DATABASE_SSL=true` for
that connection. Prefer the internal URL for a service in the same Render
region.

## First admin

There is deliberately no seed migration. After the first admin signs in once,
grant admin access directly in the database:

```sql
UPDATE users SET is_admin = true WHERE email = '<admin email>';
```

## Future schema changes

Never edit a migration that has been applied anywhere. Change the entities,
then generate and review a new migration.
