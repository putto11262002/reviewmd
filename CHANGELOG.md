# Changelog

## v3.0.0 - Pure Line-Based Selection (GitHub-Style)

### Major Change: From Blocks to Lines

**Complete redesign** of the selection system from block-based to pure line-based.

#### What Changed

**Before (v2.0)**: Block-based selection
- Selected text within markdown blocks (paragraphs, headings, lists)
- Entire block got highlighted
- Problem: Couldn't select individual list items, table rows, or partial sections

**After (v3.0)**: Pure line-based selection
- Line number gutter (like GitHub/VS Code)
- Click/drag line numbers to select exact source lines
- Works with ANY markdown structure

### New Features

#### 1. Line Number Gutter
```
┌────┬─────────────────────────
│ 1  │ # Title
│ 2  │
│ 3  │ This is a paragraph
│ 4  │ that spans multiple
│ 5  │ lines of text.
└────┴─────────────────────────
```

- Click line numbers to select
- Shift+click to extend selection
- Drag to select range

#### 2. Three Selection Methods
- **Single click**: Select one line
- **Shift+click**: Extend selection from last clicked line
- **Drag**: Click and drag across multiple line numbers

#### 3. Raw Source Display
- Shows actual markdown source (not rendered HTML)
- Monospace font for precise character alignment
- Easier to see markdown syntax being reviewed

#### 4. Intelligent Line Wrapping
When source lines exceed viewport width:
- Content wraps automatically (soft wrap)
- Line number stays at top, aligned with first visual line
- Left border (2px) indicates wrapped continuation
- Selecting line number selects **entire source line**

Visual example:
```
┌────┬│────────────────────────────────────
│ 3  ││This is a very long line that
│    ││wraps to multiple visual lines
│    ││but is still line 3
├────┼│────────────────────────────────────
│ 4  ││Next line
```

**Key feature:** Click line 3 → selects ALL wrapped portions (entire source line)

### Benefits

| Aspect | v2.0 (Blocks) | v3.0 (Lines) |
|--------|---------------|--------------|
| Granularity | Paragraph/heading level | Exact line level |
| List items | Whole list only | Individual items |
| Tables | Whole table | Individual rows |
| Learning curve | Need to understand "blocks" | Familiar (like GitHub) |
| Precision | Approximate | Exact |

### Technical Changes

#### New Files
- `src/line-renderer.ts`: Renders markdown as line-by-line table

#### Updated Files
- `src/server.ts`: Uses line renderer instead of block renderer
- `src/ui/index.ts`: Complete rewrite of selection logic
  - Removed block selection handlers
  - Added line click/drag handlers
  - New CSS for line table and gutter

#### CSS Changes
- Removed `.temp-highlight`, `.comment-highlight` (block classes)
- Added `.line-selected`, `.line-commented` (row classes)
- Added `.line-number`, `.line-content`, `.line-table` (table classes)

### Breaking Changes

- **UI completely different**: Now shows raw markdown with line numbers instead of rendered HTML blocks
- **Selection behavior**: Must click line numbers (can't select arbitrary text)
- **Visual style**: Monospace editor view instead of rendered markdown view

### Migration

No data migration needed - comment format (line numbers) remains the same.

## v2.0.0 - Block-Based Selection & LLM Optimization

(Previous version - see earlier changelog entries)

### Summary

v3.0 is a fundamental UX shift:
- **v1.0**: Text fragment selection (unreliable)
- **v2.0**: Block selection (better, but limited)
- **v3.0**: Line selection (precise, familiar, flexible)

This brings ReviewMD to parity with GitHub's file review experience.
