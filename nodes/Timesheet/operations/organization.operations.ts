import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import type { TimesheetApiClient } from '../helpers/TimesheetApi';

/**
 * Organization response data
 */
export interface OrganizationResponseData {
  id: string;
  name?: string;
  description?: string;
  color?: number;
  aiChatEnabled?: boolean;
  created?: number;
  lastUpdate?: number;
}

/**
 * Extract an ID from a resourceLocator value (object) or a plain string.
 */
function extractId(field: IDataObject | string | undefined): string {
  return field && typeof field === 'object' ? (field.value as string) : (field as string);
}

/**
 * Get an organization by ID
 */
export async function getOrganization(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<OrganizationResponseData> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );

  const organization = await client.getClient().organizations.get(organizationId);

  return mapOrganization(organization);
}

/**
 * Update an organization
 */
export async function updateOrganization(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<OrganizationResponseData> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const updateFields = this.getNodeParameter('updateFields', itemIndex, {});

  const updateData = {
    name: updateFields.name as string | undefined,
    description: updateFields.description as string | undefined,
    color: updateFields.color as number | undefined,
    aiChatEnabled: updateFields.aiChatEnabled as boolean | undefined,
  };

  const organization = await client.getClient().organizations.update(organizationId, updateData);

  return mapOrganization(organization);
}

/**
 * Get many organizations with pagination
 */
export async function getManyOrganizations(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<OrganizationResponseData[]> {
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);

  const params = {
    limit: returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50),
  };

  const page = await client.getClient().organizations.search(params);

  const organizations = returnAll ? [] : page.items.slice(0, params.limit);

  if (returnAll) {
    let currentPage = page;
    organizations.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      organizations.push(...currentPage.items);
    }
  }

  return organizations.map(mapOrganization);
}

interface RawOrganization {
  id: string;
  name?: string;
  description?: string;
  color?: number;
  aiChatEnabled?: boolean;
  created?: number;
  lastUpdate?: number;
}

function mapOrganization(organization: RawOrganization): OrganizationResponseData {
  return {
    id: organization.id,
    name: organization.name,
    description: organization.description,
    color: organization.color,
    aiChatEnabled: organization.aiChatEnabled,
    created: organization.created,
    lastUpdate: organization.lastUpdate,
  };
}

/**
 * Organization member response data
 */
export interface OrganizationMemberResponseData {
  id: string;
  user?: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  displayName?: string;
  invited?: boolean;
  deleted?: boolean;
  invoicing?: boolean;
  billing?: boolean;
  admin?: boolean;
  hasActiveContract?: boolean;
  created?: number;
  lastUpdate?: number;
}

/**
 * Get many organization members with pagination
 */
export async function getManyOrganizationMembers(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<OrganizationMemberResponseData[]> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);
  const limit = returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50);

  const page = await client.getClient().organizations.listMembers(organizationId, { limit });

  const members = returnAll ? [] : page.items.slice(0, limit);

  if (returnAll) {
    let currentPage = page;
    members.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      members.push(...currentPage.items);
    }
  }

  return members.map(mapOrganizationMember);
}

/**
 * Get an organization member by permission ID
 */
export async function getOrganizationMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<OrganizationMemberResponseData> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;

  const member = await client.getClient().organizations.getMember(organizationId, memberId);

  return mapOrganizationMember(member);
}

/**
 * Add (invite) a member to an organization. Requires admin permission.
 */
export async function addOrganizationMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<OrganizationMemberResponseData> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const email = this.getNodeParameter('email', itemIndex) as string;
  const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {});

  const createData = {
    email,
    firstname: additionalFields.firstname as string | undefined,
    lastname: additionalFields.lastname as string | undefined,
    invoicing: additionalFields.invoicing as boolean | undefined,
    billing: additionalFields.billing as boolean | undefined,
    admin: additionalFields.admin as boolean | undefined,
  };

  const member = await client.getClient().organizations.addMember(organizationId, createData);

  return mapOrganizationMember(member);
}

/**
 * Update an organization member's permissions. Requires admin permission.
 */
export async function updateOrganizationMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<OrganizationMemberResponseData> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;
  const updateFields = this.getNodeParameter('updateFields', itemIndex, {});

  const updateData = {
    invoicing: updateFields.invoicing as boolean | undefined,
    billing: updateFields.billing as boolean | undefined,
    admin: updateFields.admin as boolean | undefined,
  };

  const member = await client
    .getClient()
    .organizations.updateMember(organizationId, memberId, updateData);

  return mapOrganizationMember(member);
}

/**
 * Remove a member from an organization. Requires admin permission.
 */
export async function removeOrganizationMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<{ success: boolean; id: string }> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;

  await client.getClient().organizations.removeMember(organizationId, memberId);

  return {
    success: true,
    id: memberId,
  };
}

/**
 * Permanently delete an invited organization member (account not yet
 * activated). Requires admin permission.
 */
export async function removeInvitedOrganizationMember(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<{ success: boolean; id: string }> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const memberId = this.getNodeParameter('memberId', itemIndex) as string;

  await client.getClient().organizations.removeInvitedMember(organizationId, memberId);

  return {
    success: true,
    id: memberId,
  };
}

interface RawOrganizationMember {
  id: string;
  user?: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  displayName?: string;
  invited?: boolean;
  deleted?: boolean;
  permission?: { invoicing?: boolean; billing?: boolean; admin?: boolean };
  hasActiveContract?: boolean;
  created?: number;
  lastUpdate?: number;
}

function mapOrganizationMember(member: RawOrganizationMember): OrganizationMemberResponseData {
  return {
    id: member.id,
    user: member.user,
    email: member.email,
    firstname: member.firstname,
    lastname: member.lastname,
    displayName: member.displayName,
    invited: member.invited,
    deleted: member.deleted,
    invoicing: member.permission?.invoicing,
    billing: member.permission?.billing,
    admin: member.permission?.admin,
    hasActiveContract: member.hasActiveContract,
    created: member.created,
    lastUpdate: member.lastUpdate,
  };
}
