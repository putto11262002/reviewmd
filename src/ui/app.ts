// State
  let comments = [];
  let selectedStartLine = null;
  let selectedEndLine = null;
  let selectedElement = null;

  // DOM elements
  const markdownContent = document.getElementById('markdown-content');
  const filePath = document.getElementById('file-path');
  const commentCount = document.getElementById('comment-count');
  const commentsList = document.getElementById('comments-list');
  const commentPopup = document.getElementById('comment-popup');
  const selectedTextPreview = document.getElementById('selected-text-preview');
  const commentInput = document.getElementById('comment-input');
  const toast = document.getElementById('toast');
  const mainGrid = document.querySelector('.main-grid');
  const toggleSidebarBtn = document.getElementById('toggle-sidebar');

  // Initialize
  async function init() {
    await loadContent();
    await loadComments();
    setupEventListeners();
  }

  // Load markdown content
  async function loadContent() {
    try {
      const res = await fetch('/api/content');
      const data = await res.json();

      // Extract just the filename from the full path
      const filename = data.filePath.split('/').pop();
      filePath.textContent = filename;

      // Use pre-rendered HTML with line numbers
      markdownContent.innerHTML = data.renderedHtml;
    } catch (err) {
      markdownContent.innerHTML = '<p class="text-red-500">Error loading content</p>';
      console.error('Error loading content:', err);
    }
  }

  // Load comments
  async function loadComments() {
    try {
      const res = await fetch('/api/comments');
      const data = await res.json();
      comments = data.comments;
      updateCommentCount();
      renderCommentsList();

      // Re-highlight all existing comments
      comments.forEach(comment => highlightComment(comment));
    } catch (err) {
      console.error('Error loading comments:', err);
    }
  }

  // Setup event listeners
  function setupEventListeners() {
    // Line selection via clicking line numbers
    markdownContent.addEventListener('click', handleLineClick);
    markdownContent.addEventListener('mousedown', handleLineMouseDown);
    markdownContent.addEventListener('mouseover', handleLineMouseOver);
    document.addEventListener('mouseup', handleMouseUp);

    // Comment popup
    document.getElementById('cancel-comment').addEventListener('click', hideCommentPopup);
    document.getElementById('save-comment').addEventListener('click', saveComment);
    commentInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.metaKey) {
        saveComment();
      }
      if (e.key === 'Escape') {
        hideCommentPopup();
      }
    });

    // Submit review
    document.getElementById('submit-review').addEventListener('click', submitReview);

    // Toggle sidebar
    toggleSidebarBtn.addEventListener('click', toggleSidebar);

    // Close popup on outside click
    document.addEventListener('mousedown', (e) => {
      if (!commentPopup.contains(e.target) && !commentPopup.classList.contains('hidden')) {
        hideCommentPopup();
      }
    });
  }

  // Line selection state
  let isDragging = false;
  let dragStartLine = null;

  // Handle line number click
  function handleLineClick(e) {
    const lineNumCell = e.target.closest('.line-number');
    if (!lineNumCell) return;

    const lineNum = parseInt(lineNumCell.dataset.lineNum);

    // If shift key, extend selection
    if (e.shiftKey && selectedStartLine) {
      selectedEndLine = lineNum;
      // Ensure start <= end
      if (selectedEndLine < selectedStartLine) {
        [selectedStartLine, selectedEndLine] = [selectedEndLine, selectedStartLine];
      }
      updateLineSelection();
      showCommentPopup(e.clientX, e.clientY);
    } else if (selectedStartLine === lineNum && selectedEndLine === lineNum && !commentPopup.classList.contains('hidden')) {
      // Clicking the same line again when popup is open - do nothing
      return;
    } else {
      // Single line selection
      selectedStartLine = lineNum;
      selectedEndLine = lineNum;
      updateLineSelection();
      // Small delay before showing popup to allow for shift-click
      setTimeout(() => {
        // Only show if selection hasn't changed (no shift-click happened)
        if (selectedStartLine === lineNum && selectedEndLine === lineNum) {
          showCommentPopup(e.clientX, e.clientY);
        }
      }, 200);
    }
  }

  // Handle mouse down for drag selection
  function handleLineMouseDown(e) {
    const lineNumCell = e.target.closest('.line-number');
    if (!lineNumCell) return;

    // Skip if shift key is held - shift-click handled by click handler
    if (e.shiftKey) return;

    isDragging = true;
    dragStartLine = parseInt(lineNumCell.dataset.lineNum);
    selectedStartLine = dragStartLine;
    selectedEndLine = dragStartLine;

    updateLineSelection();
    e.preventDefault(); // Prevent text selection
  }

  // Handle mouse over for drag selection
  function handleLineMouseOver(e) {
    if (!isDragging) return;

    const lineNumCell = e.target.closest('.line-number');
    if (!lineNumCell) return;

    const lineNum = parseInt(lineNumCell.dataset.lineNum);
    selectedStartLine = Math.min(dragStartLine, lineNum);
    selectedEndLine = Math.max(dragStartLine, lineNum);

    updateLineSelection();
  }

  // Handle mouse up to end drag selection
  function handleMouseUp(e) {
    if (isDragging) {
      isDragging = false;
      dragStartLine = null;

      // Show comment popup if we have a selection
      if (selectedStartLine && selectedEndLine) {
        showCommentPopup(e.clientX, e.clientY);
      }
    }
  }

  // Update visual line selection
  function updateLineSelection() {
    // Clear all previous selections
    const allRows = markdownContent.querySelectorAll('tr');
    allRows.forEach(row => row.classList.remove('line-selected'));

    // Apply new selection
    if (selectedStartLine && selectedEndLine) {
      for (let i = selectedStartLine; i <= selectedEndLine; i++) {
        const row = markdownContent.querySelector('tr[data-line="' + i + '"]');
        if (row) {
          row.classList.add('line-selected');
        }
      }
    }
  }

  // Show comment popup
  function showCommentPopup(x, y) {
    selectedTextPreview.textContent = 'Lines ' + selectedStartLine + '-' + selectedEndLine;

    // Position popup
    const popup = commentPopup;
    popup.classList.remove('hidden');

    // Adjust position to stay in viewport
    const rect = popup.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let left = x + 10;
    let top = y + 10;

    if (left + 320 > viewportWidth) {
      left = viewportWidth - 330;
    }
    if (top + 200 > viewportHeight) {
      top = y - 210;
    }

    popup.style.left = left + 'px';
    popup.style.top = top + 'px';

    commentInput.value = '';
    commentInput.focus();
  }

  // Hide comment popup
  function hideCommentPopup() {
    commentPopup.classList.add('hidden');

    // Don't clear selection state - keep it for potential shift-click range selection
    // Just clear visual highlights
    const allRows = markdownContent.querySelectorAll('tr');
    allRows.forEach(row => row.classList.remove('line-selected'));
  }

  // Save comment
  async function saveComment() {
    const comment = commentInput.value.trim();
    if (!comment || !selectedStartLine || !selectedEndLine) return;

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          comment,
          startLine: selectedStartLine,
          endLine: selectedEndLine
        })
      });

      const data = await res.json();

      if (res.ok) {
        comments.push(data.comment);
        updateCommentCount();
        renderCommentsList();
        highlightComment(data.comment);
        hideCommentPopup();

        // Clear selection state after successful comment
        selectedStartLine = null;
        selectedEndLine = null;
        selectedElement = null;

        showToast('Comment added');
      } else {
        showToast(data.error || 'Error adding comment', true);
      }
    } catch (err) {
      console.error('Error saving comment:', err);
      showToast('Error adding comment', true);
    }
  }

  // Highlight comment in content
  function highlightComment(comment) {
    // Highlight all lines in the comment range
    for (let i = comment.startLine; i <= comment.endLine; i++) {
      const row = markdownContent.querySelector('tr[data-line="' + i + '"]');
      if (row) {
        row.classList.add('line-commented');
        row.setAttribute('data-comment-id', comment.id);

        // Make it clickable to jump to comment in sidebar
        row.style.cursor = 'pointer';
        row.addEventListener('click', () => scrollToComment(comment.id));
      }
    }
  }

  // Escape HTML
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Update comment count
  function updateCommentCount() {
    const count = comments.length;
    commentCount.textContent = count + ' comment' + (count !== 1 ? 's' : '');
  }

  // Render comments list
  function renderCommentsList() {
    if (comments.length === 0) {
      commentsList.innerHTML = '<p class="text-gray-400 text-sm text-center py-4">No comments yet</p>';
      return;
    }

    commentsList.innerHTML = comments.map(c => `
      <div class="comment-card bg-gray-50 rounded-lg p-3 cursor-pointer border border-gray-200" data-comment-id="${c.id}">
        <div class="flex items-start justify-between gap-2">
          <span class="text-xs font-semibold text-blue-600">Lines ${c.startLine}-${c.endLine}</span>
          <button class="delete-comment text-gray-400 hover:text-red-500 transition-colors" data-id="${c.id}">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
        <p class="text-sm text-gray-700 mt-2">${escapeHtml(c.comment)}</p>
      </div>
    `).join('');

    // Add click handlers
    commentsList.querySelectorAll('.comment-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (!e.target.closest('.delete-comment')) {
          const id = parseInt(card.dataset.commentId);
          scrollToHighlight(id);
        }
      });
    });

    commentsList.querySelectorAll('.delete-comment').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteComment(parseInt(btn.dataset.id));
      });
    });
  }

  // Scroll to highlight in content
  function scrollToHighlight(commentId) {
    const highlight = markdownContent.querySelector('[data-comment-id="' + commentId + '"]');
    if (highlight) {
      highlight.scrollIntoView({ behavior: 'smooth', block: 'center' });
      highlight.style.background = '#fde047';
      setTimeout(() => {
        highlight.style.background = '';
      }, 1500);
    }
  }

  // Scroll to comment in sidebar
  function scrollToComment(commentId) {
    const card = commentsList.querySelector('[data-comment-id="' + commentId + '"]');
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.style.background = '#fef08a';
      setTimeout(() => {
        card.style.background = '';
      }, 1500);
    }
  }

  // Delete comment
  async function deleteComment(id) {
    try {
      const res = await fetch('/api/comments/' + id, { method: 'DELETE' });

      if (res.ok) {
        comments = comments.filter(c => c.id !== id);
        updateCommentCount();
        renderCommentsList();

        // Remove highlight from all lines with this comment ID
        const highlightedRows = markdownContent.querySelectorAll('[data-comment-id="' + id + '"]');
        highlightedRows.forEach(row => {
          row.classList.remove('line-commented');
          row.removeAttribute('data-comment-id');
          row.style.cursor = '';
        });

        showToast('Comment deleted');
      }
    } catch (err) {
      console.error('Error deleting comment:', err);
      showToast('Error deleting comment', true);
    }
  }

  // Submit review
  async function submitReview() {
    if (comments.length === 0) {
      showToast('No comments to submit', true);
      return;
    }

    if (!confirm('Submit review? This will modify the original file and create a backup.')) {
      return;
    }

    try {
      const res = await fetch('/api/submit', { method: 'POST' });
      const data = await res.json();

      if (data.success) {
        showToast('Review submitted! Backup saved.');
        alert('Review submitted successfully!\\n\\nBackup saved to:\\n' + data.backupPath);
      } else {
        showToast(data.error || 'Error submitting review', true);
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      showToast('Error submitting review', true);
    }
  }

  // Toggle sidebar
  function toggleSidebar() {
    mainGrid.classList.toggle('sidebar-collapsed');
  }

  // Show toast notification
  function showToast(message, isError = false) {
    const toastContent = toast.querySelector('div');
    toastContent.textContent = message;
    toastContent.className = 'px-4 py-2 rounded-lg shadow-lg text-sm ' +
      (isError ? 'bg-red-600 text-white' : 'bg-gray-800 text-white');

    toast.classList.remove('translate-y-20', 'opacity-0');

    setTimeout(() => {
      toast.classList.add('translate-y-20', 'opacity-0');
    }, 3000);
  }

  // Start
  init();
