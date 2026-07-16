import type { IExecuteFunctions } from 'n8n-workflow';
import type { TimesheetApiClient } from '../helpers/TimesheetApi';

/**
 * Team response data
 */
export interface TeamResponseData {
  id: string;
  name?: string;
  description?: string;
  color?: number;
  projects?: number;
  members?: number;
  created?: number;
  lastUpdate?: number;
}

/**
 * Create a new team
 */
export async function createTeam(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TeamResponseData> {
  const name = this.getNodeParameter('name', itemIndex) as string;
  const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {});

  const createData = {
    name,
    description: additionalFields.description as string | undefined,
    color: additionalFields.color as number | undefined,
  };

  const team = await client.getClient().teams.create(createData);

  return mapTeam(team);
}

/**
 * Get a team by ID
 */
export async function getTeam(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TeamResponseData> {
  const teamId = this.getNodeParameter('teamId', itemIndex) as string;

  const team = await client.getClient().teams.get(teamId);

  return mapTeam(team);
}

/**
 * Update a team
 */
export async function updateTeam(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TeamResponseData> {
  const teamId = this.getNodeParameter('teamId', itemIndex) as string;
  const updateFields = this.getNodeParameter('updateFields', itemIndex, {});

  const updateData = {
    name: updateFields.name as string | undefined,
    description: updateFields.description as string | undefined,
    color: updateFields.color as number | undefined,
  };

  const team = await client.getClient().teams.update(teamId, updateData);

  return mapTeam(team);
}

/**
 * Delete a team
 */
export async function deleteTeam(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<{ success: boolean; id: string }> {
  const teamId = this.getNodeParameter('teamId', itemIndex) as string;

  await client.getClient().teams.delete(teamId);

  return {
    success: true,
    id: teamId,
  };
}

/**
 * Get many teams with optional filters and pagination
 */
export async function getManyTeams(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TeamResponseData[]> {
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);
  const filters = this.getNodeParameter('filters', itemIndex, {});

  const params = {
    sort: filters.sort as 'alpha' | 'permission' | 'created' | undefined,
    order: filters.order as 'asc' | 'desc' | undefined,
    limit: returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50),
  };

  const page = await client.getClient().teams.search(params);

  const teams = returnAll ? [] : page.items.slice(0, params.limit);

  if (returnAll) {
    let currentPage = page;
    teams.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      teams.push(...currentPage.items);
    }
  }

  return teams.map(mapTeam);
}

interface RawTeam {
  id: string;
  name?: string;
  description?: string;
  color?: number;
  projects?: number;
  members?: number;
  created?: number;
  lastUpdate?: number;
}

function mapTeam(team: RawTeam): TeamResponseData {
  return {
    id: team.id,
    name: team.name,
    description: team.description,
    color: team.color,
    projects: team.projects,
    members: team.members,
    created: team.created,
    lastUpdate: team.lastUpdate,
  };
}

/**
 * Team member response data
 */
export interface TeamMemberResponseData {
  id: string;
  user?: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  displayName?: string;
  employeeId?: string;
  role?: string;
  invited?: boolean;
  deleted?: boolean;
  autoJoinProjects?: boolean;
  created?: number;
  lastUpdate?: number;
}

/**
 * Get many team members with pagination
 */
export async function getManyTeamMembers(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TeamMemberResponseData[]> {
  const teamId = this.getNodeParameter('teamId', itemIndex) as string;
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);
  const limit = returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50);

  const page = await client.getClient().teams.listMembers(teamId, { limit });

  const members = returnAll ? [] : page.items.slice(0, limit);

  if (returnAll) {
    let currentPage = page;
    members.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      members.push(...currentPage.items);
    }
  }

  return members.map(mapTeamMember);
}

/**
 * Get a team member by ID
 */
export async function getTeamMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TeamMemberResponseData> {
  const teamId = this.getNodeParameter('teamId', itemIndex) as string;
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;

  const member = await client.getClient().teams.getMember(teamId, memberId);

  return mapTeamMember(member);
}

/**
 * Add (invite) a member to a team. Requires manager or owner permission.
 */
export async function addTeamMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TeamMemberResponseData> {
  const teamId = this.getNodeParameter('teamId', itemIndex) as string;
  const email = this.getNodeParameter('email', itemIndex) as string;
  const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {});

  const role = additionalFields.role as string | undefined;
  const createData = {
    email,
    firstname: additionalFields.firstname as string | undefined,
    lastname: additionalFields.lastname as string | undefined,
    employeeId: additionalFields.employeeId as string | undefined,
    permission: role ? { role } : undefined,
  };

  const member = await client.getClient().teams.addMember(teamId, createData);

  return mapTeamMember(member);
}

/**
 * Update a team member. Requires manager or owner permission.
 */
export async function updateTeamMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TeamMemberResponseData> {
  const teamId = this.getNodeParameter('teamId', itemIndex) as string;
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;
  const updateFields = this.getNodeParameter('updateFields', itemIndex, {});

  const role = updateFields.role as string | undefined;
  const updateData = {
    firstname: updateFields.firstname as string | undefined,
    lastname: updateFields.lastname as string | undefined,
    employeeId: updateFields.employeeId as string | undefined,
    activate: updateFields.activate as boolean | undefined,
    autoJoinProjects: updateFields.autoJoinProjects as boolean | undefined,
    permission: role ? { role } : undefined,
  };

  const member = await client.getClient().teams.updateMember(teamId, memberId, updateData);

  return mapTeamMember(member);
}

/**
 * Remove a member from a team. Requires manager or owner permission.
 */
export async function removeTeamMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<{ success: boolean; id: string }> {
  const teamId = this.getNodeParameter('teamId', itemIndex) as string;
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;

  await client.getClient().teams.removeMember(teamId, memberId);

  return {
    success: true,
    id: memberId,
  };
}

/**
 * Permanently remove an invited (not yet activated) team member.
 * Requires manager or owner permission.
 */
export async function removeInvitedTeamMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<{ success: boolean; id: string }> {
  const teamId = this.getNodeParameter('teamId', itemIndex) as string;
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;

  await client.getClient().teams.removeInvitedMember(teamId, memberId);

  return {
    success: true,
    id: memberId,
  };
}

interface RawTeamMember {
  id: string;
  user?: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  displayName?: string;
  employeeId?: string;
  invited?: boolean;
  deleted?: boolean;
  autoJoinProjects?: boolean;
  permission?: { role?: string };
  created?: number;
  lastUpdate?: number;
}

function mapTeamMember(member: RawTeamMember): TeamMemberResponseData {
  return {
    id: member.id,
    user: member.user,
    email: member.email,
    firstname: member.firstname,
    lastname: member.lastname,
    displayName: member.displayName,
    employeeId: member.employeeId,
    role: member.permission?.role,
    invited: member.invited,
    deleted: member.deleted,
    autoJoinProjects: member.autoJoinProjects,
    created: member.created,
    lastUpdate: member.lastUpdate,
  };
}

/**
 * Colleague / member status response data
 */
export interface ColleagueResponseData {
  uid: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  displayName?: string;
  employeeId?: string;
  initials?: string;
  deleted?: boolean;
}

/**
 * Get colleagues across all teams
 */
export async function getColleagues(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ColleagueResponseData[]> {
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);
  const limit = returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50);

  const page = await client.getClient().teams.getColleagues({ limit });

  const colleagues = returnAll ? [] : page.items.slice(0, limit);

  if (returnAll) {
    let currentPage = page;
    colleagues.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      colleagues.push(...currentPage.items);
    }
  }

  return colleagues.map(mapColleague);
}

/**
 * Get member activity status, filtered by organization, team, or project
 */
export async function getMemberStatus(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ColleagueResponseData[]> {
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);
  const filters = this.getNodeParameter('filters', itemIndex, {});
  const limit = returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50);

  const params = {
    organizationId: filters.organizationId as string | undefined,
    teamId: filters.teamId as string | undefined,
    projectId: filters.projectId as string | undefined,
    status: filters.status as string | undefined,
    limit,
  };

  const page = await client.getClient().teams.getMemberStatus(params);

  const members = returnAll ? [] : page.items.slice(0, limit);

  if (returnAll) {
    let currentPage = page;
    members.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      members.push(...currentPage.items);
    }
  }

  return members.map(mapColleague);
}

interface RawColleague {
  uid: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  displayName?: string;
  employeeId?: string;
  initials?: string;
  deleted?: boolean;
}

function mapColleague(member: RawColleague): ColleagueResponseData {
  return {
    uid: member.uid,
    email: member.email,
    firstname: member.firstname,
    lastname: member.lastname,
    displayName: member.displayName,
    employeeId: member.employeeId,
    initials: member.initials,
    deleted: member.deleted,
  };
}
