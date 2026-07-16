/**
 * Tests for the operations added by the SDK-completeness audit: task
 * statistics/status/times/print, expense and note file handling, export
 * custom fields, team colleagues/member status, and project bulk member ops.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as taskOps from '../../nodes/Timesheet/operations/task.operations';
import * as expenseOps from '../../nodes/Timesheet/operations/expense.operations';
import * as noteOps from '../../nodes/Timesheet/operations/note.operations';
import * as exportOps from '../../nodes/Timesheet/operations/export.operations';
import * as teamOps from '../../nodes/Timesheet/operations/team.operations';
import * as projectOps from '../../nodes/Timesheet/operations/project.operations';
import { createMockExecuteFunctions, createMockPage } from '../helpers/mocks';

describe('Task extra operations', () => {
  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    mockContext = createMockExecuteFunctions();
    mockClient = {
      tasks: {
        statistics: vi.fn(),
        updateStatus: vi.fn(),
        updateTimes: vi.fn(),
        print: vi.fn(),
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  it('should get task statistics with filters', async () => {
    mockContext.getNodeParameter.mockReturnValueOnce({
      startDate: '2026-07-01',
      endDate: '2026-07-31',
      projectId: 'project-1',
    }); // filters

    mockClient.tasks.statistics.mockResolvedValue({
      duration: 7200,
      durationBreak: 600,
      salaryTotal: '300.00',
      salaryBreak: '25.00',
      expensesTotal: '0',
      expensesPaid: '0',
      mileage: '0',
    });

    const result = await taskOps.getTaskStatistics.call(mockContext, mockApiClient, 0);

    expect(mockClient.tasks.statistics).toHaveBeenCalledWith(
      expect.objectContaining({
        startDate: '2026-07-01',
        endDate: '2026-07-31',
        projectId: 'project-1',
      }),
    );
    expect(result.duration).toBe(7200);
    expect(result.salaryTotal).toBe('300.00');
  });

  it('should update task status flags', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('task-1') // taskId
      .mockReturnValueOnce({ paid: true, billed: true }); // statusFields

    mockClient.tasks.updateStatus.mockResolvedValue({ id: 'task-1', paid: true, billed: true });

    const result = await taskOps.updateTaskStatus.call(mockContext, mockApiClient, 0);

    expect(mockClient.tasks.updateStatus).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'task-1', paid: true, billed: true }),
    );
    expect((result as { id: string }).id).toBe('task-1');
  });

  it('should update task times with normalized datetimes', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('task-1') // taskId
      .mockReturnValueOnce('2026-07-16T09:00:00.000Z') // start
      .mockReturnValueOnce('2026-07-16T10:30:00.000Z'); // end

    mockClient.tasks.updateTimes.mockResolvedValue({ id: 'task-1' });

    await taskOps.updateTaskTimes.call(mockContext, mockApiClient, 0);

    const callArgs = mockClient.tasks.updateTimes.mock.calls[0][0];
    expect(callArgs.id).toBe('task-1');
    expect(callArgs.start).toBeTruthy();
    expect(callArgs.end).toBeTruthy();
    // The API rejects trailing 'Z'; normalized values carry an explicit offset.
    expect(callArgs.start.endsWith('Z')).toBe(false);
    expect(callArgs.end.endsWith('Z')).toBe(false);
  });

  it('should return a printable task PDF as base64', async () => {
    mockContext.getNodeParameter.mockReturnValueOnce('task-1'); // taskId

    const pdfBytes = new TextEncoder().encode('%PDF-1.4 test');
    mockClient.tasks.print.mockResolvedValue(pdfBytes.buffer);

    const result = await taskOps.printTask.call(mockContext, mockApiClient, 0);

    expect(mockClient.tasks.print).toHaveBeenCalledWith('task-1');
    expect(result.dataType).toBe('base64');
    expect(result.mimeType).toBe('application/pdf');
    expect(Buffer.from(result.data, 'base64').toString()).toBe('%PDF-1.4 test');
    expect(result.filename).toBe('task-task-1.pdf');
  });
});

describe('Expense and note file operations', () => {
  const binaryHelpers = {
    assertBinaryData: vi.fn(() => ({ fileName: 'receipt.png', mimeType: 'image/png' })),
    getBinaryDataBuffer: vi.fn(async () => Buffer.from('image-bytes')),
  };

  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockContext = createMockExecuteFunctions({ helpers: binaryHelpers as never });
    mockClient = {
      expenses: {
        updateStatus: vi.fn(),
        uploadFile: vi.fn(),
        getFileUrl: vi.fn(),
      },
      notes: {
        uploadFile: vi.fn(),
        getFileUrl: vi.fn(),
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  it("should update an expense's refunded status", async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('expense-1') // expenseId
      .mockReturnValueOnce(true); // refunded

    mockClient.expenses.updateStatus.mockResolvedValue({ id: 'expense-1', refunded: true });

    const result = await expenseOps.updateExpenseStatus.call(mockContext, mockApiClient, 0);

    expect(mockClient.expenses.updateStatus).toHaveBeenCalledWith({
      id: 'expense-1',
      refunded: true,
    });
    expect(result.refunded).toBe(true);
  });

  it('should upload a receipt file from binary data to an expense', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('expense-1') // expenseId
      .mockReturnValueOnce('data'); // binaryPropertyName

    mockClient.expenses.uploadFile.mockResolvedValue({ id: 'expense-1', fileName: 'receipt.png' });

    const result = await expenseOps.uploadExpenseFile.call(mockContext, mockApiClient, 0);

    expect(binaryHelpers.assertBinaryData).toHaveBeenCalledWith(0, 'data');
    expect(binaryHelpers.getBinaryDataBuffer).toHaveBeenCalledWith(0, 'data');
    const [expenseId, upload] = mockClient.expenses.uploadFile.mock.calls[0];
    expect(expenseId).toBe('expense-1');
    expect(upload.fileName).toBe('receipt.png');
    expect(upload.file).toBeInstanceOf(Blob);
    expect(result.fileName).toBe('receipt.png');
  });

  it('should get an expense file URL', async () => {
    mockContext.getNodeParameter.mockReturnValueOnce('expense-1'); // expenseId

    mockClient.expenses.getFileUrl.mockResolvedValue({ url: 'https://files.test/receipt.png' });

    const result = await expenseOps.getExpenseFileUrl.call(mockContext, mockApiClient, 0);

    expect(result).toEqual({ id: 'expense-1', url: 'https://files.test/receipt.png' });
  });

  it('should upload a file from binary data to a note and get its URL', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('note-1') // noteId
      .mockReturnValueOnce('data'); // binaryPropertyName

    mockClient.notes.uploadFile.mockResolvedValue({ id: 'note-1' });

    await noteOps.uploadNoteFile.call(mockContext, mockApiClient, 0);

    const [noteId, upload] = mockClient.notes.uploadFile.mock.calls[0];
    expect(noteId).toBe('note-1');
    expect(upload.file).toBeInstanceOf(Blob);

    mockContext.getNodeParameter.mockReturnValueOnce('note-1'); // noteId
    mockClient.notes.getFileUrl.mockResolvedValue({ url: 'https://files.test/note.png' });

    const urlResult = await noteOps.getNoteFileUrl.call(mockContext, mockApiClient, 0);
    expect(urlResult).toEqual({ id: 'note-1', url: 'https://files.test/note.png' });
  });
});

describe('Export custom field operations', () => {
  const mockField = {
    id: 'cf-1',
    name: 'Cost Center',
    customType: 'text',
    customValue: 'CC-42',
    scope: 'TASK',
    defaultPosition: 3,
    created: 1706533200000,
    lastUpdate: 1706533200000,
  };

  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    mockContext = createMockExecuteFunctions();
    mockClient = {
      reports: {
        export: {
          listCustomFields: vi.fn(),
          createCustomField: vi.fn(),
          getCustomField: vi.fn(),
          updateCustomField: vi.fn(),
          deleteCustomField: vi.fn(),
        },
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  it('should list custom fields with a scope filter', async () => {
    mockContext.getNodeParameter.mockReturnValueOnce('TASK'); // scope

    mockClient.reports.export.listCustomFields.mockResolvedValue({
      fields: [mockField],
      scope: 'TASK',
    });

    const result = await exportOps.getCustomFields.call(mockContext, mockApiClient, 0);

    expect(mockClient.reports.export.listCustomFields).toHaveBeenCalledWith('TASK');
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Cost Center');
  });

  it('should list all custom fields when no scope is selected', async () => {
    mockContext.getNodeParameter.mockReturnValueOnce(''); // scope

    mockClient.reports.export.listCustomFields.mockResolvedValue({ fields: [] });

    await exportOps.getCustomFields.call(mockContext, mockApiClient, 0);

    expect(mockClient.reports.export.listCustomFields).toHaveBeenCalledWith(undefined);
  });

  it('should create a custom field', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('Cost Center') // name
      .mockReturnValueOnce('text') // customType
      .mockReturnValueOnce('TASK') // scope
      .mockReturnValueOnce({ customValue: 'CC-42', defaultPosition: 3 }); // additionalFields

    mockClient.reports.export.createCustomField.mockResolvedValue(mockField);

    const result = await exportOps.createCustomField.call(mockContext, mockApiClient, 0);

    expect(mockClient.reports.export.createCustomField).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Cost Center',
        customType: 'text',
        scope: 'TASK',
        customValue: 'CC-42',
        defaultPosition: 3,
      }),
    );
    expect(result.id).toBe('cf-1');
  });

  it('should update and delete a custom field', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('cf-1') // fieldId
      .mockReturnValueOnce({ name: 'Cost Center v2' }); // updateFields

    mockClient.reports.export.updateCustomField.mockResolvedValue({
      ...mockField,
      name: 'Cost Center v2',
    });

    const updated = await exportOps.updateCustomField.call(mockContext, mockApiClient, 0);
    expect(mockClient.reports.export.updateCustomField).toHaveBeenCalledWith(
      'cf-1',
      expect.objectContaining({ name: 'Cost Center v2' }),
    );
    expect(updated.name).toBe('Cost Center v2');

    mockContext.getNodeParameter.mockReturnValueOnce('cf-1'); // fieldId
    mockClient.reports.export.deleteCustomField.mockResolvedValue(undefined);

    const deleted = await exportOps.deleteCustomField.call(mockContext, mockApiClient, 0);
    expect(mockClient.reports.export.deleteCustomField).toHaveBeenCalledWith('cf-1');
    expect(deleted).toEqual({ success: true, id: 'cf-1' });
  });
});

describe('Team colleagues and member status', () => {
  const mockColleague = {
    uid: 'user-2',
    email: 'colleague@acme.test',
    displayName: 'Colleague One',
    initials: 'CO',
    deleted: false,
  };

  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    mockContext = createMockExecuteFunctions();
    mockClient = {
      teams: {
        getColleagues: vi.fn(),
        getMemberStatus: vi.fn(),
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  it('should get colleagues', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce(false) // returnAll
      .mockReturnValueOnce(50); // limit

    mockClient.teams.getColleagues.mockResolvedValue(createMockPage([mockColleague]));

    const result = await teamOps.getColleagues.call(mockContext, mockApiClient, 0);

    expect(mockClient.teams.getColleagues).toHaveBeenCalledWith({ limit: 50 });
    expect(result).toHaveLength(1);
    expect(result[0].uid).toBe('user-2');
  });

  it('should get member status with filters', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce(false) // returnAll
      .mockReturnValueOnce({ organizationId: 'org-1', status: 'active' }) // filters
      .mockReturnValueOnce(50); // limit

    mockClient.teams.getMemberStatus.mockResolvedValue(createMockPage([mockColleague]));

    const result = await teamOps.getMemberStatus.call(mockContext, mockApiClient, 0);

    expect(mockClient.teams.getMemberStatus).toHaveBeenCalledWith(
      expect.objectContaining({ organizationId: 'org-1', status: 'active', limit: 50 }),
    );
    expect(result).toHaveLength(1);
  });
});

describe('Project bulk member operations', () => {
  let mockContext: any;
  let mockClient: any;
  let mockApiClient: any;

  beforeEach(() => {
    mockContext = createMockExecuteFunctions();
    mockClient = {
      projects: {
        updateMembers: vi.fn(),
        batchAddMembers: vi.fn(),
        batchRemoveMembers: vi.fn(),
      },
    };
    mockApiClient = { getClient: () => mockClient };
  });

  it('should replace the member registration list from JSON', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('project-1') // projectId
      .mockReturnValueOnce('[{"user":"user-1","role":"member"}]'); // registrationsJson

    mockClient.projects.updateMembers.mockResolvedValue(undefined);

    const result = await projectOps.updateProjectMembers.call(mockContext, mockApiClient, 0);

    expect(mockClient.projects.updateMembers).toHaveBeenCalledWith('project-1', [
      { user: 'user-1', role: 'member' },
    ]);
    expect(result).toEqual({ success: true, id: 'project-1', count: 1 });
  });

  it('should batch add members from JSON', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('project-1') // projectId
      .mockReturnValueOnce('[{"email":"a@acme.test"},{"email":"b@acme.test"}]'); // membersJson

    mockClient.projects.batchAddMembers.mockResolvedValue(undefined);

    const result = await projectOps.batchAddProjectMembers.call(mockContext, mockApiClient, 0);

    expect(mockClient.projects.batchAddMembers).toHaveBeenCalledWith('project-1', [
      { email: 'a@acme.test' },
      { email: 'b@acme.test' },
    ]);
    expect(result).toEqual({ success: true, id: 'project-1', count: 2 });
  });

  it('should reject invalid JSON for bulk member operations', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('project-1') // projectId
      .mockReturnValueOnce('{not json'); // membersJson

    await expect(
      projectOps.batchAddProjectMembers.call(mockContext, mockApiClient, 0),
    ).rejects.toThrow('Members (JSON) must be valid JSON');
    expect(mockClient.projects.batchAddMembers).not.toHaveBeenCalled();
  });

  it('should batch remove members from a comma-separated list', async () => {
    mockContext.getNodeParameter
      .mockReturnValueOnce('project-1') // projectId
      .mockReturnValueOnce('pm-1, pm-2 ,pm-3'); // memberIds

    mockClient.projects.batchRemoveMembers.mockResolvedValue(undefined);

    const result = await projectOps.batchRemoveProjectMembers.call(mockContext, mockApiClient, 0);

    expect(mockClient.projects.batchRemoveMembers).toHaveBeenCalledWith('project-1', [
      'pm-1',
      'pm-2',
      'pm-3',
    ]);
    expect(result).toEqual({ success: true, id: 'project-1', count: 3 });
  });
});
