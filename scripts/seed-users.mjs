/**
 * Dev-only seed. Recreates the demo accounts the role-select login expects
 * (emails @test.local, password "Test1234!"), plus extra filler users so the
 * /admin/users feature can be tested (search, cursor pagination, soft-remove).
 *
 * Usage:  node scripts/seed-users.mjs
 * Reads NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from .env.local.
 *
 * Creating an auth user triggers handle_new_user() which auto-creates the
 * user_profiles row; we then set flags/avatar and assign active role(s) so the
 * user appears in the Users table (API only lists users with >=1 active role).
 */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

// --- load .env.local manually (no dotenv dependency) ---
const env = {};
for (const line of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n')) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i > 0) env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const PASSWORD = 'Test1234!'; // must match ROLE_PASSWORD in components/role-select-login.tsx

const ROLE = {
  superadmin: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  client: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  exec: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
  manager: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  pm: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
  admin: '77777777-7777-7777-7777-777777777777',
  designer: '10101010-1010-1010-1010-101010101010',
  developer: '30303030-3030-3030-3030-303030303030',
  contributor: '70707070-7070-7070-7070-707070707070',
};

// Canonical demo accounts expected by the role-select login screen
const DEMO = [
  { email: 'superadmin@test.local', name: 'Super Admin', role: ROLE.superadmin, isSuperadmin: true },
  { email: 'exec@test.local', name: 'Emma Executive', role: ROLE.exec },
  { email: 'manager@test.local', name: 'Marcus Manager', role: ROLE.manager },
  { email: 'pm@test.local', name: 'Priya Projects', role: ROLE.pm },
  { email: 'admin@test.local', name: 'Adam Admin', role: ROLE.admin },
  { email: 'designer@test.local', name: 'Dina Designer', role: ROLE.designer },
  { email: 'dev@test.local', name: 'Dan Developer', role: ROLE.developer },
  { email: 'contributor@test.local', name: 'Cora Contributor', role: ROLE.contributor },
  { email: 'client@test.local', name: 'Clara Client', role: ROLE.client, isClient: true },
];

// Extra filler users (so pagination/search have volume). Assignable roles only.
const FILLER_ROLES = [ROLE.exec, ROLE.manager, ROLE.pm, ROLE.designer, ROLE.developer, ROLE.contributor];
const FILLER_NAMES = [
  'Alice Johnson', 'Bob Smith', 'Carla Mendes', 'David Kim', 'Elena Petrova',
  'Farid Hassan', 'Grace Liu', 'Hannah Weber', 'Igor Novak', 'Julia Rossi',
  'Karl Berg', 'Lena Vogel', 'Marco Bianchi', 'Nadia Khan', 'Oscar Lund',
  'Paula Schmidt', 'Rita Santos', 'Sven Larsson', 'Tara Singh', 'Wei Chen',
];

async function createUser({ email, name, role, isSuperadmin = false, isClient = false }) {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error) {
    console.warn(`skip ${email}: ${error.message}`);
    return;
  }
  const userId = data.user.id;

  await supabase
    .from('user_profiles')
    .update({
      image: `https://i.pravatar.cc/150?u=${encodeURIComponent(email)}`,
      is_superadmin: isSuperadmin,
      is_client: isClient,
    })
    .eq('id', userId);

  const { error: roleErr } = await supabase.from('user_roles').insert({ user_id: userId, role_id: role });
  if (roleErr) console.warn(`  role assign failed for ${email}: ${roleErr.message}`);
  console.log(`created ${email}`);
}

// 1) canonical demo accounts
for (const u of DEMO) await createUser(u);

// 2) filler org users
let n = 0;
for (const name of FILLER_NAMES) {
  const email = `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@worklo.test`;
  await createUser({ email, name, role: FILLER_ROLES[n % FILLER_ROLES.length] });
  n += 1;
}

console.log(`\nDone. Demo + filler users created. Login password: ${PASSWORD}`);
console.log('Go to /login and click "SuperAdmin" (superadmin@test.local).');
