import type { IExecuteFunctions, IHookFunctions, ILoadOptionsFunctions } from 'n8n-workflow';
import { ApiClient, TimesheetClient, type ApiRequestContext } from '../api';

const DEFAULT_BASE_URL = 'https://api.timesheet.io';
const REPORTS_BASE_URL = 'https://reports.timesheet.io';

/**
 * Credential type for a value of the node's Authentication parameter.
 */
function getCredentialType(authentication: string): string {
  switch (authentication) {
    case 'oAuth2':
      return 'timesheetOAuth2Api';
    case 'oAuth21':
      return 'timesheetPkceOAuth2Api';
    default:
      return 'timesheetApi';
  }
}

export class TimesheetApiClient {
  constructor(private readonly client: TimesheetClient) {}

  /**
   * Builds a client that signs requests with the credential selected in the node.
   */
  static async create(
    context: ApiRequestContext,
    authentication: string,
  ): Promise<TimesheetApiClient> {
    const credentialType = getCredentialType(authentication);
    const credentials = await context.getCredentials(credentialType);
    const baseUrl = ((credentials.baseUrl as string) || DEFAULT_BASE_URL).replace(/\/+$/, '');

    return new TimesheetApiClient(
      new TimesheetClient(
        new ApiClient(context, credentialType, baseUrl),
        new ApiClient(context, credentialType, REPORTS_BASE_URL),
      ),
    );
  }

  static async fromExecute(
    context: IExecuteFunctions,
    itemIndex: number,
  ): Promise<TimesheetApiClient> {
    const authentication = context.getNodeParameter('authentication', itemIndex) as string;
    return TimesheetApiClient.create(context, authentication);
  }

  /**
   * For dynamic dropdowns and resource locators.
   */
  static async fromLoadOptions(context: ILoadOptionsFunctions): Promise<TimesheetApiClient> {
    const authentication = context.getNodeParameter('authentication', 'apiKey') as string;
    return TimesheetApiClient.create(context, authentication);
  }

  /**
   * For webhook lifecycle methods of the trigger node.
   */
  static async fromHook(context: IHookFunctions): Promise<TimesheetApiClient> {
    const authentication = context.getNodeParameter('authentication', 0) as string;
    return TimesheetApiClient.create(context, authentication);
  }

  getClient(): TimesheetClient {
    return this.client;
  }

  /**
   * Helper for paginated list operations
   */
  async paginate<T>(
    fetchPage: (page: number) => Promise<{ items: T[]; hasMore: boolean }>,
    options: { returnAll: boolean; limit: number },
  ): Promise<T[]> {
    const { returnAll, limit } = options;
    const results: T[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore && (returnAll || results.length < limit)) {
      const response = await fetchPage(page);
      results.push(...response.items);
      hasMore = response.hasMore;
      page++;

      if (!returnAll && results.length >= limit) {
        return results.slice(0, limit);
      }
    }

    return results;
  }
}
