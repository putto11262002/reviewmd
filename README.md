# ReviewMD

A CLI tool to review markdown files with inline comments, similar to GitHub pull request reviews.

## Features

- **Line-based selection**: Select text within markdown blocks (paragraphs, headings, lists, etc.)
- **Add comments**: Comment on specific sections of your markdown document
- **Toggle sidebar**: View all comments in a sidebar that scrolls to the commented section
- **Submit review**: Backup the original file and inject comments into the markdown using `<mark>` tags
- **Simple UI**: Clean interface built with Tailwind CSS

## Installation

```bash
# Install dependencies
bun install

# Link globally (optional)
bun link
```

## Usage

```bash
# Run directly with Bun
bun run src/cli.ts <path-to-markdown.md>

# With custom port
bun run src/cli.ts README.md --port 3000

# If linked globally
reviewmd <file.md>
```

## How It Works

### 1. Pure Line-Based Selection (GitHub-Style)

ReviewMD uses **pure line-based selection** with a numbered gutter:

- Each source line of markdown gets a line number in the left gutter
- Click line numbers to select (single click, shift+click for range, or drag)
- Selection snaps to exact source lines - no ambiguity
- Works like GitHub's file view or any code editor

**Selection Methods:**
- **Click**: Select single line
- **Shift+Click**: Extend selection to clicked line
- **Drag**: Click and drag across line numbers

**Benefits:**
- ✅ Crystal clear - you select exact source lines 1-N
- ✅ No concept of "blocks" to understand
- ✅ Works with ANY markdown structure (lists, tables, code, etc.)
- ✅ Partial lines automatically snap to full lines
- ✅ Familiar UX (exactly like GitHub/VS Code)

### 2. Comment Format (Optimized for LLMs)

Comments are placed **inline** next to the sections they reference:

**Before:**
```markdown
# Title

This is some important paragraph that needs review.

Another paragraph here.
```

**After commenting lines 3-3:**
```markdown
# Title

<mark data-comment="1">This is some important paragraph that needs review.</mark>
<!-- COMMENT-1: Needs more detail here -->

Another paragraph here.
```

**Key improvements:**
- ✅ Entire blocks are wrapped in `<mark>` tags (not text fragments)
- ✅ Comments appear immediately after the relevant section (not at the end)
- ✅ Better context for LLMs reading the file

### 3. Workflow

1. **Start the review server**:
   ```bash
   bun run src/cli.ts your-file.md
   ```

2. **Open in browser**: Navigate to `http://localhost:8083`

3. **Select lines**: Click line numbers in the left gutter
   - **Single click**: Select one line
   - **Shift+click**: Extend selection to clicked line
   - **Click and drag**: Select multiple lines
   - Selected lines turn blue

4. **Add comment**: Type your review comment in the popup and click "Add"
   - Selected lines turn yellow (permanent highlight)
   - The comment appears in the sidebar

5. **View comments**: Click "Comments" button to toggle the sidebar
   - Shows all comments with line ranges (e.g., "Lines 3-5")
   - Click any comment to scroll to those lines in the document
   - Click any highlighted lines to jump to the comment

6. **Submit review**: Click "Submit Review" to:
   - Backup original file to `~/reviewmd/backup/filename_timestamp.md`
   - Write comments into the original markdown file

## Visual Feedback

### Line Number Gutter
- **Gray numbers**: Unselected lines
- **Blue numbers with blue background**: Selected lines (temporary)
- **Yellow/orange numbers with yellow background**: Commented lines (permanent)
- **Hover effect**: Line numbers highlight on hover for easy targeting
- **Gradient background**: Subtle gradient shows line number belongs to entire logical line

### Line Wrapping
When source lines are too long for the viewport:
- Content **automatically wraps** to multiple visual lines
- Line number appears **once** at the top (aligned to first visual line)
- **Left border** on content shows visual continuation
- Clicking the line number selects the **entire source line** (all wrapped portions)

Example:
```
┌────┬│────────────────────────────────────
│ 3  ││This is a very long line that
│    ││wraps to multiple visual lines
│    ││but is still line 3
├────┼│────────────────────────────────────
│ 4  ││Next line
```

### In the Document
- **Blue highlighted rows**: Currently selected lines (before adding comment)
- **Yellow highlighted rows**: Lines with comments (permanent)
- **Clickable**: Click any yellow line to jump to its comment in the sidebar
- **Monospace font**: Shows raw markdown source for precise line-by-line review

### In the Sidebar
Comments display:
- **Line range**: e.g., "Lines 3-5" in blue bold text
- **Comment text**: Your review comment
- **Delete button**: Remove unwanted comments before submitting
- **Clickable**: Click any comment card to scroll to those lines

## Architecture

```
┌─────────────────────────────────────────┐
│  CLI (cli.ts)                           │
│  ├── Parse arguments                    │
│  └── Start server                       │
├─────────────────────────────────────────┤
│  Server (server.ts)                     │
│  ├── API Routes                         │
│  │   ├── GET  /api/content              │
│  │   ├── GET  /api/comments             │
│  │   ├── POST /api/comments             │
│  │   ├── DELETE /api/comments/:id       │
│  │   └── POST /api/submit               │
│  └── Static frontend                    │
├─────────────────────────────────────────┤
│  Markdown Parser (markdown.ts)          │
│  ├── Parse tokens with line tracking    │
│  └── Render HTML with data-line attrs   │
├─────────────────────────────────────────┤
│  Backup & Write (backup.ts)             │
│  ├── Create timestamped backup          │
│  └── Inject comments at line positions  │
└─────────────────────────────────────────┘
```

## Tech Stack

- **Runtime**: Bun
- **Language**: TypeScript
- **Markdown**: marked
- **CSS**: Tailwind CSS (CDN)
- **UI**: Vanilla JavaScript (no framework)

## Example

```bash
# Create a test file
echo "# My Document

This is a paragraph that needs review.

## Section

Another paragraph here." > example.md

# Start reviewing
bun run src/cli.ts example.md

# Open http://localhost:8083
# Select "needs review" and add a comment
# Click "Submit Review"

# Check the result
cat example.md
```

## Development

```bash
# Type check
bun run typecheck

# Build (optional)
bun run build
```

## License

MIT
