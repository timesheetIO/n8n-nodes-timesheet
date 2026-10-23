import type { Icon, ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';

export class TimesheetOAuth2Api implements ICredentialType {
  name = 'timesheetOAuth2Api';
  extends = ['oAuth2Api'];
  displayName = 'Timesheet OAuth2 API';
  icon: Icon = { light: 'file:../icons/timesheet.svg', dark: 'file:../icons/timesheet.dark.svg' };
  documentationUrl = 'https://api.timesheet.io';
  properties: INodeProperties[] = [
    {
      displayName: 'Grant Type',
      name: 'grantType',
      type: 'hidden',
      default: 'authorizationCode',
    },
    {
      displayName: 'Authorization URL',
      name: 'authUrl',
      type: 'hidden',
      default: 'https://api.timesheet.io/oauth2/auth',
    },
    {
      displayName: 'Access Token URL',
      name: 'accessTokenUrl',
      type: 'hidden',
      default: 'https://api.timesheet.io/oauth2/token',
    },
    {
      displayName: 'Scope',
      name: 'scope',
      type: 'string',
      default: 'read write',
      required: false,
      description: 'OAuth2 scopes (optional)',
    },
    {
      displayName: 'Auth URI Query Parameters',
      name: 'authQueryParameters',
      type: 'hidden',
      default: 'response_type=code',
    },
    {
      displayName: 'Authentication',
      name: 'authentication',
      type: 'hidden',
      default: 'body',
      description: 'Send credentials in request body',
    },
    {
      displayName: 'Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://api.timesheet.io',
      required: false,
      description:
        'Base URL for API requests (default: https://api.timesheet.io, /v1 is appended automatically)',
    },
  ];

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/v1/profiles/me',
      method: 'GET',
    },
  };
}
