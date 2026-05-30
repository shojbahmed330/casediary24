export interface ExtractedDoc {
  name: string;
  size: number;
  text: string;
  truncated: boolean;
}

export const ACCEPTED_DOC_TYPES =
  ".pdf,.docx,.txt,.md,.markdown,.json,.csv,.html,.htm,.xml,.log,image/*";