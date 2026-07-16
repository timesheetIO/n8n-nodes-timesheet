import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import type { TimesheetApiClient } from '../helpers/TimesheetApi';
import type { ProjectResponseData, ExtendedProject } from '../types';

/**
 * Project operation handlers
 */

export async function createProject(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ProjectResponseData> {
  const title = this.getNodeParameter('title', itemIndex) as string;
  const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {});

  // Extract teamId from resourceLocator if present
  const teamIdField = additionalFields.teamId as IDataObject | string | undefined;
  const teamId =
    teamIdField && typeof teamIdField === 'object' ? (teamIdField.value as string) : teamIdField;

  const createData = {
    title,
    description: additionalFields.description as string | undefined,
    color: additionalFields.color as number | undefined,
    teamId,
    taskDefaultBillable: additionalFields.taskDefaultBillable as boolean | undefined,
  };

  const project = await client.getClient().projects.create(createData);
  const extendedProject = project as ExtendedProject;

  return {
    id: project.id,
    title: project.title,
    description: project.description,
    color: project.color,
    archived: project.archived,
    teamId: extendedProject.teamId,
  };
}

export async function getProject(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ProjectResponseData> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;

  const project = await client.getClient().projects.get(projectId);
  const extendedProject = project as ExtendedProject;

  return {
    id: project.id,
    title: project.title,
    description: project.description,
    color: project.color,
    archived: project.archived,
    teamId: extendedProject.teamId,
  };
}

export async function updateProject(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ProjectResponseData> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;
  const updateFields = this.getNodeParameter('updateFields', itemIndex, {});

  const updateData = {
    title: updateFields.title as string | undefined,
    description: updateFields.description as string | undefined,
    color: updateFields.color as number | undefined,
    archived: updateFields.archived as boolean | undefined,
  };

  const project = await client.getClient().projects.update(projectId, updateData);

  return {
    id: project.id,
    title: project.title,
    description: project.description,
    color: project.color,
    archived: project.archived,
  };
}

export async function deleteProject(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<IDataObject> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;

  await client.getClient().projects.delete(projectId);

  return {
    success: true,
    id: projectId,
  };
}

export async function getManyProjects(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ProjectResponseData[]> {
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);
  const filters = this.getNodeParameter('filters', itemIndex, {});

  // Extract teamId from resourceLocator if present
  const teamIdField = filters.teamId as IDataObject | string | undefined;
  const teamId =
    teamIdField && typeof teamIdField === 'object' ? (teamIdField.value as string) : teamIdField;

  const params = {
    teamId,
    status: filters.status as 'all' | 'active' | 'inactive' | undefined,
    sort: filters.sort as
      | 'alpha'
      | 'alphaNum'
      | 'client'
      | 'duration'
      | 'created'
      | 'status'
      | undefined,
    order: filters.order as 'asc' | 'desc' | undefined,
    statistics: true, // Include statistics for duration data
    limit: returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50),
  };

  const page = await client.getClient().projects.list(params);

  const projects: ExtendedProject[] = returnAll ? [] : page.items.slice(0, params.limit);

  if (returnAll) {
    let currentPage = page;
    projects.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      projects.push(...currentPage.items);
    }
  }

  return projects.map(
    (project): ProjectResponseData => ({
      id: project.id,
      title: project.title,
      description: project.description,
      color: project.color,
      archived: project.archived,
      teamId: project.teamId,
    }),
  );
}

/**
 * Project member response data
 */
export interface ProjectMemberResponseData {
  id: string;
  user?: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  displayName?: string;
  role?: string;
  deleted?: boolean;
  created?: number;
  lastUpdate?: number;
}

/**
 * Get many project members with pagination
 */
export async function getManyProjectMembers(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ProjectMemberResponseData[]> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);
  const limit = returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50);

  const page = await client.getClient().projects.listMembers(projectId, { limit });

  const members = returnAll ? [] : page.items.slice(0, limit);

  if (returnAll) {
    let currentPage = page;
    members.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      members.push(...currentPage.items);
    }
  }

  return members.map(mapProjectMember);
}

/**
 * Get a project member by ID
 */
export async function getProjectMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ProjectMemberResponseData> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;

  const member = await client.getClient().projects.getMember(projectId, memberId);

  return mapProjectMember(member);
}

/**
 * Add a member to a project. Requires manager or owner permission.
 */
export async function addProjectMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ProjectMemberResponseData> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;
  const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {});

  const email = additionalFields.email as string | undefined;
  const userId = additionalFields.userId as string | undefined;
  const role = additionalFields.role as string | undefined;

  const createData = {
    email,
    userId,
    permission: role ? { role } : undefined,
  };

  const member = await client.getClient().projects.addMember(projectId, createData);

  return mapProjectMember(member);
}

/**
 * Update a project member's role. Requires manager or owner permission.
 */
export async function updateProjectMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ProjectMemberResponseData> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;
  const updateFields = this.getNodeParameter('updateFields', itemIndex, {});

  const role = updateFields.role as string | undefined;
  const updateData = {
    permission: role ? { role } : undefined,
  };

  const member = await client.getClient().projects.updateMember(projectId, memberId, updateData);

  return mapProjectMember(member);
}

/**
 * Remove a member from a project. Requires manager or owner permission.
 */
export async function removeProjectMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<{ success: boolean; id: string }> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;

  await client.getClient().projects.removeMember(projectId, memberId);

  return {
    success: true,
    id: memberId,
  };
}

interface RawProjectMember {
  id: string;
  user?: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  displayName?: string;
  deleted?: boolean;
  permission?: { role?: string };
  created?: number;
  lastUpdate?: number;
}

function mapProjectMember(member: RawProjectMember): ProjectMemberResponseData {
  return {
    id: member.id,
    user: member.user,
    email: member.email,
    firstname: member.firstname,
    lastname: member.lastname,
    displayName: member.displayName,
    role: member.permission?.role,
    deleted: member.deleted,
    created: member.created,
    lastUpdate: member.lastUpdate,
  };
}

/**
 * Parse a JSON array parameter, rejecting anything that is not an array of objects.
 */
function parseJsonArrayParameter(
  context: IExecuteFunctions,
  raw: string,
  label: string,
  itemIndex: number,
): IDataObject[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new NodeOperationError(context.getNode(), `${label} must be valid JSON`, { itemIndex });
  }
  if (!Array.isArray(parsed)) {
    throw new NodeOperationError(context.getNode(), `${label} must be a JSON array`, {
      itemIndex,
    });
  }
  return parsed as IDataObject[];
}

/**
 * Replace the full member registration list of a project.
 * Requires manager or owner permission.
 */
export async function updateProjectMembers(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<IDataObject> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;
  const registrationsJson = this.getNodeParameter('registrationsJson', itemIndex) as string;

  const registrations = parseJsonArrayParameter(
    this,
    registrationsJson,
    'Registrations (JSON)',
    itemIndex,
  );

  await client.getClient().projects.updateMembers(projectId, registrations);

  return { success: true, id: projectId, count: registrations.length };
}

/**
 * Add multiple members to a project in one request.
 * Requires manager or owner permission.
 */
export async function batchAddProjectMembers(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<IDataObject> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;
  const membersJson = this.getNodeParameter('membersJson', itemIndex) as string;

  const members = parseJsonArrayParameter(this, membersJson, 'Members (JSON)', itemIndex);

  await client.getClient().projects.batchAddMembers(projectId, members);

  return { success: true, id: projectId, count: members.length };
}

/**
 * Remove multiple members from a project in one request.
 * Requires manager or owner permission.
 */
export async function batchRemoveProjectMembers(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<IDataObject> {
  const projectId = this.getNodeParameter('projectId', itemIndex) as string;
  const memberIdsRaw = this.getNodeParameter('memberIds', itemIndex) as string;

  const memberIds = memberIdsRaw
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  if (memberIds.length === 0) {
    throw new NodeOperationError(this.getNode(), 'Member IDs must contain at least one ID', {
      itemIndex,
    });
  }

  await client.getClient().projects.batchRemoveMembers(projectId, memberIds);

  return { success: true, id: projectId, count: memberIds.length };
}
