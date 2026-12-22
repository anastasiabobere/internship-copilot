import type { SourceId } from '../types.ts';

export interface BoardCompany {
  name: string;
  source: Exclude<SourceId, 'arbeitnow'>;
  /** The company's name in the job board URL. */
  boardToken: string;
}

/**
 * Checked on 2026-12-22: every board responded and belongs to the named company.
 * Always check the owner when adding one. The Greenhouse board "wise", for example,
 * belongs to Horace Mann, not to Wise.
 */
export const companies: BoardCompany[] = [
  // List jobs in Latvia
  { name: 'Lokalise', source: 'greenhouse', boardToken: 'lokalise' },
  { name: 'GoCardless', source: 'greenhouse', boardToken: 'gocardless' },
  { name: 'Wolt', source: 'greenhouse', boardToken: 'wolt' },
  { name: 'n8n', source: 'ashby', boardToken: 'n8n' },

  // Europe and remote
  { name: 'Celonis', source: 'greenhouse', boardToken: 'celonis' },
  { name: 'Cloudflare', source: 'greenhouse', boardToken: 'cloudflare' },
  { name: 'Databricks', source: 'greenhouse', boardToken: 'databricks' },
  { name: 'Datadog', source: 'greenhouse', boardToken: 'datadog' },
  { name: 'Graphcore', source: 'greenhouse', boardToken: 'graphcore' },
  { name: 'Asana', source: 'greenhouse', boardToken: 'asana' },
  { name: 'Dataiku', source: 'greenhouse', boardToken: 'dataiku' },
  { name: 'Stripe', source: 'greenhouse', boardToken: 'stripe' },
  { name: 'MongoDB', source: 'greenhouse', boardToken: 'mongodb' },
  { name: 'Isar Aerospace', source: 'greenhouse', boardToken: 'isaraerospace' },
  { name: 'Snowflake', source: 'ashby', boardToken: 'snowflake' },
  { name: 'Sereact', source: 'ashby', boardToken: 'sereact' },
  { name: 'Helsing', source: 'ashby', boardToken: 'helsing' },
  { name: 'Palantir', source: 'lever', boardToken: 'palantir' },
  { name: 'FINN', source: 'lever', boardToken: 'finn' },
  { name: 'Pigment', source: 'lever', boardToken: 'pigment' },
];

export const companiesOn = (source: BoardCompany['source']) =>
  companies.filter((company) => company.source === source);
