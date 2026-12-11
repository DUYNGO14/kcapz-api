import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
    seed: 'npm run db:seed:run',
  },
  datasource: {
    // Prisma CLI uses the session pooler for migrations and introspection.
    url: process.env.DIRECT_URL ?? '',
  },
});
