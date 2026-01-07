import { readFileSync } from "fs";
import { join } from "path";
import type { Comment, ReviewState, AddCommentRequest } from "./types.ts";
import { backupAndWriteReview } from "./backup.ts";
import { renderMarkdownWithLineNumbers } from "./line-renderer.ts";
import { parseExistingComments } from "./comment-parser.ts";

let state: ReviewState;

function initState(filePath: string): void {
  const rawContent = readFileSync(filePath, "utf-8");

  // Parse existing comments from the markdown
  const { cleanContent, comments, nextCommentId } = parseExistingComments(rawContent);

  state = {
    filePath,
    originalContent: cleanContent,
    comments,
    nextCommentId,
  };
}

export async function startServer(filePath: string, port: number): Promise<void> {
  initState(filePath);

  const __dirname = new URL(".", import.meta.url).pathname;

  Bun.serve({
    port,
    development: true,

    async fetch(req) {
      const url = new URL(req.url);
      const path = url.pathname;

      // Serve index HTML
      if (path === "/") {
        const file = Bun.file(join(__dirname, "ui/index.html"));
        return new Response(file, {
          headers: { "Content-Type": "text/html" },
        });
      }

      // Serve static assets
      if (path === "/styles.css") {
        const file = Bun.file(join(__dirname, "ui/styles.css"));
        return new Response(file, {
          headers: { "Content-Type": "text/css" },
        });
      }

      if (path === "/app.ts" || path === "/app.js") {
        const file = Bun.file(join(__dirname, "ui/app.ts"));
        return new Response(file, {
          headers: { "Content-Type": "application/javascript" },
        });
      }

      // API Routes
      if (path === "/api/content" && req.method === "GET") {
        const { renderedHtml, lineCount } = renderMarkdownWithLineNumbers(state.originalContent);
        return Response.json({
          content: state.originalContent,
          renderedHtml,
          lineCount,
          filePath: state.filePath,
        });
      }

      if (path === "/api/comments" && req.method === "GET") {
        return Response.json({ comments: state.comments });
      }

      if (path === "/api/comments" && req.method === "POST") {
        try {
          const body = (await req.json()) as AddCommentRequest;

          if (!body.comment || !body.startLine || !body.endLine) {
            return Response.json({ error: "Missing required fields" }, { status: 400 });
          }

          const newComment: Comment = {
            id: state.nextCommentId++,
            comment: body.comment,
            startLine: body.startLine,
            endLine: body.endLine,
            createdAt: new Date().toISOString(),
          };

          state.comments.push(newComment);
          return Response.json({ comment: newComment }, { status: 201 });
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
      }

      if (path.startsWith("/api/comments/") && req.method === "DELETE") {
        const id = parseInt(path.split("/")[3]);

        if (isNaN(id)) {
          return Response.json({ error: "Invalid comment ID" }, { status: 400 });
        }

        const index = state.comments.findIndex((c) => c.id === id);

        if (index === -1) {
          return Response.json({ error: "Comment not found" }, { status: 404 });
        }

        state.comments.splice(index, 1);
        return Response.json({ success: true });
      }

      if (path === "/api/submit" && req.method === "POST") {
        try {
          const result = await backupAndWriteReview(
            state.filePath,
            state.originalContent,
            state.comments
          );
          return Response.json(result);
        } catch (error) {
          return Response.json(
            { success: false, error: String(error) },
            { status: 500 }
          );
        }
      }

      return new Response("Not Found", { status: 404 });
    },
  });

  console.log(`Server running at http://localhost:${port}`);
  console.log("Press Ctrl+C to stop\n");
}
