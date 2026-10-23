import type {
  IHookFunctions,
  IWebhookFunctions,
  INodeType,
  INodeTypeDescription,
  IWebhookResponseData,
  JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { verifyWebhookSignature, type WebhookCreateResponse } from '../Timesheet/api';

import { TimesheetApiClient } from '../Timesheet/helpers/TimesheetApi';

/**
 * Checks the HMAC signature on an incoming delivery.
 *
 * The crypto, timestamp parsing and replay window live in `verifyWebhookSignature`; what
 * stays here is the n8n-specific part: pulling the raw body off the request, and trying
 * each stored secret. Any of them is a legitimate signer, since every webhook this node
 * registered posts to the same URL.
 */
function isSignatureValid(context: IWebhookFunctions, secrets: string[]): boolean {
  const headers = context.getHeaderData() as Record<string, string | undefined>;
  const signature = headers['x-webhook-signature'];
  const timestamp = headers['x-webhook-timestamp'];

  if (!signature || !timestamp) {
    return false;
  }

  // n8n augments the request with the buffered body. Narrowed to the one field used,
  // since the express types are not resolvable from this package.
  const request = context.getRequestObject() as unknown as { rawBody?: Buffer };
  const rawBody = request.rawBody;
  if (!rawBody) {
    // This deployment did not buffer the body, so the exact signed bytes are gone. They
    // cannot be rebuilt from the parsed object: the API escapes <, > and & as unicode
    // sequences that JSON.stringify does not emit, so any payload containing one would
    // fail. Pass the delivery through unverified, as before signatures existed, rather
    // than dropping every event.
    return true;
  }

  return secrets.some((secret) =>
    verifyWebhookSignature({ payload: rawBody, signature, timestamp, secret }),
  );
}

export class TimesheetTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Timesheet Trigger',
    name: 'timesheetTrigger',
    icon: { light: 'file:../../icons/timesheet.svg', dark: 'file:../../icons/timesheet.dark.svg' },
    group: ['trigger'],
    version: 1,
    subtitle: '={{$parameter["events"].join(", ")}}',
    description: 'Starts the workflow when timesheet.io events occur',
    defaults: {
      name: 'Timesheet Trigger',
    },
    inputs: [],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: 'timesheetApi',
        required: true,
        displayOptions: {
          show: {
            authentication: ['apiKey'],
          },
        },
      },
      {
        name: 'timesheetOAuth2Api',
        required: true,
        displayOptions: {
          show: {
            authentication: ['oAuth2'],
          },
        },
      },
      {
        name: 'timesheetPkceOAuth2Api',
        required: true,
        displayOptions: {
          show: {
            authentication: ['oAuth21'],
          },
        },
      },
    ],
    webhooks: [
      {
        name: 'default',
        httpMethod: 'POST',
        responseMode: 'onReceived',
        path: 'webhook',
      },
    ],
    properties: [
      {
        displayName: 'Authentication',
        name: 'authentication',
        type: 'options',
        options: [
          {
            name: 'API Key',
            value: 'apiKey',
          },
          {
            name: 'OAuth2',
            value: 'oAuth2',
          },
          {
            name: 'OAuth 2.1 (PKCE)',
            value: 'oAuth21',
          },
        ],
        default: 'apiKey',
      },
      {
        displayName: 'Events',
        name: 'events',
        type: 'multiOptions',
        required: true,
        default: [],
        description: 'The events to listen to',
        options: [
          {
            name: 'Project Create',
            value: 'project.create',
            description: 'Triggered when a project is created',
          },
          {
            name: 'Project Update',
            value: 'project.update',
            description: 'Triggered when a project is updated',
          },
          {
            name: 'Rate Create',
            value: 'rate.create',
            description: 'Triggered when a rate is created',
          },
          {
            name: 'Rate Update',
            value: 'rate.update',
            description: 'Triggered when a rate is updated',
          },
          {
            name: 'Tag Create',
            value: 'tag.create',
            description: 'Triggered when a tag is created',
          },
          {
            name: 'Tag Update',
            value: 'tag.update',
            description: 'Triggered when a tag is updated',
          },
          {
            name: 'Task Create',
            value: 'task.create',
            description: 'Triggered when a task is created',
          },
          {
            name: 'Task Update',
            value: 'task.update',
            description: 'Triggered when a task is updated',
          },
          {
            name: 'Team Create',
            value: 'team.create',
            description: 'Triggered when a team is created',
          },
          {
            name: 'Team Update',
            value: 'team.update',
            description: 'Triggered when a team is updated',
          },
          {
            name: 'Timer Pause',
            value: 'timer.pause',
            description: 'Triggered when a timer is paused',
          },
          {
            name: 'Timer Resume',
            value: 'timer.resume',
            description: 'Triggered when a timer is resumed',
          },
          {
            name: 'Timer Start',
            value: 'timer.start',
            description: 'Triggered when a timer is started',
          },
          {
            name: 'Timer Stop',
            value: 'timer.stop',
            description: 'Triggered when a timer is stopped',
          },
          {
            name: 'Todo Create',
            value: 'todo.create',
            description: 'Triggered when a todo is created',
          },
          {
            name: 'Todo Update',
            value: 'todo.update',
            description: 'Triggered when a todo is updated',
          },
        ],
      },
    ],
  };

  webhookMethods = {
    default: {
      async checkExists(this: IHookFunctions): Promise<boolean> {
        const webhookData = this.getWorkflowStaticData('node');
        const webhookUrl = this.getNodeWebhookUrl('default');
        const events = this.getNodeParameter('events') as string[];

        if (webhookData.webhookIds === undefined) {
          return false;
        }

        // Registrations made before signing secrets existed have none stored, and the API
        // only returns a secret at creation. Report them as missing so they are recreated
        // once and start verifying. The check is for the key being absent, not empty: a
        // server without per-webhook secrets stores an empty array, and treating that as
        // missing would re-register on every activation forever.
        if (webhookData.webhookSecrets === undefined) {
          return false;
        }

        const client = await TimesheetApiClient.fromHook(this);
        const webhookIds = webhookData.webhookIds as string[];

        // Check if all registered webhooks still exist
        for (const webhookId of webhookIds) {
          try {
            const webhook = await client.getClient().webhooks.get(webhookId);
            // Verify webhook still points to our URL
            if (webhook.target !== webhookUrl) {
              return false;
            }
          } catch (error) {
            // Gone or unreachable: report missing so it is registered again
            this.logger.debug(`Timesheet webhook ${webhookId} not found`, { error });
            return false;
          }
        }

        // Check if we have webhooks for all selected events
        if (webhookIds.length !== events.length) {
          return false;
        }

        return true;
      },

      async create(this: IHookFunctions): Promise<boolean> {
        const webhookUrl = this.getNodeWebhookUrl('default');
        if (!webhookUrl) {
          throw new NodeOperationError(this.getNode(), 'Webhook URL could not be determined');
        }

        const events = this.getNodeParameter('events') as string[];
        const webhookData = this.getWorkflowStaticData('node');

        const client = await TimesheetApiClient.fromHook(this);
        const webhookIds: string[] = [];
        const webhookSecrets: string[] = [];

        // Create a webhook for each selected event
        for (const event of events) {
          try {
            const webhook: WebhookCreateResponse = await client.getClient().webhooks.create({
              target: webhookUrl,
              event,
            });
            webhookIds.push(webhook.id);
            // Returned only here, so capture it now for delivery verification. The guard
            // is deliberate despite `secret` being typed as required: a server predating
            // per-webhook secrets omits it.
            if (webhook.secret) {
              webhookSecrets.push(webhook.secret);
            }
          } catch (error) {
            // Clean up any webhooks we created before the error
            for (const webhookId of webhookIds) {
              try {
                await client.getClient().webhooks.delete(webhookId);
              } catch (cleanupError) {
                this.logger.warn(`Could not remove Timesheet webhook ${webhookId}`, {
                  error: cleanupError,
                });
              }
            }
            throw new NodeApiError(this.getNode(), error as JsonObject);
          }
        }

        webhookData.webhookIds = webhookIds;
        // Stored even when empty, both to record that secrets were asked for and to keep
        // verification all-or-nothing: a partial set would drop the unsigned deliveries.
        webhookData.webhookSecrets =
          webhookSecrets.length === webhookIds.length ? webhookSecrets : [];
        return true;
      },

      async delete(this: IHookFunctions): Promise<boolean> {
        const webhookData = this.getWorkflowStaticData('node');
        const webhookIds = webhookData.webhookIds as string[] | undefined;

        if (!webhookIds || webhookIds.length === 0) {
          return true;
        }

        const client = await TimesheetApiClient.fromHook(this);

        // Delete all registered webhooks
        for (const webhookId of webhookIds) {
          try {
            await client.getClient().webhooks.delete(webhookId);
          } catch (error) {
            // Usually already deleted on the Timesheet side
            this.logger.debug(`Could not delete Timesheet webhook ${webhookId}`, { error });
          }
        }

        // Clear webhook data
        delete webhookData.webhookIds;
        delete webhookData.webhookSecrets;
        return true;
      },
    },
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const bodyData = this.getBodyData();
    const events = this.getNodeParameter('events') as string[];
    const webhookData = this.getWorkflowStaticData('node');
    const secrets = (webhookData.webhookSecrets as string[] | undefined) ?? [];

    // Reject forged deliveries. Any of this node's secrets is a legitimate signer, since
    // every one of its webhooks posts to this same URL.
    if (secrets.length > 0 && !isSignatureValid(this, secrets)) {
      return { workflowData: [[]] };
    }

    // Extract event type from the webhook payload
    const eventType = (bodyData.event || bodyData.type || '') as string;

    // Only process if this event is one we're listening for
    if (eventType && events.includes(eventType)) {
      return {
        workflowData: [
          [
            {
              json: bodyData,
            },
          ],
        ],
      };
    }

    // Return empty if event doesn't match our filters
    return {
      workflowData: [[]],
    };
  }
}
