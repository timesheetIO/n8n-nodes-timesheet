import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import type { TimesheetApiClient } from '../helpers/TimesheetApi';

/**
 * Document (invoice/timesheet document) response data.
 *
 * The document model carries 100+ optional presentation and e-invoice fields;
 * responses are passed through as-is instead of remapping every field.
 */
export type DocumentResponseData = IDataObject & { id: string };

/**
 * Core fields exposed as first-class options; everything beyond them can be
 * supplied through the `customFieldsJson` passthrough, which is merged into
 * the request payload.
 */
function buildDocumentPayload(
  this: IExecuteFunctions,
  fields: IDataObject,
  itemIndex: number,
): IDataObject {
  const payload: IDataObject = {
    organizationId: fields.organizationId,
    category: fields.category,
    name: fields.name,
    date: fields.date,
    invoiceId: fields.invoiceId,
    headline: fields.headline,
    description: fields.description,
    terms: fields.terms,
    customer: fields.customer,
    customerId: fields.customerId,
    templateId: fields.templateId,
    dueDate: fields.dueDate,
    paymentTermDays: fields.paymentTermDays,
    paid: fields.paid,
    approved: fields.approved,
    taskIds: splitIds(fields.taskIds as string | undefined),
    expenseIds: splitIds(fields.expenseIds as string | undefined),
    noteIds: splitIds(fields.noteIds as string | undefined),
  };

  const customFieldsJson = fields.customFieldsJson as string | undefined;
  if (customFieldsJson !== undefined && customFieldsJson !== '' && customFieldsJson !== '{}') {
    let custom: unknown;
    try {
      custom = JSON.parse(customFieldsJson);
    } catch {
      throw new NodeOperationError(this.getNode(), 'Custom Fields (JSON) must be valid JSON', {
        itemIndex,
      });
    }
    if (custom === null || typeof custom !== 'object' || Array.isArray(custom)) {
      throw new NodeOperationError(
        this.getNode(),
        'Custom Fields (JSON) must be a JSON object of document fields',
        { itemIndex },
      );
    }
    Object.assign(payload, custom as IDataObject);
  }

  return payload;
}

function splitIds(value: string | undefined): string[] | undefined {
  if (value === undefined || value.trim() === '') {
    return undefined;
  }
  return value
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0);
}

/**
 * Create a new document
 */
export async function createDocument(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<DocumentResponseData> {
  const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {});
  const payload = buildDocumentPayload.call(this, additionalFields, itemIndex);

  const document = await client.getClient().documents.create(payload);

  return document as unknown as DocumentResponseData;
}

/**
 * Get a document by ID
 */
export async function getDocument(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<DocumentResponseData> {
  const documentId = this.getNodeParameter('documentId', itemIndex) as string;

  const document = await client.getClient().documents.get(documentId);

  return document as unknown as DocumentResponseData;
}

/**
 * Update a document
 */
export async function updateDocument(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<DocumentResponseData> {
  const documentId = this.getNodeParameter('documentId', itemIndex) as string;
  const updateFields = this.getNodeParameter('updateFields', itemIndex, {});
  const payload = buildDocumentPayload.call(this, updateFields, itemIndex);

  const document = await client.getClient().documents.update(documentId, payload);

  return document as unknown as DocumentResponseData;
}

/**
 * Delete a document
 */
export async function deleteDocument(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<{ success: boolean; id: string }> {
  const documentId = this.getNodeParameter('documentId', itemIndex) as string;

  await client.getClient().documents.delete(documentId);

  return {
    success: true,
    id: documentId,
  };
}

/**
 * Get many documents with optional filters and pagination
 */
export async function getManyDocuments(
  this: IExecuteFunctions,
  client: TimesheetApiClient,
  itemIndex: number,
): Promise<DocumentResponseData[]> {
  const returnAll = this.getNodeParameter('returnAll', itemIndex, false);
  const filters = this.getNodeParameter('filters', itemIndex, {});

  const params = {
    organizationId: filters.organizationId as string | undefined,
    category: filters.category as number | undefined,
    type: filters.type as number | undefined,
    status: filters.status as string | undefined,
    template: filters.template as boolean | undefined,
    limit: returnAll ? undefined : this.getNodeParameter('limit', itemIndex, 50),
  };

  // POST /documents/search honors every DocumentListParams filter (the plain
  // GET list drops `category`), so getMany always goes through search.
  const page = await client.getClient().documents.search(params);

  const documents = returnAll ? [] : page.items.slice(0, params.limit);

  if (returnAll) {
    let currentPage = page;
    documents.push(...currentPage.items);

    while (currentPage.hasNextPage) {
      currentPage = await currentPage.nextPage();
      documents.push(...currentPage.items);
    }
  }

  return documents.map((document) => document as unknown as DocumentResponseData);
}
