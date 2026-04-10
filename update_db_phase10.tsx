import postgres from 'postgres';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function run() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: 'require' });
  try {
    console.log('Executing Schema Update for Epics & Projects...');
    await sql.unsafe(`
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS repository_url TEXT;
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS tech_stack TEXT[];
      
      CREATE TABLE IF NOT EXISTS epics (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        short_id TEXT UNIQUE NOT NULL,
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'Planning',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'Feature';
      ALTER TABLE tasks ADD COLUMN IF NOT EXISTS epic_id UUID REFERENCES epics(id) ON DELETE SET NULL;
    `);
    console.log('Success! Schema applied.');
  } catch (err: unknown) {
    const error = err as Error;
    console.error('Migration error:', error.message);
  } finally {
    await sql.end();
  }
}
run();
