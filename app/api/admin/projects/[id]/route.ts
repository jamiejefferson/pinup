import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import {
  getProjectById,
  updateProject,
  deleteProject,
  isProjectOwner,
} from '@/lib/projects-db';
import { deleteProjectComments } from '@/lib/comments';
import { deleteProjectFiles } from '@/lib/uploads';
import { logAdminActivity } from '@/lib/admins';

interface UpdateProjectRequest {
  name?: unknown;
  clientPassword?: unknown;
  showClientToolbar?: unknown;
}

/**
 * GET /api/admin/projects/[id] - Get a specific project
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;
    const project = await getProjectById(projectId);

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Check ownership (super admins can access any project)
    if (!session.isSuperAdmin && project.ownerId !== session.adminId) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    return NextResponse.json({ project });
  } catch (error) {
    console.error('Error fetching project:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/projects/[id] - Update a project
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;

    // Check ownership (super admins can update any project)
    if (!session.isSuperAdmin) {
      const isOwner = await isProjectOwner(projectId, session.adminId);
      if (!isOwner) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 });
      }
    }

    const body: UpdateProjectRequest = await request.json();

    // Only accept the fields we know, with the right types
    const updates: { name?: string; clientPassword?: string; showClientToolbar?: boolean } = {};

    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 200) {
        return NextResponse.json({ error: 'Project name must be 1 to 200 characters' }, { status: 400 });
      }
      updates.name = body.name;
    }

    if (body.clientPassword !== undefined) {
      if (typeof body.clientPassword !== 'string' || body.clientPassword.length < 4 || body.clientPassword.length > 200) {
        return NextResponse.json(
          { error: 'Client password must be at least 4 characters' },
          { status: 400 }
        );
      }
      updates.clientPassword = body.clientPassword;
    }

    if (body.showClientToolbar !== undefined) {
      if (typeof body.showClientToolbar !== 'boolean') {
        return NextResponse.json({ error: 'showClientToolbar must be true or false' }, { status: 400 });
      }
      updates.showClientToolbar = body.showClientToolbar;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    }

    const project = await updateProject(projectId, updates);

    // Log the activity
    await logAdminActivity(session.adminId, 'update_project', {
      projectId: project.id,
      updates: Object.keys(updates),
    });

    return NextResponse.json({ success: true, project });
  } catch (error) {
    console.error('Error updating project:', error);
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/projects/[id] - Delete a project
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;

    // Get project to verify it exists and check ownership
    const project = await getProjectById(projectId);
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Check ownership (super admins can delete any project)
    if (!session.isSuperAdmin && project.ownerId !== session.adminId) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // 1. Delete all comments for this project
    let deletedComments = 0;
    try {
      deletedComments = await deleteProjectComments(projectId);
    } catch (error) {
      console.error('Failed to delete comments:', error);
      // Continue with deletion even if comments fail
    }

    // 2. Delete prototype files from Supabase Storage
    try {
      await deleteProjectFiles(projectId);
    } catch (error) {
      console.error('Failed to delete prototype files:', error);
      // Continue with deletion even if files fail
    }

    // 3. Delete from database
    await deleteProject(projectId);

    // Log the activity
    await logAdminActivity(session.adminId, 'delete_project', {
      projectId,
      projectName: project.name,
      deletedComments,
    });

    return NextResponse.json({
      success: true,
      deletedComments,
    });
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json(
      { error: 'Failed to delete project' },
      { status: 500 }
    );
  }
}
