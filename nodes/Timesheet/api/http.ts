import type {
  IDataObject,
  IExecuteFunctions,
  IHookFunctions,
  IHttpRequestMethods,
  IHttpRequestOptions,
  ILoadOptionsFunctions,
} from 'n8n-workflow';

export type ApiRequestContext = IExecuteFunctions | ILoadOptionsFunctions | IHookFunctions;

export interface ApiRequestConfig {
  method: IHttpRequestMethods;
  url: string;
  params?: unknown;
  data?: unknown;
  headers?: Record<string, string>;
  responseType?: 'arraybuffer' | 'text';
}

/**
 * Sends Timesheet API requests through n8n's authenticated request helper. The selected
 * credential signs every request, and n8n refreshes OAuth2 tokens when they expire.
 * Failed requests reject with a NodeApiError carrying the HTTP status and response body.
 */
export class ApiClient {
  constructor(
    private readonly context: ApiRequestContext,
    private readonly credentialType: string,
    private readonly baseUrl: string,
  ) {}

  async request<T>(config: ApiRequestConfig): Promise<T> {
    const options: IHttpRequestOptions = {
      method: config.method,
      url: `${this.baseUrl}${config.url}`,
      qs: config.params as IDataObject | undefined,
      body: config.data as IHttpRequestOptions['body'],
      headers: config.headers,
    };

    if (config.responseType) {
      options.encoding = config.responseType;
    } else {
      options.json = true;
    }

    return (await this.context.helpers.httpRequestWithAuthentication.call(
      this.context,
      this.credentialType,
      options,
    )) as T;
  }

  async get<T, P = Record<string, unknown>>(path: string, params?: P): Promise<T> {
    return this.request<T>({ method: 'GET', url: path, params });
  }

  async post<T, P = Record<string, unknown>>(path: string, data?: unknown, params?: P): Promise<T> {
    return this.request<T>({ method: 'POST', url: path, data, params });
  }

  async put<T, P = Record<string, unknown>>(path: string, data?: unknown, params?: P): Promise<T> {
    return this.request<T>({ method: 'PUT', url: path, data, params });
  }

  async delete<T, P = Record<string, unknown>>(
    path: string,
    params?: P,
    data?: unknown,
  ): Promise<T> {
    return this.request<T>({ method: 'DELETE', url: path, data, params });
  }

  /**
   * Multipart upload. The FormData body sets its own boundary content type.
   */
  async postMultipart<T>(path: string, formData: FormData): Promise<T> {
    return this.request<T>({ method: 'POST', url: path, data: formData });
  }
}
