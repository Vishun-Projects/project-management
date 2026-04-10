import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function verify() {
  console.log('--- Auth SignUp Verification (No Trigger) ---');
  const email = `tester_${Date.now()}@gmail.com`;
  const password = 'Password123!';
  
  console.log(`Testing SignUp for: ${email}`);
  const { data, error } = await supabase.auth.signUp({ 
    email, 
    password,
    options: { data: { full_name: 'Vishnu Vishwakarma' } }
  });
  
  if (error) {
    console.error('❌ SignUp Failed:', error.message, `(Status: ${error.status})`);
  } else {
    console.log('✅ SignUp Successful! User ID:', data.user?.id);
  }
  process.exit(0);
}

verify();
