import type { INodeProperties } from 'n8n-workflow';

export const documentOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['document'],
      },
    },
    options: [
      {
        name: 'Create',
        value: 'create',
        description: 'Create a new document (invoice, timesheet or work record)',
        action: 'Create a document',
      },
      {
        name: 'Delete',
        value: 'delete',
        description: 'Delete a document',
        action: 'Delete a document',
      },
      {
        name: 'Get',
        value: 'get',
        description: 'Get a document',
        action: 'Get a document',
      },
      {
        name: 'Get Many',
        value: 'getMany',
        description: 'Get many documents',
        action: 'Get many documents',
      },
      {
        name: 'Update',
        value: 'update',
        description: 'Update a document',
        action: 'Update a document',
      },
    ],
    default: 'getMany',
  },
];

// Shared option set for create and update. The document model has 100+
// optional fields; the long tail is reachable through Custom Fields (JSON).
const documentOptionFields: INodeProperties[] = [
  {
    displayName: 'Approved',
    name: 'approved',
    type: 'boolean',
    default: false,
    description: 'Whether the document is approved',
  },
  {
    displayName: 'Category',
    name: 'category',
    type: 'number',
    default: 0,
    description: 'Category of the document',
  },
  {
    displayName: 'Custom Fields (JSON)',
    name: 'customFieldsJson',
    type: 'json',
    default: '{}',
    description:
      'JSON object with any additional document fields (company/customer address lines, tax settings, e-invoice fields, display toggles). Merged into the request payload.',
  },
  {
    displayName: 'Customer',
    name: 'customer',
    type: 'string',
    default: '',
    description: 'Customer name shown on the document',
  },
  {
    displayName: 'Customer ID',
    name: 'customerId',
    type: 'string',
    default: '',
    description: 'ID of the customer the document is issued to',
  },
  {
    displayName: 'Date',
    name: 'date',
    type: 'string',
    default: '',
    placeholder: 'YYYY-MM-DD',
    description: 'Issue date of the document',
  },
  {
    displayName: 'Description',
    name: 'description',
    type: 'string',
    default: '',
    description: 'Description shown on the document',
  },
  {
    displayName: 'Due Date',
    name: 'dueDate',
    type: 'string',
    default: '',
    placeholder: 'YYYY-MM-DD',
    description: 'Due date of the document',
  },
  {
    displayName: 'Expense IDs',
    name: 'expenseIds',
    type: 'string',
    default: '',
    description: 'Comma-separated list of expense IDs to include',
  },
  {
    displayName: 'Headline',
    name: 'headline',
    type: 'string',
    default: '',
    description: 'Headline shown on the document',
  },
  {
    displayName: 'Invoice ID',
    name: 'invoiceId',
    type: 'string',
    default: '',
    description: 'Invoice number of the document',
  },
  {
    displayName: 'Name',
    name: 'name',
    type: 'string',
    default: '',
    description: 'Name of the document',
  },
  {
    displayName: 'Note IDs',
    name: 'noteIds',
    type: 'string',
    default: '',
    description: 'Comma-separated list of note IDs to include',
  },
  {
    displayName: 'Organization ID',
    name: 'organizationId',
    type: 'string',
    default: '',
    description: 'ID of the organization the document belongs to',
  },
  {
    displayName: 'Paid',
    name: 'paid',
    type: 'boolean',
    default: false,
    description: 'Whether the document is marked as paid',
  },
  {
    displayName: 'Payment Term Days',
    name: 'paymentTermDays',
    type: 'number',
    default: 0,
    description: 'Payment term in days',
  },
  {
    displayName: 'Task IDs',
    name: 'taskIds',
    type: 'string',
    default: '',
    description: 'Comma-separated list of task IDs to include',
  },
  {
    displayName: 'Template ID',
    name: 'templateId',
    type: 'string',
    default: '',
    description: 'ID of the document template to apply',
  },
  {
    displayName: 'Terms',
    name: 'terms',
    type: 'string',
    default: '',
    description: 'Payment terms text shown on the document',
  },
];

export const documentFields: INodeProperties[] = [
  // ----------------------------------
  //         document:create
  // ----------------------------------
  {
    displayName: 'Additional Fields',
    name: 'additionalFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: {
      show: {
        resource: ['document'],
        operation: ['create'],
      },
    },
    options: documentOptionFields,
  },

  // ----------------------------------
  //   document:get / update / delete
  // ----------------------------------
  {
    displayName: 'Document ID',
    name: 'documentId',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['document'],
        operation: ['get', 'update', 'delete'],
      },
    },
    description: 'ID of the document',
  },

  // ----------------------------------
  //         document:update
  // ----------------------------------
  {
    displayName: 'Update Fields',
    name: 'updateFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: {
      show: {
        resource: ['document'],
        operation: ['update'],
      },
    },
    options: documentOptionFields,
  },

  // ----------------------------------
  //         document:getMany
  // ----------------------------------
  {
    displayName: 'Return All',
    name: 'returnAll',
    type: 'boolean',
    displayOptions: {
      show: {
        resource: ['document'],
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
        resource: ['document'],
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
        resource: ['document'],
        operation: ['getMany'],
      },
    },
    options: [
      {
        displayName: 'Category',
        name: 'category',
        type: 'number',
        default: 0,
        description: 'Filter by document category',
      },
      {
        displayName: 'Organization ID',
        name: 'organizationId',
        type: 'string',
        default: '',
        description: 'Filter by organization ID',
      },
      {
        displayName: 'Status',
        name: 'status',
        type: 'string',
        default: '',
        description: 'Filter by document status',
      },
      {
        displayName: 'Template',
        name: 'template',
        type: 'boolean',
        default: false,
        description: 'Whether to return only document templates',
      },
      {
        displayName: 'Type',
        name: 'type',
        type: 'number',
        default: 0,
        description: 'Filter by document type',
      },
    ],
  },
];
