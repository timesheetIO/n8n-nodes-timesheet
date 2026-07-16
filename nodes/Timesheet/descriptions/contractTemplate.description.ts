import type { INodeProperties } from 'n8n-workflow';

export const contractTemplateOperations: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: {
      show: {
        resource: ['contractTemplate'],
      },
    },
    options: [
      {
        name: 'Create',
        value: 'create',
        description: 'Create a new contract template',
        action: 'Create a contract template',
      },
      {
        name: 'Delete',
        value: 'delete',
        description: 'Delete a contract template',
        action: 'Delete a contract template',
      },
      {
        name: 'Get',
        value: 'get',
        description: 'Get a contract template',
        action: 'Get a contract template',
      },
      {
        name: 'Get Many',
        value: 'getMany',
        description: 'Get many contract templates',
        action: 'Get many contract templates',
      },
      {
        name: 'Update',
        value: 'update',
        description: 'Update a contract template',
        action: 'Update a contract template',
      },
    ],
    default: 'create',
  },
];

export const contractTemplateFields: INodeProperties[] = [
  // ----------------------------------
  //         Organization selector (all operations)
  // ----------------------------------
  {
    displayName: 'Organization',
    name: 'organizationId',
    type: 'resourceLocator',
    default: { mode: 'list', value: '' },
    required: true,
    description: 'The organization the contract template belongs to',
    displayOptions: {
      show: {
        resource: ['contractTemplate'],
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
  },

  // ----------------------------------
  //         contractTemplate:create
  // ----------------------------------
  {
    displayName: 'Name',
    name: 'name',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['contractTemplate'],
        operation: ['create'],
      },
    },
    description: 'Name of the contract template',
  },
  {
    displayName: 'Additional Fields',
    name: 'additionalFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: {
      show: {
        resource: ['contractTemplate'],
        operation: ['create'],
      },
    },
    options: [
      {
        displayName: 'Break Minutes Required',
        name: 'breakMinutesRequired',
        type: 'number',
        default: 0,
        description: 'Required break duration in minutes',
      },
      {
        displayName: 'Break Threshold Minutes',
        name: 'breakThresholdMinutes',
        type: 'number',
        default: 0,
        description: 'Working minutes after which the break is required',
      },
      {
        displayName: 'Country Code',
        name: 'countryCode',
        type: 'string',
        default: '',
        description: 'ISO country code the template applies to (e.g. DE, AT)',
      },
      {
        displayName: 'Daily Hours',
        name: 'dailyHours',
        type: 'number',
        default: 0,
        description: 'Number of working hours per day',
      },
      {
        displayName: 'Description',
        name: 'description',
        type: 'string',
        default: '',
        description: 'Description of the contract template',
      },
      {
        displayName: 'Employment Model ID',
        name: 'employmentModelId',
        type: 'string',
        default: '',
        description: 'ID of the employment model the template is based on',
      },
      {
        displayName: 'Holiday Collection ID',
        name: 'holidayCollectionId',
        type: 'string',
        default: '',
        description: 'ID of the public holiday collection used by the template',
      },
      {
        displayName: 'Salary Type',
        name: 'salaryType',
        type: 'string',
        default: '',
        description: 'Type of salary (e.g. hourly, monthly, annual)',
      },
      {
        displayName: 'Sick Leave Paid Days',
        name: 'sickLeavePaidDays',
        type: 'number',
        default: 0,
        description: 'Number of paid sick leave days',
      },
      {
        displayName: 'Vacation Days Annual',
        name: 'vacationDaysAnnual',
        type: 'number',
        default: 0,
        description: 'Number of annual vacation days',
      },
      {
        displayName: 'Weekly Hours',
        name: 'weeklyHours',
        type: 'number',
        default: 0,
        description: 'Number of working hours per week',
      },
      {
        displayName: 'Work Days',
        name: 'workDays',
        type: 'string',
        default: '',
        description: 'Working days for the template',
      },
    ],
  },

  // ----------------------------------
  //   contractTemplate:get / update / delete
  // ----------------------------------
  {
    displayName: 'Template ID',
    name: 'templateId',
    type: 'string',
    default: '',
    required: true,
    displayOptions: {
      show: {
        resource: ['contractTemplate'],
        operation: ['get', 'update', 'delete'],
      },
    },
    description: 'ID of the contract template',
  },

  // ----------------------------------
  //         contractTemplate:update
  // ----------------------------------
  {
    displayName: 'Update Fields',
    name: 'updateFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: {
      show: {
        resource: ['contractTemplate'],
        operation: ['update'],
      },
    },
    options: [
      {
        displayName: 'Break Minutes Required',
        name: 'breakMinutesRequired',
        type: 'number',
        default: 0,
        description: 'Required break duration in minutes',
      },
      {
        displayName: 'Break Threshold Minutes',
        name: 'breakThresholdMinutes',
        type: 'number',
        default: 0,
        description: 'Working minutes after which the break is required',
      },
      {
        displayName: 'Country Code',
        name: 'countryCode',
        type: 'string',
        default: '',
        description: 'ISO country code the template applies to (e.g. DE, AT)',
      },
      {
        displayName: 'Daily Hours',
        name: 'dailyHours',
        type: 'number',
        default: 0,
        description: 'Number of working hours per day',
      },
      {
        displayName: 'Description',
        name: 'description',
        type: 'string',
        default: '',
        description: 'Description of the contract template',
      },
      {
        displayName: 'Employment Model ID',
        name: 'employmentModelId',
        type: 'string',
        default: '',
        description: 'ID of the employment model the template is based on',
      },
      {
        displayName: 'Holiday Collection ID',
        name: 'holidayCollectionId',
        type: 'string',
        default: '',
        description: 'ID of the public holiday collection used by the template',
      },
      {
        displayName: 'Name',
        name: 'name',
        type: 'string',
        default: '',
        description: 'Updated name of the contract template',
      },
      {
        displayName: 'Salary Type',
        name: 'salaryType',
        type: 'string',
        default: '',
        description: 'Type of salary (e.g. hourly, monthly, annual)',
      },
      {
        displayName: 'Sick Leave Paid Days',
        name: 'sickLeavePaidDays',
        type: 'number',
        default: 0,
        description: 'Number of paid sick leave days',
      },
      {
        displayName: 'Vacation Days Annual',
        name: 'vacationDaysAnnual',
        type: 'number',
        default: 0,
        description: 'Number of annual vacation days',
      },
      {
        displayName: 'Weekly Hours',
        name: 'weeklyHours',
        type: 'number',
        default: 0,
        description: 'Number of working hours per week',
      },
      {
        displayName: 'Work Days',
        name: 'workDays',
        type: 'string',
        default: '',
        description: 'Working days for the template',
      },
    ],
  },

  // ----------------------------------
  //         contractTemplate:getMany
  // ----------------------------------
  {
    displayName: 'Return All',
    name: 'returnAll',
    type: 'boolean',
    displayOptions: {
      show: {
        resource: ['contractTemplate'],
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
        resource: ['contractTemplate'],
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
