const { NextResponse } = require('next/server');
const { createAdminSupabaseClient } = require('@/lib/supabase-server');
const { requireAuthAndPermission, handleGuardError } = require('@/lib/server-guards');
const { Permission } = require('@/lib/permissions');
const { logger } = require('@/lib/debug-logger');

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

async function GET(request) {
  try {
    // Guard first: authenticate the caller and verify they may manage users.
    await requireAuthAndPermission(Permission.MANAGE_USERS, {}, request);

    // Then use the service-role client for the actual read. user_profiles RLS only
    // allows read_own; listing the whole org is a privileged, already-authorized op
    // (same pattern as the existing /api/roles route).
    const supabase = createAdminSupabaseClient();
    if (!supabase) {
      logger.error('Supabase not configured', { action: 'getUsers' });
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const cursor = searchParams.get('cursor'); // ISO created_at of last row seen
    const limitParam = parseInt(searchParams.get('limit'), 10);
    const limit = Math.min(
      Number.isFinite(limitParam) && limitParam > 0 ? limitParam : DEFAULT_PAGE_SIZE,
      MAX_PAGE_SIZE,
    );

    let query = supabase
      .from('user_profiles')
      .select(
        `
        id,
        name,
        email,
        image,
        created_at,
        user_roles!user_id(
          id,
          removed_at,
          roles!role_id ( id, name )
        )
      `,
      )
      .order('created_at', { ascending: false }) // keyset: newest first
      .limit(limit + 1); // +1 to detect a next page

    if (search) {
      // sanitize: commas/parens/% would break PostgREST .or() filter syntax
      const safe = search.replace(/[,()%]/g, ' ').trim();
      if (safe) query = query.or(`name.ilike.%${safe}%,email.ilike.%${safe}%`);
    }

    if (cursor) {
      query = query.lt('created_at', cursor); // rows strictly older than cursor
    }

    const { data, error } = await query;
    if (error) {
      logger.error('Error fetching users', { action: 'getUsers' }, error);
      return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
    }

    const rows = data || [];
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;

    // keep only ACTIVE roles; expose only users who still have >=1 active role
    const users = pageRows
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        image: u.image,
        created_at: u.created_at,
        roles: (u.user_roles || [])
          .filter((ur) => ur.removed_at === null && ur.roles)
          .map((ur) => ({ id: ur.roles.id, name: ur.roles.name })),
      }))
      .filter((u) => u.roles.length > 0);

    const nextCursor = hasMore ? pageRows[pageRows.length - 1].created_at : null;

    return NextResponse.json({ users, nextCursor, hasMore });
  } catch (error) {
    return handleGuardError(error);
  }
}

exports.GET = GET;
