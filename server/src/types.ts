export type SourceId = 'arbeitnow' | 'greenhouse' | 'lever' | 'ashby';
export type CommercialUse = 'allowed' | 'not_allowed' | 'unknown';

/** Every adapter returns jobs in this shape, whatever the source looks like. */
export interface NormalizedJob {
  source: SourceId;
  externalId: string;
  url: string;
  companyName: string;
  title: string;
  location: string | null;
  remote: boolean | null;
  jobTypes: string[];
  description: string;
  postedAt: Date | null;
}

/** Errors sit beside the jobs, so one broken board does not lose the others. */
export interface FetchResult {
  jobs: NormalizedJob[];
  errors: string[];
}

export interface SourceAdapter {
  id: SourceId;
  name: string;
  commercialUse: CommercialUse;
  /** An aggregator republishes other sites' ads. The company's own ad wins over it. */
  isAggregator: boolean;
  fetchJobs(): Promise<FetchResult>;
}
