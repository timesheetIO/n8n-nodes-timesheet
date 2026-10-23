import type { INodeProperties } from 'n8n-workflow';

export const teamOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['team'],
      },
    },
    options: [
      {
        name: 'Add Member',
        value: 'addMember',
        description: 'Invite a member to a team (requires manager or owner permission)',
        action: 'Add a team member',
      },
      {
        name: 'Create',
        value: 'create',
        description: 'Create a new team',
        action: 'Create a team',
      },
      {
        name: 'Delete',
        value: 'delete',
        description: 'Delete a team',
        action: 'Delete a team',
      },
      {
        name: 'Get',
        value: 'get',
        description: 'Get a team',
        action: 'Get a team',
      },
      {
        name: 'Get Colleagues',
        value: 'getColleagues',
        description: 'Get colleagues across all teams',
        action: 'Get colleagues',
      },
      {
        name: 'Get Many',
        value: 'getMany',
        description: 'Get many teams',
        action: 'Get many teams',
      },
      {
        name: 'Get Many Members',
        value: 'getMembers',
        description: 'Get many members of a team',
        action: 'Get many team members',
      },
      {
        name: 'Get Member',
        value: 'getMember',
        description: 'Get a team member',
        action: 'Get a team member',
      },
      {
        name: 'Get Member Status',
        value: 'getMemberStatus',
        description: 'Get member activity status filtered by organization, team, or project',
        action: 'Get member status',
      },
      {
        name: 'Remove Invited Member',
        value: 'removeInvitedMember',
        description:
          'Permanently remove an invited member whose account is not yet activated (requires manager or owner permission)',
        action: 'Remove an invited team member',
      },
      {
        name: 'Remove Member',
        value: 'removeMember',
        description: 'Remove a member from a team (requires manager or owner permission)',
        action: 'Remove a team member',
      },
      {
        name: 'Update',
        value: 'update',
        description: 'Update a team',
        action: 'Update a team',
      },
      {
        name: 'Update Member',
        value: 'updateMember',
        description: 'Update a team member (requires manager or owner permission)',
        action: 'Update a team member',
      },
    ],
    default: 'create',
  },
];

export const teamFields: INodeProperties[] = [
  // ----------------------------------
  //         team:create
  // ----------------------------------
  {
    displayName: 'Name',
    name: 'name',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['create'],
      },
    },
    description: 'Name of the team',
  },
  {
    displayName: 'Additional Fields',
    name: 'additionalFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['create'],
      },
    },
    options: [
      {
        displayName: 'Color',
        name: 'color',
        type: 'number',
        default: 0,
        description: 'Color of the team',
      },
      {
        displayName: 'Description',
        name: 'description',
        type: 'string',
        default: '',
        description: 'Description of the team',
      },
    ],
  },

  // ----------------------------------
  //         team:delete
  // ----------------------------------
  {
    displayName: 'Team ID',
    name: 'teamId',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['delete'],
      },
    },
    description: 'ID of the team to delete',
  },

  // ----------------------------------
  //         team:get
  // ----------------------------------
  {
    displayName: 'Team ID',
    name: 'teamId',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['get'],
      },
    },
    description: 'ID of the team to retrieve',
  },

  // ----------------------------------
  //         team:getMany
  // ----------------------------------
  {
    displayName: 'Return All',
    name: 'returnAll',
    type: 'boolean',
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['getMany'],
      },
    },
    default: false,
    description: 'Whether to return all results or only up to a given limit',
  },
  {
    displayName: 'Limit',
    name: 'limit',
    type: 'number',
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['getMany'],
        returnAll: [false],
      },
    },
    typeOptions: {
      minValue: 1,
      maxValue: 500,
    },
    default: 50,
    description: 'Max number of results to return',
  },
  {
    displayName: 'Filters',
    name: 'filters',
    type: 'collection',
    placeholder: 'Add Filter',
    default: {},
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['getMany'],
      },
    },
    options: [
      {
        displayName: 'Order',
        name: 'order',
        type: 'options',
        options: [
          {
            name: 'Ascending',
            value: 'asc',
          },
          {
            name: 'Descending',
            value: 'desc',
          },
        ],
        default: 'asc',
        description: 'Sort order of the results',
      },
      {
        displayName: 'Sort',
        name: 'sort',
        type: 'options',
        options: [
          {
            name: 'Alphabetical',
            value: 'alpha',
          },
          {
            name: 'Permission',
            value: 'permission',
          },
          {
            name: 'Created',
            value: 'created',
          },
        ],
        default: 'alpha',
        description: 'Field to sort the results by',
      },
    ],
  },

  // ----------------------------------
  //         team member operations
  // ----------------------------------
  {
    displayName: 'Team ID',
    name: 'teamId',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['team'],
        operation: [
          'addMember',
          'getMember',
          'getMembers',
          'removeInvitedMember',
          'removeMember',
          'updateMember',
        ],
      },
    },
    description: 'ID of the team the member belongs to',
  },
  {
    displayName: 'Member ID',
    name: 'memberId',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['getMember', 'removeInvitedMember', 'removeMember', 'updateMember'],
      },
    },
    description: 'ID of the team member',
  },
  {
    displayName: 'Email',
    name: 'email',
    type: 'string',
    placeholder: 'name@email.com',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['addMember'],
      },
    },
    description: 'Email address of the member to invite',
  },
  {
    displayName: 'Additional Fields',
    name: 'additionalFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['addMember'],
      },
    },
    options: [
      {
        displayName: 'Employee ID',
        name: 'employeeId',
        type: 'string',
        default: '',
        description: 'Employee ID of the member',
      },
      {
        displayName: 'First Name',
        name: 'firstname',
        type: 'string',
        default: '',
        description: 'First name of the member',
      },
      {
        displayName: 'Last Name',
        name: 'lastname',
        type: 'string',
        default: '',
        description: 'Last name of the member',
      },
      {
        displayName: 'Role',
        name: 'role',
        type: 'options',
        options: [
          {
            name: 'Manager',
            value: 'manager',
          },
          {
            name: 'Member',
            value: 'member',
          },
          {
            name: 'Owner',
            value: 'owner',
          },
        ],
        default: 'member',
        description: 'Role of the member in the team',
      },
    ],
  },
  {
    displayName: 'Update Fields',
    name: 'updateFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['updateMember'],
      },
    },
    options: [
      {
        displayName: 'Activate',
        name: 'activate',
        type: 'boolean',
        default: false,
        description: 'Whether to reactivate a deactivated member',
      },
      {
        displayName: 'Auto Join Projects',
        name: 'autoJoinProjects',
        type: 'boolean',
        default: false,
        description: 'Whether the member automatically joins new team projects',
      },
      {
        displayName: 'Employee ID',
        name: 'employeeId',
        type: 'string',
        default: '',
        description: 'Updated employee ID of the member',
      },
      {
        displayName: 'First Name',
        name: 'firstname',
        type: 'string',
        default: '',
        description: 'Updated first name of the member',
      },
      {
        displayName: 'Last Name',
        name: 'lastname',
        type: 'string',
        default: '',
        description: 'Updated last name of the member',
      },
      {
        displayName: 'Role',
        name: 'role',
        type: 'options',
        options: [
          {
            name: 'Manager',
            value: 'manager',
          },
          {
            name: 'Member',
            value: 'member',
          },
          {
            name: 'Owner',
            value: 'owner',
          },
        ],
        default: 'member',
        description: 'Updated role of the member in the team',
      },
    ],
  },
  {
    displayName: 'Return All',
    name: 'returnAll',
    type: 'boolean',
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['getColleagues', 'getMembers', 'getMemberStatus'],
      },
    },
    default: false,
    description: 'Whether to return all results or only up to a given limit',
  },
  {
    displayName: 'Limit',
    name: 'limit',
    type: 'number',
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['getColleagues', 'getMembers', 'getMemberStatus'],
        returnAll: [false],
      },
    },
    typeOptions: {
      minValue: 1,
      maxValue: 500,
    },
    default: 50,
    description: 'Max number of results to return',
  },
  {
    displayName: 'Filters',
    name: 'filters',
    type: 'collection',
    placeholder: 'Add Filter',
    default: {},
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['getMemberStatus'],
      },
    },
    options: [
      {
        displayName: 'Organization ID',
        name: 'organizationId',
        type: 'string',
        default: '',
        description: 'Only include members of this organization',
      },
      {
        displayName: 'Project ID',
        name: 'projectId',
        type: 'string',
        default: '',
        description: 'Only include members of this project',
      },
      {
        displayName: 'Status',
        name: 'status',
        type: 'string',
        default: '',
        description: 'Filter by member activity status',
      },
      {
        displayName: 'Team ID',
        name: 'teamId',
        type: 'string',
        default: '',
        description: 'Only include members of this team',
      },
    ],
  },

  // ----------------------------------
  //         team:update
  // ----------------------------------
  {
    displayName: 'Team ID',
    name: 'teamId',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['update'],
      },
    },
    description: 'ID of the team to update',
  },
  {
    displayName: 'Update Fields',
    name: 'updateFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: {
      show: {
        resource: ['team'],
        operation: ['update'],
      },
    },
    options: [
      {
        displayName: 'Color',
        name: 'color',
        type: 'number',
        default: 0,
        description: 'Updated color of the team',
      },
      {
        displayName: 'Description',
        name: 'description',
        type: 'string',
        default: '',
        description: 'Updated description of the team',
      },
      {
        displayName: 'Name',
        name: 'name',
        type: 'string',
        default: '',
        description: 'Updated name of the team',
      },
    ],
  },
];
