import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://csrnzyttbdvbnakjypjn.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNzcm56eXR0YmR2Ym5ha2p5cG4iLCJyb2xlIjoiYW5vbiIsImlhdCI6MTcxNDc0NTkyOSwiZXhwIjoxNzMwMzk3OTI5fQ.sb_publishable_hkv_j2rWsy01Vo4MoQZ2g0_h6F8X'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)