import type { INodeProperties } from 'n8n-workflow';

export const organizationOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['organization'],
      },
    },
    options: [
      {
        name: 'Add Member',
        value: 'addMember',
        description: 'Invite a member to an organization (requires admin permission)',
        action: 'Add an organization member',
      },
      {
        name: 'Get',
        value: 'get',
        description: 'Get an organization',
        action: 'Get an organization',
      },
      {
        name: 'Get Many',
        value: 'getMany',
        description: 'Get many organizations',
        action: 'Get many organizations',
      },
      {
        name: 'Get Many Members',
        value: 'getMembers',
        description: 'Get many members of an organization',
        action: 'Get many organization members',
      },
      {
        name: 'Get Member',
        value: 'getMember',
        description: 'Get an organization member',
        action: 'Get an organization member',
      },
      {
        name: 'Remove Invited Member',
        value: 'removeInvitedMember',
        description:
          'Permanently remove an invited member whose account is not yet activated (requires admin permission)',
        action: 'Remove an invited organization member',
      },
      {
        name: 'Remove Member',
        value: 'removeMember',
        description: 'Remove a member from an organization (requires admin permission)',
        action: 'Remove an organization member',
      },
      {
        name: 'Update',
        value: 'update',
        description: 'Update an organization',
        action: 'Update an organization',
      },
      {
        name: 'Update Member',
        value: 'updateMember',
        description: "Update an organization member's permissions (requires admin permission)",
        action: 'Update an organization member',
      },
    ],
    default: 'get',
  },
];

const organizationLocator: INodeProperties = {
  displayName: 'Organization',
  name: 'organizationId',
  type: 'resourceLocator',
  default: { mode: 'list', value: '' },
  required: true,
  description: 'The organization to act on',
  displayOptions: {
    show: {
      resource: ['organization'],
      operation: [
        'addMember',
        'get',
        'getMember',
        'getMembers',
        'removeInvitedMember',
        'removeMember',
        'update',
        'updateMember',
      ],
    },
  },
  modes: [
    {
      displayName: 'From List',
      name: 'list',
      type: 'list',
      placeholder: 'Select an organization...',
      typeOptions: {
        searchListMethod: 'searchOrganizations',
        searchable: true,
      },
    },
    {
      displayName: 'By ID',
      name: 'id',
      type: 'string',
      placeholder: 'organization_id',
    },
  ],
};

export const organizationFields: INodeProperties[] = [
  // ----------------------------------
  //         organization:get / update
  // ----------------------------------
  organizationLocator,

  // ----------------------------------
  //         organization:update
  // ----------------------------------
  {
    displayName: 'Update Fields',
    name: 'updateFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: {
      show: {
        resource: ['organization'],
        operation: ['update'],
      },
    },
    options: [
      {
        displayName: 'Name',
        name: 'name',
        type: 'string',
        default: '',
        description: 'Updated name of the organization',
      },
      {
        displayName: 'Description',
        name: 'description',
        type: 'string',
        default: '',
        description: 'Updated description of the organization',
      },
      {
        displayName: 'Color',
        name: 'color',
        type: 'number',
        default: 0,
        description: 'Color code for the organization',
      },
      {
        displayName: 'AI Chat Enabled',
        name: 'aiChatEnabled',
        type: 'boolean',
        default: false,
        description: 'Whether the AI chat assistant is enabled for this organization',
      },
    ],
  },

  // ----------------------------------
  //         organization member operations
  // ----------------------------------
  {
    displayName: 'Member ID',
    name: 'memberId',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['organization'],
        operation: ['getMember', 'removeInvitedMember', 'removeMember', 'updateMember'],
      },
    },
    description: 'Permission ID of the organization member',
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
        resource: ['organization'],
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
        resource: ['organization'],
        operation: ['addMember'],
      },
    },
    options: [
      {
        displayName: 'Admin',
        name: 'admin',
        type: 'boolean',
        default: false,
        description: 'Whether the member has admin permission',
      },
      {
        displayName: 'Billing',
        name: 'billing',
        type: 'boolean',
        default: false,
        description: 'Whether the member has billing permission',
      },
      {
        displayName: 'First Name',
        name: 'firstname',
        type: 'string',
        default: '',
        description: 'First name of the member',
      },
      {
        displayName: 'Invoicing',
        name: 'invoicing',
        type: 'boolean',
        default: false,
        description: 'Whether the member has invoicing permission',
      },
      {
        displayName: 'Last Name',
        name: 'lastname',
        type: 'string',
        default: '',
        description: 'Last name of the member',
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
        resource: ['organization'],
        operation: ['updateMember'],
      },
    },
    options: [
      {
        displayName: 'Admin',
        name: 'admin',
        type: 'boolean',
        default: false,
        description: 'Whether the member has admin permission',
      },
      {
        displayName: 'Billing',
        name: 'billing',
        type: 'boolean',
        default: false,
        description: 'Whether the member has billing permission',
      },
      {
        displayName: 'Invoicing',
        name: 'invoicing',
        type: 'boolean',
        default: false,
        description: 'Whether the member has invoicing permission',
      },
    ],
  },
  {
    displayName: 'Return All',
    name: 'returnAll',
    type: 'boolean',
    displayOptions: {
      show: {
        resource: ['organization'],
        operation: ['getMembers'],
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
        resource: ['organization'],
        operation: ['getMembers'],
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

  // ----------------------------------
  //         organization:getMany
  // ----------------------------------
  {
    displayName: 'Return All',
    name: 'returnAll',
    type: 'boolean',
    displayOptions: {
      show: {
        resource: ['organization'],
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
        resource: ['organization'],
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
];
