/**
 * Tests for TimesheetApi helper
 */
import { describe, it, expect, vi } from 'vitest';
import { TimesheetApiClient } from '../../nodes/Timesheet/helpers/TimesheetApi';

function createContext(authentication: string, credentials: Record<string, unknown> = {}) {
  return {
    getNodeParameter: vi.fn().mockReturnValue(authentication),
    getCredentials: vi.fn().mockResolvedValue(credentials),
    helpers: {
      httpRequestWithAuthentication: vi.fn().mockResolvedValue({}),
    },
  };
}

describe('TimesheetApi Helper', () => {
  describe('credential selection', () => {
    it.each([
      ['apiKey', 'timesheetApi'],
      ['oAuth2', 'timesheetOAuth2Api'],
      ['oAuth21', 'timesheetPkceOAuth2Api'],
    ])('signs %s requests with the %s credential', async (authentication, credentialType) => {
      const context = createContext(authentication);

      const client = await TimesheetApiClient.fromExecute(context as any, 0);
      await client.getClient().profile.getProfile();

      expect(context.getNodeParameter).toHaveBeenCalledWith('authentication', 0);
      expect(context.getCredentials).toHaveBeenCalledWith(credentialType);
      expect(context.helpers.httpRequestWithAuthentication).toHaveBeenCalledWith(
        credentialType,
        expect.objectContaining({ method: 'GET', url: 'https://api.timesheet.io/v1/profiles/me' }),
      );
    });

    it('uses the selected authentication for load options', async () => {
      const context = createContext('oAuth2');

      await TimesheetApiClient.fromLoadOptions(context as any);

      expect(context.getNodeParameter).toHaveBeenCalledWith('authentication', 'apiKey');
      expect(context.getCredentials).toHaveBeenCalledWith('timesheetOAuth2Api');
    });

    it('uses the selected authentication for webhook hooks', async () => {
      const context = createContext('oAuth2');

      await TimesheetApiClient.fromHook(context as any);

      expect(context.getNodeParameter).toHaveBeenCalledWith('authentication', 0);
      expect(context.getCredentials).toHaveBeenCalledWith('timesheetOAuth2Api');
    });
  });

  describe('requests', () => {
    it('uses the base URL from the credential without a trailing slash', async () => {
      const context = createContext('apiKey', { baseUrl: 'https://test-api.timesheet.io/' });

      const client = await TimesheetApiClient.fromExecute(context as any, 0);
      await client.getClient().tags.get('tag 1');

      expect(context.helpers.httpRequestWithAuthentication).toHaveBeenCalledWith(
        'timesheetApi',
        expect.objectContaining({ url: 'https://test-api.timesheet.io/v1/tags/tag%201' }),
      );
    });

    it('sends JSON bodies and query parameters', async () => {
      const context = createContext('apiKey');

      const client = await TimesheetApiClient.fromExecute(context as any, 0);
      await client.getClient().tags.list({ limit: 10 });
      await client.getClient().tags.create({ name: 'Billable' });

      const calls = context.helpers.httpRequestWithAuthentication.mock.calls;
      expect(calls[0][1]).toMatchObject({
        method: 'GET',
        url: 'https://api.timesheet.io/v1/tags',
        qs: { limit: 10 },
        json: true,
      });
      expect(calls[1][1]).toMatchObject({
        method: 'POST',
        url: 'https://api.timesheet.io/v1/tags',
        body: { name: 'Billable' },
        json: true,
      });
    });

    it('sends reports requests to the reports API and reads PDFs as binary', async () => {
      const context = createContext('apiKey');

      const client = await TimesheetApiClient.fromExecute(context as any, 0);
      await client.getClient().reports.tasks.getPdf('task-1');

      const options = context.helpers.httpRequestWithAuthentication.mock.calls[0][1];
      expect(options).toMatchObject({
        url: 'https://reports.timesheet.io/v1/tasks/task-1/pdf',
        encoding: 'arraybuffer',
      });
      expect(options.json).toBeUndefined();
    });

    it('reads document XML as text', async () => {
      const context = createContext('apiKey');

      const client = await TimesheetApiClient.fromExecute(context as any, 0);
      await client.getClient().reports.documents.getXml('doc-1');

      expect(context.helpers.httpRequestWithAuthentication.mock.calls[0][1]).toMatchObject({
        url: 'https://reports.timesheet.io/v1/documents/doc-1/xml',
        headers: { Accept: 'application/xml' },
        encoding: 'text',
      });
    });

    it('uploads files as multipart form data', async () => {
      const context = createContext('apiKey');

      const client = await TimesheetApiClient.fromExecute(context as any, 0);
      await client.getClient().expenses.uploadFile('expense-1', {
        file: new Blob(['receipt']),
        fileName: 'receipt.pdf',
      });

      const options = context.helpers.httpRequestWithAuthentication.mock.calls[0][1];
      expect(options.url).toBe('https://api.timesheet.io/v1/expenses/expense-1/file');
      expect(options.body).toBeInstanceOf(FormData);
      expect((options.body as FormData).get('file')).toBeInstanceOf(Blob);
    });

    it('returns the parsed response', async () => {
      const context = createContext('apiKey');
      context.helpers.httpRequestWithAuthentication.mockResolvedValue({ id: 'tag-1' });

      const client = await TimesheetApiClient.fromExecute(context as any, 0);

      await expect(client.getClient().tags.get('tag-1')).resolves.toEqual({ id: 'tag-1' });
    });

    it('loads the next page through the same client', async () => {
      const context = createContext('apiKey');
      context.helpers.httpRequestWithAuthentication
        .mockResolvedValueOnce({ items: [{ id: 'a' }], params: { page: 1, limit: 1, count: 2 } })
        .mockResolvedValueOnce({ items: [{ id: 'b' }], params: { page: 2, limit: 1, count: 2 } });

      const client = await TimesheetApiClient.fromExecute(context as any, 0);
      const first = await client.getClient().tags.search({ limit: 1 });
      const second = await first.nextPage();

      expect(first.hasNextPage).toBe(true);
      expect(second.items).toEqual([{ id: 'b' }]);
      expect(context.helpers.httpRequestWithAuthentication.mock.calls[1][1]).toMatchObject({
        method: 'POST',
        url: 'https://api.timesheet.io/v1/tags/search',
        body: { limit: 1, page: 2 },
      });
    });
  });

  describe('paginate', () => {
    async function createClient() {
      return TimesheetApiClient.fromExecute(createContext('apiKey') as any, 0);
    }

    it('should return limited results when returnAll is false', async () => {
      const client = await createClient();

      const fetchPage = vi.fn().mockImplementation((page: number) => {
        if (page === 1) {
          return Promise.resolve({ items: [1, 2, 3, 4, 5], hasMore: true });
        }
        return Promise.resolve({ items: [6, 7, 8, 9, 10], hasMore: false });
      });

      const result = await client.paginate(fetchPage, { returnAll: false, limit: 3 });

      expect(result).toEqual([1, 2, 3]);
      expect(fetchPage).toHaveBeenCalledTimes(1);
    });

    it('should return all results when returnAll is true', async () => {
      const client = await createClient();

      const fetchPage = vi.fn().mockImplementation((page: number) => {
        if (page === 1) {
          return Promise.resolve({ items: [1, 2, 3], hasMore: true });
        }
        if (page === 2) {
          return Promise.resolve({ items: [4, 5, 6], hasMore: true });
        }
        return Promise.resolve({ items: [7, 8], hasMore: false });
      });

      const result = await client.paginate(fetchPage, { returnAll: true, limit: 100 });

      expect(result).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(fetchPage).toHaveBeenCalledTimes(3);
    });

    it('should stop fetching when limit is reached', async () => {
      const client = await createClient();

      const fetchPage = vi.fn().mockImplementation((page: number) => {
        if (page === 1) {
          return Promise.resolve({ items: [1, 2, 3, 4, 5], hasMore: true });
        }
        if (page === 2) {
          return Promise.resolve({ items: [6, 7, 8, 9, 10], hasMore: true });
        }
        return Promise.resolve({ items: [11, 12], hasMore: false });
      });

      const result = await client.paginate(fetchPage, { returnAll: false, limit: 7 });

      // Should fetch page 1 (5 items), then page 2 to reach limit
      expect(result).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect(fetchPage).toHaveBeenCalledTimes(2);
    });

    it('should handle empty first page', async () => {
      const client = await createClient();

      const fetchPage = vi.fn().mockResolvedValue({ items: [], hasMore: false });

      const result = await client.paginate(fetchPage, { returnAll: true, limit: 100 });

      expect(result).toEqual([]);
      expect(fetchPage).toHaveBeenCalledTimes(1);
    });
  });
});
