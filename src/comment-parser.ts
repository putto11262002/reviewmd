import type { Comment } from "./types.ts";

interface ParsedContent {
  cleanContent: string;
  comments: Comment[];
  nextCommentId: number;
}

/**
 * Parse existing comments from markdown content
 * Extracts <mark data-comment="N">...</mark> and <!-- COMMENT-N: ... -->
 */
export function parseExistingComments(content: string): ParsedContent {
  const lines = content.split('\n');
  const comments: Comment[] = [];
  const cleanLines: string[] = [];
  let maxCommentId = 0;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Check for comment HTML comment: <!-- COMMENT-N: text -->
    const commentMatch = line.match(/^<!--\s*COMMENT-(\d+):\s*(.+?)\s*-->$/);
    if (commentMatch) {
      const commentId = parseInt(commentMatch[1]);
      const commentText = commentMatch[2];

      // Find the corresponding <mark> tag in previous lines
      let startLine = -1;
      let endLine = -1;

      // Search backwards for the opening <mark> tag
      for (let j = i - 1; j >= 0; j--) {
        if (lines[j].includes(`<mark data-comment="${commentId}">`)) {
          startLine = j + 1; // Convert to 1-indexed

          // Find the closing </mark> tag
          for (let k = j; k < i; k++) {
            if (lines[k].includes('</mark>')) {
              endLine = k + 1; // Convert to 1-indexed
              break;
            }
          }
          break;
        }
      }

      if (startLine !== -1 && endLine !== -1) {
        comments.push({
          id: commentId,
          comment: commentText,
          startLine,
          endLine,
          createdAt: new Date().toISOString(),
        });

        maxCommentId = Math.max(maxCommentId, commentId);
      }

      // Don't include the comment line in clean content
      continue;
    }

    // Remove <mark> tags but keep the content
    line = line.replace(/<mark data-comment="\d+">/g, '');
    line = line.replace(/<\/mark>/g, '');

    cleanLines.push(line);
  }

  return {
    cleanContent: cleanLines.join('\n'),
    comments: comments.sort((a, b) => a.id - b.id),
    nextCommentId: maxCommentId + 1,
  };
}
