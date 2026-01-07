/**
 * Render markdown as line-by-line view with line numbers
 * Shows raw markdown source with syntax highlighting
 */
export function renderMarkdownWithLineNumbers(content: string): {
  renderedHtml: string;
  lineCount: number;
} {
  const lines = content.split('\n');
  const lineCount = lines.length;

  // Create a table structure with line numbers and raw content
  let html = '<div class="markdown-viewer">';
  html += '<table class="line-table">';
  html += '<tbody>';

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const lineContent = lines[i];

    // Escape HTML and preserve whitespace
    const escaped = escapeHtml(lineContent);
    const display = escaped || '&nbsp;';

    html += '<tr data-line="' + lineNum + '">';
    html += '<td class="line-number" data-line-num="' + lineNum + '">' + lineNum + '</td>';
    html += '<td class="line-content"><pre>' + display + '</pre></td>';
    html += '</tr>';
  }

  html += '</tbody>';
  html += '</table>';
  html += '</div>';

  return {
    renderedHtml: html,
    lineCount
  };
}

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}
