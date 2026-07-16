/**
 * Tests for team, project, and organization member operations
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as teamOps from '../../nodes/Timesheet/operations/team.operations';
import * as projectOps from '../../nodes/Timesheet/operations/project.operations';
import * as organizationOps from '../../nodes/Timesheet/operations/organization.operations';
import { createMockExecuteFunctions, createMockPage } from '../helpers/mocks';

const mockTeamMember = {
  id: 'tm-1',
  user: 'user-1',
  email: 'jane@acme.test',
  firstname: 'Jane',
  lastname: 'Doe',
  displayName: 'Jane Doe',
  employeeId: 'E-100',
  invited: false,
  deleted: false,
  autoJoinProjects: true,
  permission: { role: 'member' },
  created: 1706533200000,
  lastUpdate: 1706533200000,
};

const mockProjectMember = {
  id: 'pm-1',
  user: 'user-1',
  email: 'jane@acme.test',
  displayName: 'Jane Doe',
  deleted: false,
  permission: { role: 'member' },
  created: 1706533200000,
  lastUpdate: 1706533200000,
};

const mockOrganizationMember = {
  id: 'om-1',
  user: 'user-1',
  email: 'jane@acme.test',
  displayName: 'Jane Doe',
  invited: true,
  deleted: false,
  permission: { invoicing: true, billing: false, admin: false },
  hasActiveContract: true,
  created: 1706533200000,
  lastUpdate: 1706533200000,
};

describe('Team Member Operations', () => {
  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    mockContext = createMockExecuteFunctions();
    mockClient = {
      teams: {
        listMembers: vi.fn(),
        getMember: vi.fn(),
        addMember: vi.fn(),
        updateMember: vi.fn(),
        removeMember: vi.fn(),
        removeInvitedMember: vi.fn(),
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  it('should add a team member with role mapped to permission', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('team-1') // teamId
      .mockReturnValueOnce('jane@acme.test') // email
      .mockReturnValueOnce({ firstname: 'Jane', role: 'manager' }); // additionalFields

    mockClient.teams.addMember.mockResolvedValue({
      ...mockTeamMember,
      permission: { role: 'manager' },
    });

    const result = await teamOps.addTeamMember.call(mockContext, mockApiClient, 0);

    expect(mockClient.teams.addMember).toHaveBeenCalledWith('team-1', {
      email: 'jane@acme.test',
      firstname: 'Jane',
      lastname: undefined,
      employeeId: undefined,
      permission: { role: 'manager' },
    });
    expect(result.role).toBe('manager');
  });

  it('should list team members and flatten the permission role', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('team-1') // teamId
      .mockReturnValueOnce(false) // returnAll
      .mockReturnValueOnce(50); // limit

    mockClient.teams.listMembers.mockResolvedValue(createMockPage([mockTeamMember]));

    const result = await teamOps.getManyTeamMembers.call(mockContext, mockApiClient, 0);

    expect(mockClient.teams.listMembers).toHaveBeenCalledWith('team-1', { limit: 50 });
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe('member');
    expect(result[0].email).toBe('jane@acme.test');
  });

  it('should update a team member', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('team-1') // teamId
      .mockReturnValueOnce('tm-1') // memberId
      .mockReturnValueOnce({ activate: true, role: 'owner' }); // updateFields

    mockClient.teams.updateMember.mockResolvedValue({
      ...mockTeamMember,
      permission: { role: 'owner' },
    });

    const result = await teamOps.updateTeamMember.call(mockContext, mockApiClient, 0);

    expect(mockClient.teams.updateMember).toHaveBeenCalledWith(
      'team-1',
      'tm-1',
      expect.objectContaining({ activate: true, permission: { role: 'owner' } }),
    );
    expect(result.role).toBe('owner');
  });

  it('should remove a team member', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('team-1') // teamId
      .mockReturnValueOnce('tm-1'); // memberId

    mockClient.teams.removeMember.mockResolvedValue(undefined);

    const result = await teamOps.removeTeamMember.call(mockContext, mockApiClient, 0);

    expect(mockClient.teams.removeMember).toHaveBeenCalledWith('team-1', 'tm-1');
    expect(result).toEqual({ success: true, id: 'tm-1' });
  });

  it('should remove an invited team member', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('team-1') // teamId
      .mockReturnValueOnce('tm-2'); // memberId

    mockClient.teams.removeInvitedMember.mockResolvedValue(undefined);

    const result = await teamOps.removeInvitedTeamMember.call(mockContext, mockApiClient, 0);

    expect(mockClient.teams.removeInvitedMember).toHaveBeenCalledWith('team-1', 'tm-2');
    expect(result).toEqual({ success: true, id: 'tm-2' });
  });
});

describe('Project Member Operations', () => {
  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    mockContext = createMockExecuteFunctions();
    mockClient = {
      projects: {
        listMembers: vi.fn(),
        getMember: vi.fn(),
        addMember: vi.fn(),
        updateMember: vi.fn(),
        removeMember: vi.fn(),
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  it('should add a project member by user ID', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('project-1') // projectId
      .mockReturnValueOnce({ userId: 'user-1', role: 'member' }); // additionalFields

    mockClient.projects.addMember.mockResolvedValue(mockProjectMember);

    const result = await projectOps.addProjectMember.call(mockContext, mockApiClient, 0);

    expect(mockClient.projects.addMember).toHaveBeenCalledWith('project-1', {
      email: undefined,
      userId: 'user-1',
      permission: { role: 'member' },
    });
    expect(result.id).toBe('pm-1');
  });

  it("should update a project member's role", async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('project-1') // projectId
      .mockReturnValueOnce('pm-1') // memberId
      .mockReturnValueOnce({ role: 'manager' }); // updateFields

    mockClient.projects.updateMember.mockResolvedValue({
      ...mockProjectMember,
      permission: { role: 'manager' },
    });

    const result = await projectOps.updateProjectMember.call(mockContext, mockApiClient, 0);

    expect(mockClient.projects.updateMember).toHaveBeenCalledWith('project-1', 'pm-1', {
      permission: { role: 'manager' },
    });
    expect(result.role).toBe('manager');
  });

  it('should list project members', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('project-1') // projectId
      .mockReturnValueOnce(false) // returnAll
      .mockReturnValueOnce(50); // limit

    mockClient.projects.listMembers.mockResolvedValue(createMockPage([mockProjectMember]));

    const result = await projectOps.getManyProjectMembers.call(mockContext, mockApiClient, 0);

    expect(mockClient.projects.listMembers).toHaveBeenCalledWith('project-1', { limit: 50 });
    expect(result).toHaveLength(1);
    expect(result[0].role).toBe('member');
  });

  it('should remove a project member', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('project-1') // projectId
      .mockReturnValueOnce('pm-1'); // memberId

    mockClient.projects.removeMember.mockResolvedValue(undefined);

    const result = await projectOps.removeProjectMember.call(mockContext, mockApiClient, 0);

    expect(mockClient.projects.removeMember).toHaveBeenCalledWith('project-1', 'pm-1');
    expect(result).toEqual({ success: true, id: 'pm-1' });
  });
});

describe('Organization Member Operations', () => {
  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    mockContext = createMockExecuteFunctions();
    mockClient = {
      organizations: {
        listMembers: vi.fn(),
        getMember: vi.fn(),
        addMember: vi.fn(),
        updateMember: vi.fn(),
        removeMember: vi.fn(),
        removeInvitedMember: vi.fn(),
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  it('should add an organization member with permission flags', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
      .mockReturnValueOnce('jane@acme.test') // email
      .mockReturnValueOnce({ firstname: 'Jane', invoicing: true }); // additionalFields

    mockClient.organizations.addMember.mockResolvedValue(mockOrganizationMember);

    const result = await organizationOps.addOrganizationMember.call(mockContext, mockApiClient, 0);

    expect(mockClient.organizations.addMember).toHaveBeenCalledWith('org-1', {
      email: 'jane@acme.test',
      firstname: 'Jane',
      lastname: undefined,
      invoicing: true,
      billing: undefined,
      admin: undefined,
    });
    expect(result.invoicing).toBe(true);
    expect(result.invited).toBe(true);
  });

  it("should update an organization member's permissions", async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
      .mockReturnValueOnce('om-1') // memberId
      .mockReturnValueOnce({ admin: true }); // updateFields

    mockClient.organizations.updateMember.mockResolvedValue({
      ...mockOrganizationMember,
      permission: { invoicing: true, billing: false, admin: true },
    });

    const result = await organizationOps.updateOrganizationMember.call(
      mockContext,
      mockApiClient,
      0,
    );

    expect(mockClient.organizations.updateMember).toHaveBeenCalledWith(
      'org-1',
      'om-1',
      expect.objectContaining({ admin: true }),
    );
    expect(result.admin).toBe(true);
  });

  it('should list organization members and flatten permission flags', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
      .mockReturnValueOnce(false) // returnAll
      .mockReturnValueOnce(50); // limit

    mockClient.organizations.listMembers.mockResolvedValue(
      createMockPage([mockOrganizationMember]),
    );

    const result = await organizationOps.getManyOrganizationMembers.call(
      mockContext,
      mockApiClient,
      0,
    );

    expect(mockClient.organizations.listMembers).toHaveBeenCalledWith('org-1', { limit: 50 });
    expect(result).toHaveLength(1);
    expect(result[0].invoicing).toBe(true);
    expect(result[0].hasActiveContract).toBe(true);
  });

  it('should remove and remove-invited organization members', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
      .mockReturnValueOnce('om-1'); // memberId
    mockClient.organizations.removeMember.mockResolvedValue(undefined);

    const removed = await organizationOps.removeOrganizationMember.call(
      mockContext,
      mockApiClient,
      0,
    );
    expect(mockClient.organizations.removeMember).toHaveBeenCalledWith('org-1', 'om-1');
    expect(removed).toEqual({ success: true, id: 'om-1' });

    mockContext.getNodeParameter
      .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
      .mockReturnValueOnce('om-2'); // memberId
    mockClient.organizations.removeInvitedMember.mockResolvedValue(undefined);

    const removedInvited = await organizationOps.removeInvitedOrganizationMember.call(
      mockContext,
      mockApiClient,
      0,
    );
    expect(mockClient.organizations.removeInvitedMember).toHaveBeenCalledWith('org-1', 'om-2');
    expect(removedInvited).toEqual({ success: true, id: 'om-2' });
  });
});
