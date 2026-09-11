# Groundnut Tool

A Next.js application for managing a groundnut procurement, storage, processing, and B2B trading business.

## Requirements

- [Node.js](https://nodejs.org/) 20 or newer
- Git
- A Neon PostgreSQL database

## Install on a new laptop

1. Sign in to the same GitHub account that owns this project.
2. Clone the repository, then open its folder:

   ```bash
   git clone <repository-url>
   cd Groundnut-Tool
   ```

3. Install the project dependencies:

   ```bash
   npm install
   ```

4. Create a `.env` file in the project root. Do not commit this file to GitHub. Add the values from your existing Neon project and deployment settings:

   ```env
   DATABASE_URL="your-neon-postgresql-connection-string"
   JWT_SECRET="a-long-random-secret"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```

5. Generate the Prisma database client:

   ```bash
   npm run db:generate
   ```

6. Start the app:

   ```bash
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000) in your browser.

Because Neon hosts the database remotely, the existing data will be available after `DATABASE_URL` is configured. Do not run `npm run db:push` on an existing production database unless you are intentionally applying schema changes.

## First-time database setup

Only for a new, empty Neon database:

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

The seed command creates demonstration data. Do not use its default credentials for a production deployment.

## Daily Git workflow

Before starting work on another computer:

```bash
git pull
```

When you want to save and share your changes:

```bash
git add .
git commit -m "Describe your change"
git push
```

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run lint` | Check code quality rules |
| `npm run db:generate` | Regenerate Prisma Client after schema changes |
| `npm run db:push` | Apply Prisma schema changes to the configured database |
| `npm run db:seed` | Add demonstration data to an empty database |

## Security notes

- Never commit `.env`, database credentials, or JWT secrets.
- Keep the Neon connection string and `JWT_SECRET` private.
- Use a unique, long `JWT_SECRET` in every deployed environment.
