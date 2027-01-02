/** Review state — only present when the API reports one (the current web API does not). */
export type DocumentReviewStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export type ClientDocument = {
  id: string;
  name: string;
  /** documentType (e.g. passport) or MIME type, for display. */
  type: string;
  mimeType?: string;
  uploadedAt: string;
  status?: DocumentReviewStatus;
  /** Case the file is attached to, when known. */
  caseId?: string;
  caseNumber?: string;
  caseTitle?: string;
  url?: string;
  downloadUrl?: string;
  fileUrl?: string;
};
