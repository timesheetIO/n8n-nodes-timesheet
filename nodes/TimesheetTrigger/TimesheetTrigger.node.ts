import type {
  IHookFunctions,
  IWebhookFunctions,
  INodeType,
  INodeTypeDescription,
  IWebhookResponseData,
} from 'n8n-workflow';

import { createHmac, timingSafeEqual } from 'crypto';

import { TimesheetApiClient } from '../Timesheet/helpers/TimesheetApi';
import type { CreatedWebhook } from '../Timesheet/types';

/** Maximum accepted age of a delivery, bounding replay of a captured request. */
const SIGNATURE_TOLERANCE_SECONDS = 300;

/**
 * Checks the HMAC signature on an incoming delivery.
 *
 * The signed material is `"{timestamp}.{raw body}"`, so the timestamp cannot be moved
 * without invalidating the signature, which is what makes the age check meaningful. Any
 * of the node's secrets is a legitimate signer, since every webhook it registered posts
 * to this same URL.
 *
 * This duplicates `verifyWebhookSignature` from @timesheet/sdk rather than importing it,
 * so the node keeps building against the published SDK. Switch to the SDK helper once
 * the dependency moves to a release that exports it.
 */
function isSignatureValid(context: IWebhookFunctions, secrets: string[]): boolean {
  const headers = context.getHeaderData() as Record<string, string | undefined>;
  const signature = headers['x-webhook-signature'];
  const timestamp = headers['x-webhook-timestamp'];

  if (!signature || !timestamp) {
    return false;
  }

  const sentAt = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(sentAt)) {
    return false;
  }
  if (Math.abs(Math.floor(Date.now() / 1000) - sentAt) > SIGNATURE_TOLERANCE_SECONDS) {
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

  const signed = Buffer.concat([Buffer.from(`${sentAt}.`, 'utf8'), rawBody]);
  const provided = Buffer.from(signature, 'utf8');

  return secrets.some((secret) => {
    const expected = Buffer.from(
      `sha256=${createHmac('sha256', secret).update(signed).digest('hex')}`,
      'utf8',
    );
    return provided.length === expected.length && timingSafeEqual(provided, expected);
  });
}

export class TimesheetTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Timesheet Trigger',
    name: 'timesheetTrigger',
    icon: 'file:timesheet.svg',
    group: ['trigger'],
    version: 1,
    subtitle: '={{$parameter["events"].join(", ")}}',
    description: 'Starts the workflow when timesheet.io events occur',
    defaults: {
      name: 'Timesheet Trigger',
    },
    inputs: [],
    outputs: ['main'],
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
        name: 'timesheetOAuth21Api',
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
            name: 'Todo Create',
            value: 'todo.create',
            description: 'Triggered when a todo is created',
          },
          {
            name: 'Todo Update',
            value: 'todo.update',
            description: 'Triggered when a todo is updated',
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
            name: 'Rate Create',
            value: 'rate.create',
            description: 'Triggered when a rate is created',
          },
          {
            name: 'Rate Update',
            value: 'rate.update',
            description: 'Triggered when a rate is updated',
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
          } catch {
            // Webhook doesn't exist anymore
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
          throw new Error('Webhook URL could not be determined');
        }

        const events = this.getNodeParameter('events') as string[];
        const webhookData = this.getWorkflowStaticData('node');

        const client = await TimesheetApiClient.fromHook(this);
        const webhookIds: string[] = [];
        const webhookSecrets: string[] = [];

        // Create a webhook for each selected event
        for (const event of events) {
          try {
            const webhook = (await client.getClient().webhooks.create({
              target: webhookUrl,
              event,
            })) as CreatedWebhook;
            webhookIds.push(webhook.id);
            // Returned only here, so capture it now for delivery verification.
            if (webhook.secret) {
              webhookSecrets.push(webhook.secret);
            }
          } catch (error) {
            // Clean up any webhooks we created before the error
            for (const webhookId of webhookIds) {
              try {
                await client.getClient().webhooks.delete(webhookId);
              } catch {
                // Ignore deletion errors
              }
            }
            throw error;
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
          } catch {
            // Ignore errors if webhook is already deleted
          }
        }

        // Clear webhook data
        delete webhookData.webhookIds;
        delete webhookData.webhookSecrets;
        return true;
      },
    },
  };

  // eslint-disable-next-line @typescript-eslint/require-await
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
