import postgres from 'postgres';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function seed() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: 'require' });
  try {
    const [project] = await sql`SELECT * FROM projects LIMIT 1`;
    const [user] = await sql`SELECT * FROM users LIMIT 1`;
    if(!project || !user) return;
    
    await sql`UPDATE projects SET repository_url = 'github.com/my-org/auth-engine', tech_stack = ARRAY['Next.js', 'PostgreSQL', 'Tailwind'] WHERE id = ${project.id}`;
    
    await sql`INSERT INTO project_assignments (project_id, user_id, role) VALUES (${project.id}, ${user.id}, 'Lead Engineer') ON CONFLICT DO NOTHING`;
    
    const epicShort = 'EPC-' + Math.random().toString(36).substring(2,6).toUpperCase();
    const [epic] = await sql`INSERT INTO epics (short_id, project_id, title, description, status) VALUES (${epicShort}, ${project.id}, 'Secure Identity Platform', 'Migrate to HTTP-Only tokens and RBAC middlewares.', 'Active') RETURNING *`;
    
    console.log("Seeding complete for:", project.short_id);
  } catch (err: any) {
    console.error(err.message);
  } finally {
    await sql.end();
  }
}
seed();
