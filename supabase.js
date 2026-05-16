import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://kmkyjrbsllipwbormvbo.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtta3lqcmJzbGxpcHdib3JtdmJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg4Nzk1ODMsImV4cCI6MjA5NDQ1NTU4M30.MgO0Rr9Y7DoZGH7V5jVkX17WPdG11JJod5Jf72WINZs'

export const supabase = createClient(supabaseUrl, supabaseKey)