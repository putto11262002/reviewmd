export interface Comment {
  id: number;
  comment: string;
  startLine: number;
  endLine: number;
  createdAt: string;
}

export interface ReviewState {
  filePath: string;
  originalContent: string;
  comments: Comment[];
  nextCommentId: number;
}

export interface AddCommentRequest {
  comment: string;
  startLine: number;
  endLine: number;
}

export interface SubmitReviewResponse {
  success: boolean;
  backupPath?: string;
  error?: string;
}
