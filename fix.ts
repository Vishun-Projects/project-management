import postgres from 'postgres';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function fix() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: 'require' });
  try {
    await sql`GRANT ALL ON TABLE epics TO anon, authenticated, service_role;`;
    console.log('Granted epics perms');
    
    // We already inserted into epics without the correct assignments rendering, 
    // let's ensure the user assignment is there. 
    const [p] = await sql`SELECT * FROM projects WHERE short_id = 'PRJ-MNPUNMQV' LIMIT 1`;
    const [u] = await sql`SELECT * FROM users LIMIT 1`;
    
    if (p && u) {
      await sql`INSERT INTO project_assignments(project_id, user_id, role) VALUES (${p.id}, ${u.id}, 'Lead Engineer') 
          ON CONFLICT (project_id, user_id) DO UPDATE SET role = EXCLUDED.role;`;
      console.log('Upserted assignment for PRJ-MNPUNMQV');
    }
  } catch (err: any) {
    console.error(err.message);
  } finally {
    await sql.end();
  }
}

fix();
