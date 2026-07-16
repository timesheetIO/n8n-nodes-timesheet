/**
 * Tests for contract template operations
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as contractTemplateOps from '../../nodes/Timesheet/operations/contractTemplate.operations';
import { createMockExecuteFunctions, createMockPage } from '../helpers/mocks';

const mockTemplate = {
  id: 'ct-1',
  organizationId: 'org-1',
  name: 'Full Time DE',
  description: 'Standard German full-time contract',
  workDays: 'MO,TU,WE,TH,FR',
  weeklyHours: 40,
  dailyHours: 8,
  breakMinutesRequired: 30,
  breakThresholdMinutes: 360,
  salaryType: 'monthly',
  vacationDaysAnnual: 30,
  sickLeavePaidDays: 30,
  countryCode: 'DE',
  systemTemplate: false,
  active: true,
  created: 1706533200000,
  lastUpdate: 1706533200000,
};

describe('ContractTemplate Operations', () => {
  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    mockContext = createMockExecuteFunctions();
    mockClient = {
      contractTemplates: {
        create: vi.fn(),
        get: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        list: vi.fn(),
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  describe('createContractTemplate', () => {
    it('should create a contract template with required and additional fields', async () => {
      mockContext.getNodeParameter
        .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
        .mockReturnValueOnce('Full Time DE') // name
        .mockReturnValueOnce({ weeklyHours: 40, countryCode: 'DE' }); // additionalFields

      mockClient.contractTemplates.create.mockResolvedValue(mockTemplate);

      const result = await contractTemplateOps.createContractTemplate.call(
        mockContext,
        mockApiClient,
        0,
      );

      expect(mockClient.contractTemplates.create).toHaveBeenCalledWith(
        'org-1',
        expect.objectContaining({
          name: 'Full Time DE',
          weeklyHours: 40,
          countryCode: 'DE',
        }),
      );
      expect(result.id).toBe('ct-1');
      expect(result.name).toBe('Full Time DE');
    });
  });

  describe('getContractTemplate', () => {
    it('should retrieve a contract template', async () => {
      mockContext.getNodeParameter
        .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
        .mockReturnValueOnce('ct-1'); // templateId

      mockClient.contractTemplates.get.mockResolvedValue(mockTemplate);

      const result = await contractTemplateOps.getContractTemplate.call(
        mockContext,
        mockApiClient,
        0,
      );

      expect(mockClient.contractTemplates.get).toHaveBeenCalledWith('org-1', 'ct-1');
      expect(result.id).toBe('ct-1');
      expect(result.vacationDaysAnnual).toBe(30);
    });
  });

  describe('updateContractTemplate', () => {
    it('should update a contract template', async () => {
      mockContext.getNodeParameter
        .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
        .mockReturnValueOnce('ct-1') // templateId
        .mockReturnValueOnce({ name: 'Full Time DE v2', dailyHours: 7.5 }); // updateFields

      mockClient.contractTemplates.update.mockResolvedValue({
        ...mockTemplate,
        name: 'Full Time DE v2',
        dailyHours: 7.5,
      });

      const result = await contractTemplateOps.updateContractTemplate.call(
        mockContext,
        mockApiClient,
        0,
      );

      expect(mockClient.contractTemplates.update).toHaveBeenCalledWith(
        'org-1',
        'ct-1',
        expect.objectContaining({ name: 'Full Time DE v2', dailyHours: 7.5 }),
      );
      expect(result.name).toBe('Full Time DE v2');
    });
  });

  describe('deleteContractTemplate', () => {
    it('should delete a contract template', async () => {
      mockContext.getNodeParameter
        .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
        .mockReturnValueOnce('ct-1'); // templateId

      mockClient.contractTemplates.delete.mockResolvedValue(undefined);

      const result = await contractTemplateOps.deleteContractTemplate.call(
        mockContext,
        mockApiClient,
        0,
      );

      expect(mockClient.contractTemplates.delete).toHaveBeenCalledWith('org-1', 'ct-1');
      expect(result).toEqual({ success: true, id: 'ct-1' });
    });
  });

  describe('getManyContractTemplates', () => {
    it('should list contract templates with a limit', async () => {
      mockContext.getNodeParameter
        .mockReturnValueOnce({ mode: 'list', value: 'org-1' }) // organizationId
        .mockReturnValueOnce(false) // returnAll
        .mockReturnValueOnce(50); // limit

      mockClient.contractTemplates.list.mockResolvedValue(
        createMockPage([mockTemplate, { ...mockTemplate, id: 'ct-2', name: 'Part Time DE' }]),
      );

      const result = await contractTemplateOps.getManyContractTemplates.call(
        mockContext,
        mockApiClient,
        0,
      );

      expect(mockClient.contractTemplates.list).toHaveBeenCalledWith('org-1', { limit: 50 });
      expect(result).toHaveLength(2);
      expect(result[1].id).toBe('ct-2');
    });
  });
});
