export interface Artwork {
  slug: string;
  title: string;
  medium: string;
  image: string;
  description: string;
  date: string;
  tags: string[];
}

export interface Photograph {
  slug: string;
  title: string;
  category: string;
  image: string;
}

export interface Poem {
  slug: string;
  title: string;
  date: string;
  content: string;
}

export interface ResearchProject {
  slug: string;
  title: string;
  venue: string;
  org: string;
  dates: string;
  authors?: string[];
  tags: string[];
  abstract: string;
  keyFindings: string[];
  story?: string[];
  pdfUrl?: string;
}
