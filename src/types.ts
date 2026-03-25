export type ViewportConfig = {
  name: string;
  width: number;
  height: number;
};

export type AutodocConfig = {
  projectName: string;
  startUrls: string[];
  allowedHosts: string[];
  includePaths: string[];
  excludePaths: string[];
  maxPages: number;
  maxDepth: number;
  viewports: ViewportConfig[];
  authStatePath: string | null;
  waitUntil: "load" | "domcontentloaded" | "networkidle";
};

export type NavigationLink = {
  text: string;
  href: string;
};

export type ActionElement = {
  role: string;
  name: string;
};

export type FormField = {
  label: string;
  type: string;
  required: boolean;
};

export type FormSummary = {
  name: string;
  fields: FormField[];
};

export type InteractionSnapshot = {
  label: string;
  screenshotPath?: string;
  notes: string[];
};

export type PageArtifact = {
  url: string;
  title: string;
  depth: number;
  headings: string[];
  navigation: NavigationLink[];
  actions: ActionElement[];
  forms: FormSummary[];
  notes: string[];
  screenshots: string[];
  interactions: InteractionSnapshot[];
};

export type CrawlArtifact = {
  projectName: string;
  generatedAt: string;
  pages: PageArtifact[];
};
