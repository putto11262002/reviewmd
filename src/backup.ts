import { mkdirSync, writeFileSync, existsSync } from "fs";
import { dirname, basename, join } from "path";
import { homedir } from "os";
import type { Comment, SubmitReviewResponse } from "./types.ts";

function getBackupDir(): string {
  return join(homedir(), "reviewmd", "backup");
}

function generateBackupPath(originalPath: string): string {
  const backupDir = getBackupDir();
  const fileName = basename(originalPath, ".md");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return join(backupDir, `${fileName}_${timestamp}.md`);
}

function applyCommentsToMarkdown(content: string, comments: Comment[]): string {
  if (comments.length === 0) {
    return content;
  }

  const lines = content.split('\n');

  // Sort comments by endLine DESC (process from bottom to top)
  // This way, inserting comments doesn't affect line numbers above
  const sortedComments = [...comments].sort((a, b) => b.endLine - a.endLine);

  for (const comment of sortedComments) {
    const startIdx = comment.startLine - 1; // Convert to 0-indexed
    const endIdx = comment.endLine - 1;

    // Validate line range
    if (startIdx < 0 || endIdx >= lines.length || startIdx > endIdx) {
      console.warn(`Skipping comment ${comment.id}: invalid line range ${comment.startLine}-${comment.endLine}`);
      continue;
    }

    // Wrap the entire block in <mark> tags
    lines[startIdx] = `<mark data-comment="${comment.id}">` + lines[startIdx];
    lines[endIdx] = lines[endIdx] + `</mark>`;

    // Insert comment HTML comment right after the block (inline)
    const commentLine = `<!-- COMMENT-${comment.id}: ${comment.comment} -->`;
    lines.splice(endIdx + 1, 0, commentLine);
  }

  return lines.join('\n');
}

export async function backupAndWriteReview(
  filePath: string,
  originalContent: string,
  comments: Comment[]
): Promise<SubmitReviewResponse> {
  try {
    // Create backup directory if it doesn't exist
    const backupDir = getBackupDir();
    if (!existsSync(backupDir)) {
      mkdirSync(backupDir, { recursive: true });
    }

    // Generate backup path and save original
    const backupPath = generateBackupPath(filePath);
    writeFileSync(backupPath, originalContent, "utf-8");
    console.log(`📦 Backup saved to: ${backupPath}`);

    // Apply comments to markdown
    const modifiedContent = applyCommentsToMarkdown(originalContent, comments);

    // Write modified content back to original file
    writeFileSync(filePath, modifiedContent, "utf-8");
    console.log(`✅ Review saved to: ${filePath}`);

    return {
      success: true,
      backupPath,
    };
  } catch (error) {
    console.error("Error saving review:", error);
    return {
      success: false,
      error: String(error),
    };
  }
}
