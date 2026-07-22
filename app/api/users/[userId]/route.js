const { NextResponse } = require('next/server');
const { createAdminSupabaseClient } = require('@/lib/supabase-server');
const { requireAuthAndPermission, handleGuardError } = require('@/lib/server-guards');
const { Permission } = require('@/lib/permissions');
const { logger } = require('@/lib/debug-logger');

// Soft-remove a user from the organization:
// set removed_at on all currently-active role assignments. Profile is NOT deleted.
async function DELETE(request, { params }) {
  try {
    await requireAuthAndPermission(Permission.MANAGE_USER_ROLES, {}, request);

    const { userId } = await params; // Next.js 15: params is async
    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    // Service-role client: user_roles is RLS-locked to service_role only, and the
    // caller was already authorized above via requireAuthAndPermission.
    const supabase = createAdminSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
    }

    const { data, error } = await supabase
      .from('user_roles')
      .update({ removed_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('removed_at', null) // only active rows
      .select('id');

    if (error) {
      logger.error('Error removing user', { action: 'removeUser', userId }, error);
      return NextResponse.json({ error: 'Failed to remove user' }, { status: 500 });
    }

    return NextResponse.json({ success: true, removedRoleCount: (data || []).length });
  } catch (error) {
    return handleGuardError(error);
  }
}

exports.DELETE = DELETE;
