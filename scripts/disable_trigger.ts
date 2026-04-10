import postgres from 'postgres';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const sql = postgres(process.env.DIRECT_URL!);

async function run() {
  console.log('🚮 Disabling on_auth_user_created trigger...');
  try {
    await sql`DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users`;
    console.log('✅ Trigger removed successfully.');
  } catch (err: any) {
    console.error('❌ Failed to remove trigger:', err.message);
  } finally {
    process.exit(0);
  }
}

run();
