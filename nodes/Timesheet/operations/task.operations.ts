import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import type { TimesheetApiClient } from '../helpers/TimesheetApi';
import type { TaskResponseData, ExtendedTask } from '../types';
import { normalizeDateTime } from '../helpers/dateTimeHelper';

/**
 * Task operation handlers
 */

export async function createTask(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TaskResponseData> {
  const projectIdField = this.getNodeParameter('projectId', itemIndex, {}) as IDataObject | string;
  const projectId =
    typeof projectIdField === 'object' && projectIdField.value
      ? (projectIdField.value as string)
      : (projectIdField as string);
  const startDateTime = this.getNodeParameter('startDateTime', itemIndex) as string;
  const endDateTime = this.getNodeParameter('endDateTime', itemIndex) as string;
  const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {});

  const normalizedStartDateTime = normalizeDateTime(startDateTime)!;
  const normalizedEndDateTime = normalizeDateTime(endDateTime)!;

  // Validate that endDateTime is after startDateTime
  const startDate = new Date(normalizedStartDateTime);
  const endDate = new Date(normalizedEndDateTime);

  if (endDate <= startDate) {
    throw new Error('End Date Time must be after Start Date Time');
  }

  const createData = {
    projectId,
    startDateTime: normalizedStartDateTime,
    endDateTime: normalizedEndDateTime,
    description: additionalFields.description as string | undefined,
    billable: additionalFields.billable as boolean | undefined,
  };

  const task = await client.getClient().tasks.create(createData);
  const extendedTask = task;

  const duration = extendedTask.duration || 0;
  const hours = Math.floor(duration / 3600);
  const minutes = Math.floor((duration % 3600) / 60);

  return {
    id: task.id,
    projectId: extendedTask.project?.id,
    projectTitle: extendedTask.project?.title,
    description: extendedTask.description,
    startDateTime: extendedTask.startDateTime,
    endDateTime: extendedTask.endDateTime,
    duration,
    hours,
    minutes,
    billable: extendedTask.billable,
  };
}

export async function getTask(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TaskResponseData> {
  const taskId = this.getNodeParameter('taskId', itemIndex) as string;

  const task = await client.getClient().tasks.get(taskId);
  const extendedTask = task;

  const duration = extendedTask.duration || 0;
  const hours = Math.floor(duration / 3600);
  const minutes = Math.floor((duration % 3600) / 60);

  return {
    id: task.id,
    projectId: extendedTask.project?.id,
    projectTitle: extendedTask.project?.title,
    description: extendedTask.description,
    startDateTime: extendedTask.startDateTime,
    endDateTime: extendedTask.endDateTime,
    duration,
    hours,
    minutes,
    billable: extendedTask.billable,
    paid: extendedTask.paid,
    billed: extendedTask.billed,
    tags: extendedTask.tags,
  };
}

export async function updateTask(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TaskResponseData> {
  const taskId = this.getNodeParameter('taskId', itemIndex) as string;
  const updateFields = this.getNodeParameter('updateFields', itemIndex, {});

  const normalizedStartDateTime = normalizeDateTime(
    updateFields.startDateTime as string | undefined,
  );
  const normalizedEndDateTime = normalizeDateTime(updateFields.endDateTime as string | undefined);

  // Validate that if both startDateTime and endDateTime are provided, endDateTime must be after startDateTime
  if (normalizedStartDateTime && normalizedEndDateTime) {
    const startDate = new Date(normalizedStartDateTime);
    const endDate = new Date(normalizedEndDateTime);

    if (endDate <= startDate) {
      throw new Error('End Date Time must be after Start Date Time');
    }
  }

  const updateData = {
    startDateTime: normalizedStartDateTime,
    endDateTime: normalizedEndDateTime,
    description: updateFields.description as string | undefined,
    billable: updateFields.billable as boolean | undefined,
    billed: updateFields.billed as boolean | undefined,
    paid: updateFields.paid as boolean | undefined,
  };

  const task = await client.getClient().tasks.update(taskId, updateData);
  const extendedTask = task;

  const duration = extendedTask.duration || 0;
  const hours = Math.floor(duration / 3600);
  const minutes = Math.floor((duration % 3600) / 60);

  return {
    id: task.id,
    projectTitle: extendedTask.project?.title,
    description: extendedTask.description,
    startDateTime: extendedTask.startDateTime,
    endDateTime: extendedTask.endDateTime,
    duration,
    hours,
    minutes,
    billable: extendedTask.billable,
  };
}

export async function deleteTask(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<IDataObject> {
  const taskId = this.getNodeParameter('taskId', itemIndex) as string;

  await client.getClient().tasks.delete(taskId);

  return {
    success: true,
    id: taskId,
  };
}

export async function getManyTasks(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TaskResponseData[]> {
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);
  const filters = this.getNodeParameter('filters', itemIndex, {});

  // Extract project ID from resource locator if present
  const projectIdField = filters.projectId as IDataObject | string | undefined;
  const projectId =
    projectIdField && typeof projectIdField === 'object'
      ? (projectIdField.value as string)
      : projectIdField;

  const params = {
    projectId,
    startDate: normalizeDateTime(filters.startDate as string | undefined),
    endDate: normalizeDateTime(filters.endDate as string | undefined),
    running: filters.running as boolean | undefined,
    sort: filters.sort as 'dateTime' | 'time' | 'created' | undefined,
    order: filters.order as 'asc' | 'desc' | undefined,
    populateTags: true,
    limit: returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50),
  };

  const page = await client.getClient().tasks.search(params);

  const tasks: ExtendedTask[] = returnAll ? [] : page.items.slice(0, params.limit);

  if (returnAll) {
    let currentPage = page;
    tasks.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      tasks.push(...currentPage.items);
    }
  }

  return tasks.map((task): TaskResponseData => {
    const duration = task.duration || 0;
    const hours = Math.floor(duration / 3600);
    const minutes = Math.floor((duration % 3600) / 60);

    return {
      id: task.id,
      projectId: task.project?.id,
      projectTitle: task.project?.title,
      description: task.description,
      startDateTime: task.startDateTime,
      endDateTime: task.endDateTime,
      duration,
      hours,
      minutes,
      billable: task.billable,
      paid: task.paid,
      billed: task.billed,
      tags: task.tags,
    };
  });
}

/**
 * Task statistics response data
 */
export interface TaskStatisticsResponseData {
  duration: number;
  durationBreak: number;
  salaryTotal: string;
  salaryBreak: string;
  expensesTotal: string;
  expensesPaid: string;
  mileage: string;
}

/**
 * Printable task work record (PDF) response data
 */
export interface TaskPrintResponseData {
  id: string;
  data: string;
  dataType: 'base64';
  mimeType: string;
  filename: string;
}

/**
 * Get aggregated task statistics for the given filters
 */
export async function getTaskStatistics(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TaskStatisticsResponseData> {
  const filters = this.getNodeParameter('filters', itemIndex, {});

  const params = {
    startDate: filters.startDate as string | undefined,
    endDate: filters.endDate as string | undefined,
    projectId: filters.projectId as string | undefined,
    teamId: filters.teamId as string | undefined,
    filter: filters.filter as string | undefined,
  };

  const statistics = await client.getClient().tasks.statistics(params);

  return {
    duration: statistics.duration,
    durationBreak: statistics.durationBreak,
    salaryTotal: statistics.salaryTotal,
    salaryBreak: statistics.salaryBreak,
    expensesTotal: statistics.expensesTotal,
    expensesPaid: statistics.expensesPaid,
    mileage: statistics.mileage,
  };
}

/**
 * Update a task's status flags (paid, billed, billable)
 */
export async function updateTaskStatus(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TaskResponseData> {
  const taskId = this.getNodeParameter('taskId', itemIndex) as string;
  const statusFields = this.getNodeParameter('statusFields', itemIndex, {}) as IDataObject;

  const task = await client.getClient().tasks.updateStatus({
    id: taskId,
    status: statusFields.status as number | undefined,
    paid: statusFields.paid as boolean | undefined,
    unpaid: statusFields.unpaid as boolean | undefined,
    billed: statusFields.billed as boolean | undefined,
    notBilled: statusFields.notBilled as boolean | undefined,
    notBillable: statusFields.notBillable as boolean | undefined,
  });

  return task as unknown as TaskResponseData;
}

/**
 * Update a task's start and end times
 */
export async function updateTaskTimes(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TaskResponseData> {
  const taskId = this.getNodeParameter('taskId', itemIndex) as string;
  const start = this.getNodeParameter('start', itemIndex) as string;
  const end = this.getNodeParameter('end', itemIndex) as string;

  const task = await client.getClient().tasks.updateTimes({
    id: taskId,
    start: normalizeDateTime(start) ?? start,
    end: normalizeDateTime(end) ?? end,
  });

  return task as unknown as TaskResponseData;
}

/**
 * Generate a printable PDF work record for a task
 */
export async function printTask(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<TaskPrintResponseData> {
  const taskId = this.getNodeParameter('taskId', itemIndex) as string;

  const pdfData = await client.getClient().tasks.print(taskId);

  return {
    id: taskId,
    data: Buffer.from(pdfData).toString('base64'),
    dataType: 'base64',
    mimeType: 'application/pdf',
    filename: `task-${taskId}.pdf`,
  };
}
