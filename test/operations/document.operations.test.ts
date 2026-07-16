/**
 * Tests for document (invoice) operations
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as documentOps from '../../nodes/Timesheet/operations/document.operations';
import { createMockExecuteFunctions, createMockPage } from '../helpers/mocks';

const mockDocument = {
  id: 'doc-1',
  organizationId: 'org-1',
  name: 'Invoice 2026-001',
  invoiceId: '2026-001',
  customer: 'Acme Corp',
  customerId: 'cust-1',
  date: '2026-07-01',
  dueDate: '2026-07-31',
  total: '1190.00',
  paid: false,
  created: 1706533200000,
  lastUpdate: 1706533200000,
};

describe('Document Operations', () => {
  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    mockContext = createMockExecuteFunctions();
    mockClient = {
      documents: {
        create: vi.fn(),
        get: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        search: vi.fn(),
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  describe('createDocument', () => {
    it('should create a document with core fields and split ID lists', async () => {
      mockContext.getNodeParameter.mockReturnValueOnce({
        name: 'Invoice 2026-001',
        customerId: 'cust-1',
        taskIds: 'task-1, task-2 ,task-3',
      }); // additionalFields

      mockClient.documents.create.mockResolvedValue(mockDocument);

      const result = await documentOps.createDocument.call(mockContext, mockApiClient, 0);

      expect(mockClient.documents.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Invoice 2026-001',
          customerId: 'cust-1',
          taskIds: ['task-1', 'task-2', 'task-3'],
        }),
      );
      expect(result.id).toBe('doc-1');
    });

    it('should merge Custom Fields (JSON) into the payload', async () => {
      mockContext.getNodeParameter.mockReturnValueOnce({
        name: 'Invoice 2026-002',
        customFieldsJson: '{"companyVatId":"DE123456789","isReverseCharge":true}',
      }); // additionalFields

      mockClient.documents.create.mockResolvedValue({ ...mockDocument, id: 'doc-2' });

      await documentOps.createDocument.call(mockContext, mockApiClient, 0);

      expect(mockClient.documents.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Invoice 2026-002',
          companyVatId: 'DE123456789',
          isReverseCharge: true,
        }),
      );
    });

    it('should reject invalid Custom Fields (JSON)', async () => {
      mockContext.getNodeParameter.mockReturnValueOnce({
        customFieldsJson: '{not json',
      }); // additionalFields

      await expect(documentOps.createDocument.call(mockContext, mockApiClient, 0)).rejects.toThrow(
        'Custom Fields (JSON) must be valid JSON',
      );
      expect(mockClient.documents.create).not.toHaveBeenCalled();
    });

    it('should reject a JSON array in Custom Fields (JSON)', async () => {
      mockContext.getNodeParameter.mockReturnValueOnce({
        customFieldsJson: '["not","an","object"]',
      }); // additionalFields

      await expect(documentOps.createDocument.call(mockContext, mockApiClient, 0)).rejects.toThrow(
        'Custom Fields (JSON) must be a JSON object',
      );
      expect(mockClient.documents.create).not.toHaveBeenCalled();
    });
  });

  describe('getDocument', () => {
    it('should retrieve a document', async () => {
      mockContext.getNodeParameter.mockReturnValueOnce('doc-1'); // documentId

      mockClient.documents.get.mockResolvedValue(mockDocument);

      const result = await documentOps.getDocument.call(mockContext, mockApiClient, 0);

      expect(mockClient.documents.get).toHaveBeenCalledWith('doc-1');
      expect(result.id).toBe('doc-1');
      expect(result.total).toBe('1190.00');
    });
  });

  describe('updateDocument', () => {
    it('should update a document', async () => {
      mockContext.getNodeParameter
        .mockReturnValueOnce('doc-1') // documentId
        .mockReturnValueOnce({ paid: true }); // updateFields

      mockClient.documents.update.mockResolvedValue({ ...mockDocument, paid: true });

      const result = await documentOps.updateDocument.call(mockContext, mockApiClient, 0);

      expect(mockClient.documents.update).toHaveBeenCalledWith(
        'doc-1',
        expect.objectContaining({ paid: true }),
      );
      expect(result.paid).toBe(true);
    });
  });

  describe('deleteDocument', () => {
    it('should delete a document', async () => {
      mockContext.getNodeParameter.mockReturnValueOnce('doc-1'); // documentId

      mockClient.documents.delete.mockResolvedValue(undefined);

      const result = await documentOps.deleteDocument.call(mockContext, mockApiClient, 0);

      expect(mockClient.documents.delete).toHaveBeenCalledWith('doc-1');
      expect(result).toEqual({ success: true, id: 'doc-1' });
    });
  });

  describe('getManyDocuments', () => {
    it('should list documents with filters and a limit', async () => {
      mockContext.getNodeParameter
        .mockReturnValueOnce(false) // returnAll
        .mockReturnValueOnce({ organizationId: 'org-1', status: 'open' }) // filters
        .mockReturnValueOnce(50); // limit

      mockClient.documents.search.mockResolvedValue(
        createMockPage([mockDocument, { ...mockDocument, id: 'doc-2' }]),
      );

      const result = await documentOps.getManyDocuments.call(mockContext, mockApiClient, 0);

      // getMany goes through POST /documents/search so every filter (including
      // category) is honored; the plain GET list drops category.
      expect(mockClient.documents.search).toHaveBeenCalledWith(
        expect.objectContaining({ organizationId: 'org-1', status: 'open', limit: 50 }),
      );
      expect(result).toHaveLength(2);
    });
  });
});
