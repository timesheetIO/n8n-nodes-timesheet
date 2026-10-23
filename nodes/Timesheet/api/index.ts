/**
 * Timesheet API client used by the nodes.
 *
 * Ported from @timesheet/sdk (packages/sdk/timesheet-typescript): same resources, models
 * and endpoints, but requests go through n8n's request helper instead of axios, so the
 * package ships without runtime dependencies as n8n Cloud requires.
 */
import type { ApiClient } from './http';
import {
  AbsenceResource,
  AbsenceTypeResource,
  AutomationResource,
  ContractResource,
  ContractTemplateResource,
  DocumentResource,
  ExpenseResource,
  NoteResource,
  OrganizationResource,
  PauseResource,
  ProfileResource,
  ProjectResource,
  RateResource,
  ReportsClient,
  SettingsResource,
  TagResource,
  TaskResource,
  TeamResource,
  TimerResource,
  TodoResource,
  WebhookResource,
} from './resources';

export * from './models';
export { ApiClient } from './http';
export type { ApiRequestContext } from './http';
export { verifyWebhookSignature } from './webhooks';

export class TimesheetClient {
  public readonly organizations: OrganizationResource;
  public readonly teams: TeamResource;
  public readonly projects: ProjectResource;
  public readonly tasks: TaskResource;
  public readonly rates: RateResource;
  public readonly tags: TagResource;
  public readonly expenses: ExpenseResource;
  public readonly notes: NoteResource;
  public readonly pauses: PauseResource;
  public readonly profile: ProfileResource;
  public readonly settings: SettingsResource;
  public readonly automations: AutomationResource;
  public readonly documents: DocumentResource;
  public readonly timer: TimerResource;
  public readonly todos: TodoResource;
  public readonly webhooks: WebhookResource;
  public readonly absences: AbsenceResource;
  public readonly absenceTypes: AbsenceTypeResource;
  public readonly contracts: ContractResource;
  public readonly contractTemplates: ContractTemplateResource;

  /** Reports API (reports.timesheet.io): PDFs, exports and report data. */
  public readonly reports: ReportsClient;

  constructor(api: ApiClient, reportsApi: ApiClient) {
    this.organizations = new OrganizationResource(api);
    this.teams = new TeamResource(api);
    this.projects = new ProjectResource(api);
    this.tasks = new TaskResource(api);
    this.rates = new RateResource(api);
    this.tags = new TagResource(api);
    this.expenses = new ExpenseResource(api);
    this.notes = new NoteResource(api);
    this.pauses = new PauseResource(api);
    this.profile = new ProfileResource(api);
    this.settings = new SettingsResource(api);
    this.automations = new AutomationResource(api);
    this.documents = new DocumentResource(api);
    this.timer = new TimerResource(api);
    this.todos = new TodoResource(api);
    this.webhooks = new WebhookResource(api);
    this.absences = new AbsenceResource(api);
    this.absenceTypes = new AbsenceTypeResource(api);
    this.contracts = new ContractResource(api);
    this.contractTemplates = new ContractTemplateResource(api);
    this.reports = new ReportsClient(reportsApi);
  }
}
