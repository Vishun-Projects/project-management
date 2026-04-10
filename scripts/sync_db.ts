import postgres from 'postgres'
import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: '.env.local' })

// Use DIRECT_URL for schema changes as PgBouncer (6543) can be restrictive or fail with tenant issues
const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL
const sql = postgres(connectionString!)

async function sync() {
  console.log('🚀 Starting Database Synchronization...')
  console.log(`🔗 Connecting to: ${connectionString?.split('@')[1]}`)
  
  try {
    const schemaPath = path.join(process.cwd(), 'supabase_schema.sql')
    const schemaSql = fs.readFileSync(schemaPath, 'utf8')
    
    console.log('📄 Reading schema from supabase_schema.sql...')
    
    // Execute the SQL
    await sql.unsafe(schemaSql)
    
    console.log('✅ Database Schema Synchronized Successfully!')
  } catch (error) {
    console.error('❌ Error during database sync:', error)
  } finally {
    await sql.end()
  }
}

sync()
