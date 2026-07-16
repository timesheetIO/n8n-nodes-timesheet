import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import type { TimesheetApiClient } from '../helpers/TimesheetApi';

/**
 * Contract template response data
 */
export interface ContractTemplateResponseData {
  id: string;
  organizationId?: string;
  name?: string;
  description?: string;
  workDays?: string;
  weeklyHours?: number;
  dailyHours?: number;
  breakMinutesRequired?: number;
  breakThresholdMinutes?: number;
  salaryType?: string;
  vacationDaysAnnual?: number;
  sickLeavePaidDays?: number;
  employmentModelId?: string;
  holidayCollectionId?: string;
  countryCode?: string;
  systemTemplate?: boolean;
  active?: boolean;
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
 * Create a new contract template
 */
export async function createContractTemplate(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ContractTemplateResponseData> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const name = this.getNodeParameter('name', itemIndex) as string;
  const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {});

  const createData = {
    name,
    description: additionalFields.description as string | undefined,
    workDays: additionalFields.workDays as string | undefined,
    weeklyHours: additionalFields.weeklyHours as number | undefined,
    dailyHours: additionalFields.dailyHours as number | undefined,
    breakMinutesRequired: additionalFields.breakMinutesRequired as number | undefined,
    breakThresholdMinutes: additionalFields.breakThresholdMinutes as number | undefined,
    salaryType: additionalFields.salaryType as string | undefined,
    vacationDaysAnnual: additionalFields.vacationDaysAnnual as number | undefined,
    sickLeavePaidDays: additionalFields.sickLeavePaidDays as number | undefined,
    employmentModelId: additionalFields.employmentModelId as string | undefined,
    holidayCollectionId: additionalFields.holidayCollectionId as string | undefined,
    countryCode: additionalFields.countryCode as string | undefined,
  };

  const template = await client.getClient().contractTemplates.create(organizationId, createData);

  return mapContractTemplate(template);
}

/**
 * Get a contract template by ID
 */
export async function getContractTemplate(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ContractTemplateResponseData> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const templateId = this.getNodeParameter('templateId', itemIndex) as string;

  const template = await client.getClient().contractTemplates.get(organizationId, templateId);

  return mapContractTemplate(template);
}

/**
 * Update a contract template
 */
export async function updateContractTemplate(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ContractTemplateResponseData> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const templateId = this.getNodeParameter('templateId', itemIndex) as string;
  const updateFields = this.getNodeParameter('updateFields', itemIndex, {});

  const updateData = {
    name: updateFields.name as string | undefined,
    description: updateFields.description as string | undefined,
    workDays: updateFields.workDays as string | undefined,
    weeklyHours: updateFields.weeklyHours as number | undefined,
    dailyHours: updateFields.dailyHours as number | undefined,
    breakMinutesRequired: updateFields.breakMinutesRequired as number | undefined,
    breakThresholdMinutes: updateFields.breakThresholdMinutes as number | undefined,
    salaryType: updateFields.salaryType as string | undefined,
    vacationDaysAnnual: updateFields.vacationDaysAnnual as number | undefined,
    sickLeavePaidDays: updateFields.sickLeavePaidDays as number | undefined,
    employmentModelId: updateFields.employmentModelId as string | undefined,
    holidayCollectionId: updateFields.holidayCollectionId as string | undefined,
    countryCode: updateFields.countryCode as string | undefined,
  };

  const template = await client
    .getClient()
    .contractTemplates.update(organizationId, templateId, updateData);

  return mapContractTemplate(template);
}

/**
 * Delete a contract template
 */
export async function deleteContractTemplate(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<{ success: boolean; id: string }> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const templateId = this.getNodeParameter('templateId', itemIndex) as string;

  await client.getClient().contractTemplates.delete(organizationId, templateId);

  return {
    success: true,
    id: templateId,
  };
}

/**
 * Get many contract templates with pagination
 */
export async function getManyContractTemplates(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<ContractTemplateResponseData[]> {
  const organizationId = extractId(
    this.getNodeParameter('organizationId', itemIndex) as IDataObject | string,
  );
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);

  const params = {
    limit: returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50),
  };

  const page = await client.getClient().contractTemplates.list(organizationId, params);

  const templates = returnAll ? [] : page.items.slice(0, params.limit);

  if (returnAll) {
    let currentPage = page;
    templates.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      templates.push(...currentPage.items);
    }
  }

  return templates.map(mapContractTemplate);
}

interface RawContractTemplate {
  id: string;
  organizationId?: string;
  name?: string;
  description?: string;
  workDays?: string;
  weeklyHours?: number;
  dailyHours?: number;
  breakMinutesRequired?: number;
  breakThresholdMinutes?: number;
  salaryType?: string;
  vacationDaysAnnual?: number;
  sickLeavePaidDays?: number;
  employmentModelId?: string;
  holidayCollectionId?: string;
  countryCode?: string;
  systemTemplate?: boolean;
  active?: boolean;
  created?: number;
  lastUpdate?: number;
}

function mapContractTemplate(template: RawContractTemplate): ContractTemplateResponseData {
  return {
    id: template.id,
    organizationId: template.organizationId,
    name: template.name,
    description: template.description,
    workDays: template.workDays,
    weeklyHours: template.weeklyHours,
    dailyHours: template.dailyHours,
    breakMinutesRequired: template.breakMinutesRequired,
    breakThresholdMinutes: template.breakThresholdMinutes,
    salaryType: template.salaryType,
    vacationDaysAnnual: template.vacationDaysAnnual,
    sickLeavePaidDays: template.sickLeavePaidDays,
    employmentModelId: template.employmentModelId,
    holidayCollectionId: template.holidayCollectionId,
    countryCode: template.countryCode,
    systemTemplate: template.systemTemplate,
    active: template.active,
    created: template.created,
    lastUpdate: template.lastUpdate,
  };
}
