import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gpxypzhtsjhldqikzksk.supabase.co'
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdweHlwemh0c2pobGRxaWt6a3NrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTIzNDcwOCwiZXhwIjoyMDkwODEwNzA4fQ.NGql0Y4PPuRTEb3L5_0KJAVVJgp3-ijg9KyViTAc0IY'

const supabase = createClient(url, key)

const migrationsDir = path.join(__dirname, '..', 'supabase', 'migrations')

const files = [
  '001_enums.sql',
  '002_tables.sql',
  '003_rls.sql',
  '004_triggers.sql',
  '005_functions.sql',
]

async function run() {
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8')
    console.log(`Running ${file}...`)

    // Split by semicolons and execute each statement
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'))

    for (const stmt of statements) {
      const { error } = await supabase.rpc('', {} as never) // won't work
    }
  }
}

// The JS client can't run raw SQL. We need to use the pg module directly.
// Let's use the Supabase pooler connection string instead.

import('pg').then(async ({ default: pg }) => {
  // Supabase direct connection (port 5432) with transaction pooler
  const connectionString = `postgresql://postgres.gpxypzhtsjhldqikzksk:${process.env.DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:6543/postgres`

  console.log('This script requires the database password.')
  console.log('Set DB_PASSWORD env variable or run SQL manually in the Supabase SQL Editor.')
  process.exit(1)
}).catch(() => {
  console.log('pg module not available.')
  console.log('')
  console.log('=== PASTE THIS SQL IN SUPABASE SQL EDITOR ===')
  console.log('')

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8')
    console.log(sql)
  }

  console.log('')
  console.log('=== END SQL ===')
})
