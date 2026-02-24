const STORAGE_KEY = 'notes-app-v7';
const MAX_NOTE_VERSIONS = 50;
const USER_NAME_KEY = 'noteflow-user-name';
const DB_NAME = 'notes-attachments-db';
const DB_VERSION = 1;
const ATTACHMENT_STORE = 'attachments';

const sidebarNav = document.getElementById('sidebar-nav');
const noteEditor = document.getElementById('note-editor');
const emptyState = document.getElementById('empty-state');
const editorContent = document.getElementById('editor-content');
const editorDate = document.getElementById('editor-date');
const folderSelect = document.getElementById('folder-select');
const newNoteBtn = document.getElementById('new-note-btn');
const newFolderBtn = document.getElementById('new-folder-btn');
const deleteNoteBtn = document.getElementById('delete-note-btn');
const searchInput = document.getElementById('search-input');
const navAll = document.getElementById('nav-all');
const navTasks = document.getElementById('nav-tasks');
const navCalendar = document.getElementById('nav-calendar');
const navTrash = document.getElementById('nav-trash');
const convertToTaskBtn = document.getElementById('convert-to-task-btn');
const tasksPanel = document.getElementById('tasks-panel');
const tasksFolderFilter = document.getElementById('tasks-folder-filter');
const tasksAddInput = document.getElementById('tasks-add-input');
const addTaskBtn = document.getElementById('add-task-btn');
const tasksList = document.getElementById('tasks-list');
const calendarPanel = document.getElementById('calendar-panel');
const calendarPrev = document.getElementById('calendar-prev');
const calendarNext = document.getElementById('calendar-next');
const calendarTitle = document.getElementById('calendar-title');
const calendarWeekdays = document.getElementById('calendar-weekdays');
const calendarGrid = document.getElementById('calendar-grid');
const calendarDayDetail = document.getElementById('calendar-day-detail');
const calendarDayDetailTitle = document.getElementById('calendar-day-detail-title');
const calendarDayTasks = document.getElementById('calendar-day-tasks');
const closeDayDetail = document.getElementById('close-day-detail');
const attachBtn = document.getElementById('attach-btn');
const fileInput = document.getElementById('file-input');
const attachmentsArea = document.getElementById('attachments-area');
const attachmentsList = document.getElementById('attachments-list');
const sortChecklist = document.getElementById('sort-checklist');
const shareNoteBtn = document.getElementById('share-note-btn');
const shareModal = document.getElementById('share-modal');
const shareModalBackdrop = document.getElementById('share-modal-backdrop');
const shareTypeSelect = document.getElementById('share-type');
const shareLinkInput = document.getElementById('share-link-input');
const copyLinkBtn = document.getElementById('copy-link-btn');
const closeShareModal = document.getElementById('close-share-modal');
const shareViewer = document.getElementById('share-viewer');
const shareViewerBackdrop = document.getElementById('share-viewer-backdrop');
const shareViewerBody = document.getElementById('share-viewer-body');
const shareViewerPermission = document.getElementById('share-viewer-permission');
const shareImportBtn = document.getElementById('share-import-btn');
const closeShareViewer = document.getElementById('close-share-viewer');
const workspaceSelect = document.getElementById('workspace-select');
const workspaceMenuBtn = document.getElementById('workspace-menu-btn');
const workspaceModal = document.getElementById('workspace-modal');
const workspaceModalBackdrop = document.getElementById('workspace-modal-backdrop');
const workspaceNameInput = document.getElementById('workspace-name-input');
const createWorkspaceBtn = document.getElementById('create-workspace-btn');
const shareWorkspaceBtn = document.getElementById('share-workspace-btn');
const closeWorkspaceModal = document.getElementById('close-workspace-modal');
const commentsToggle = document.getElementById('comments-toggle');
const commentsPanel = document.getElementById('comments-panel');
const noteCommentsList = document.getElementById('note-comments-list');
const noteCommentsCount = document.getElementById('note-comments-count');
const noteCommentInput = document.getElementById('note-comment-input');
const noteCommentAdd = document.getElementById('note-comment-add');
const taskCommentsModal = document.getElementById('task-comments-modal');
const taskCommentsBackdrop = document.getElementById('task-comments-backdrop');
const taskCommentsTaskTitle = document.getElementById('task-comments-task-title');
const taskCommentsList = document.getElementById('task-comments-list');
const taskCommentInput = document.getElementById('task-comment-input');
const taskCommentAdd = document.getElementById('task-comment-add');
const closeTaskComments = document.getElementById('close-task-comments');
const presenceWrap = document.getElementById('presence-wrap');
const presenceYou = document.getElementById('presence-you');
const presenceTeam = document.getElementById('presence-team');
const noteHistoryBtn = document.getElementById('note-history-btn');
const historyModal = document.getElementById('history-modal');
const historyModalBackdrop = document.getElementById('history-modal-backdrop');
const historyList = document.getElementById('history-list');
const historyPreview = document.getElementById('history-preview');
const historyPreviewContent = document.getElementById('history-preview-content');
const restoreVersionBtn = document.getElementById('restore-version-btn');
const closeHistoryModal = document.getElementById('close-history-modal');
const workspaceMembersList = document.getElementById('workspace-members-list');
const workspaceMemberInput = document.getElementById('workspace-member-input');
const addWorkspaceMemberBtn = document.getElementById('add-workspace-member-btn');
const tasksAssignSelect = document.getElementById('tasks-assign-select');

let notes = [];
let selectedHistoryVersion = null;
let folders = [];
let tasks = [];
let workspaces = [];
let comments = [];
let activeWorkspaceId = null;
let activeTaskIdForComments = null;
let attachments = {};
let activeNoteId = null;
let expandedFolderIds = new Set();
let viewMode = 'all';
let autoSaveTimeout = null;
let searchIndex = null;
let calendarCurrentDate = new Date();
const AUTO_SAVE_DELAY = 400;
const UNCATEGORIZED = '';

function loadData() {
  try {
    let data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      data = localStorage.getItem('notes-app-v5') || localStorage.getItem('notes-app-v4');
      if (data) {
        const parsed = JSON.parse(data);
        folders = (parsed.folders || []).map((f) => ({ id: f.id || generateId(), name: f.name || 'Folder', parentId: f.parentId ?? null, deletedAt: f.deletedAt ?? null, workspaceId: null }));
        notes = (parsed.notes || []).map((n) => ({
          id: n.id || generateId(),
          content: n.content ?? '',
          folderId: n.folderId ?? null,
          workspaceId: null,
          attachmentIds: n.attachmentIds || [],
          checklistSort: n.checklistSort ?? false,
          createdAt: n.createdAt || Date.now(),
          updatedAt: n.updatedAt || n.createdAt || Date.now(),
          deletedAt: n.deletedAt ?? null,
        }));
        tasks = parsed.tasks || [];
        workspaces = [{ id: null, name: 'Default' }];
        comments = [];
        saveData();
        buildSearchIndex();
        return;
      }
      const legacy = localStorage.getItem('notes-app-v3');
      if (legacy) {
        const parsed = JSON.parse(legacy);
        folders = (parsed.folders || []).map((f) => ({ id: f.id || generateId(), name: f.name || 'Folder', parentId: null, deletedAt: null }));
        notes = (parsed.notes || []).map((n) => ({
          id: n.id || generateId(),
          content: n.content ?? '',
          folderId: n.folderId ?? null,
          attachmentIds: [],
          checklistSort: false,
          createdAt: n.createdAt || Date.now(),
          updatedAt: n.updatedAt || n.createdAt || Date.now(),
          deletedAt: null,
        }));
        tasks = [];
        saveData();
        buildSearchIndex();
        return;
      }
    }
    data = data || '{}';
    const parsed = JSON.parse(data);
    folders = (parsed.folders || []).map((f) => ({
      id: f.id || generateId(),
      name: f.name || 'Folder',
      parentId: f.parentId ?? null,
      deletedAt: f.deletedAt ?? null,
      workspaceId: f.workspaceId ?? null,
    }));
    notes = (parsed.notes || []).map((n) => ({
      id: n.id || generateId(),
      content: n.content ?? '',
      folderId: n.folderId ?? null,
      workspaceId: n.workspaceId ?? null,
      attachmentIds: Array.isArray(n.attachmentIds) ? n.attachmentIds : [],
      checklistSort: n.checklistSort ?? false,
      versions: Array.isArray(n.versions) ? n.versions.slice(-MAX_NOTE_VERSIONS) : [],
      createdAt: n.createdAt || Date.now(),
      updatedAt: n.updatedAt || n.createdAt || Date.now(),
      deletedAt: n.deletedAt ?? null,
    }));
    tasks = (parsed.tasks || []).map((t) => ({
      id: t.id || generateId(),
      title: t.title ?? '',
      noteId: t.noteId ?? null,
      folderId: t.folderId ?? null,
      dueDate: t.dueDate ?? null,
      completed: !!t.completed,
      completedAt: t.completedAt ?? null,
      assigneeId: t.assigneeId ?? null,
      createdAt: t.createdAt || Date.now(),
    }));
    workspaces = (parsed.workspaces || []).map((w) => ({
      id: w.id || generateId(),
      name: w.name || 'Workspace',
      members: Array.isArray(w.members) ? w.members : [],
    }));
    if (workspaces.length === 0) workspaces = [{ id: null, name: 'Default', members: [] }];
    comments = (parsed.comments || []).map((c) => ({
      id: c.id || generateId(),
      noteId: c.noteId ?? null,
      taskId: c.taskId ?? null,
      author: c.author ?? 'Guest',
      text: c.text ?? '',
      assigneeId: c.assigneeId ?? null,
      createdAt: c.createdAt || Date.now(),
    }));
    folders.forEach((f) => { if (!f.deletedAt) expandedFolderIds.add(f.id); });
  } catch {
    notes = [];
    folders = [];
    tasks = [];
    workspaces = [{ id: null, name: 'Default' }];
    comments = [];
  }
  buildSearchIndex();
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ notes, folders, tasks, workspaces, comments }));
  buildSearchIndex();
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function stripHtml(html) {
  const div = document.createElement('div');
  div.innerHTML = html || '';
  return div.textContent || div.innerText || '';
}

function tokenize(text) {
  return (text || '').toLowerCase().replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean);
}

function buildSearchIndex() {
  searchIndex = new Map();
  notes.filter((n) => !n.deletedAt).forEach((note) => {
    const text = stripHtml(note.content) + ' ' + (folders.find((f) => f.id === note.folderId)?.name || '');
    const words = [...new Set(tokenize(text))];
    words.forEach((w) => {
      if (!searchIndex.has(w)) searchIndex.set(w, new Set());
      searchIndex.get(w).add(note.id);
    });
  });
}

function searchNotes(query) {
  if (!query.trim()) return null;
  const words = tokenize(query);
  if (words.length === 0) return new Set();
  let result = new Set(searchIndex.get(words[0]) || []);
  words.slice(1).forEach((w) => {
    const set = searchIndex.get(w) || new Set();
    result = new Set([...result].filter((id) => set.has(id)));
  });
  return result;
}

function formatDate(ts) {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
}

function getPreview(content, maxLen = 50) {
  const text = stripHtml(content).trim().replace(/\s+/g, ' ');
  return text ? (text.length > maxLen ? text.slice(0, maxLen) + '…' : text) : 'Empty note';
}

function getSearchQuery() {
  return (searchInput?.value || '').trim().toLowerCase();
}

function noteMatchesSearch(note, query, matchingIds) {
  if (!query) return true;
  if (matchingIds && matchingIds.size > 0) return matchingIds.has(note.id);
  return stripHtml(note.content).toLowerCase().includes(query) || (folders.find((f) => f.id === note.folderId)?.name || '').toLowerCase().includes(query);
}

function folderMatchesSearch(folder, query, matchingIds) {
  if (!query) return true;
  const nameMatch = folder.name.toLowerCase().includes(query);
  const hasMatching = matchingIds && [...matchingIds].some((id) => notes.find((n) => n.id === id)?.folderId === folder.id);
  return nameMatch || hasMatching;
}

function getWorkspaceMembers() {
  const ws = workspaces.find((w) => (w.id || null) === (activeWorkspaceId || null));
  return (ws && ws.members) ? ws.members : [];
}

function getMemberName(memberId) {
  for (const w of workspaces) {
    const m = (w.members || []).find((x) => x.id === memberId);
    if (m) return m.name;
  }
  return null;
}

function renderPresence() {
  if (!presenceYou || !presenceTeam) return;
  const youName = getAuthorName();
  presenceYou.textContent = 'You: ' + youName;
  const members = getWorkspaceMembers();
  presenceTeam.textContent = members.length ? 'Team: ' + members.map((m) => m.name).join(', ') : 'Team: —';
}

function populateTasksAssignSelect() {
  if (!tasksAssignSelect) return;
  const members = getWorkspaceMembers();
  tasksAssignSelect.innerHTML = '<option value="">Assign to...</option>' + members.map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('');
}

function openHistoryModal() {
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note || !historyModal || !historyList || !historyPreviewContent) return;
  selectedHistoryVersion = null;
  const versions = (note.versions || []).slice().reverse();
  historyList.innerHTML = versions.length ? versions.map((v, i) => `<button type="button" class="history-version-item" data-index="${i}">${formatDate(v.updatedAt)}</button>`).join('') : '<p class="history-empty">No version history yet.</p>';
  historyPreview.classList.add('hidden');
  restoreVersionBtn.disabled = true;
  historyList.querySelectorAll('.history-version-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.index, 10);
      const v = versions[idx];
      if (!v) return;
      selectedHistoryVersion = v;
      historyPreviewContent.innerHTML = v.content || '';
      historyPreview.classList.remove('hidden');
      restoreVersionBtn.disabled = false;
    });
  });
  historyModal.classList.remove('hidden');
}

function closeHistoryModalFn() {
  if (historyModal) historyModal.classList.add('hidden');
  selectedHistoryVersion = null;
}

function getRootFolders() {
  return folders.filter((f) => !f.deletedAt && !f.parentId && (f.workspaceId || null) === (activeWorkspaceId || null));
}

function getChildFolders(parentId) {
  return folders.filter((f) => !f.deletedAt && (f.parentId || null) === (parentId || null) && (f.workspaceId || null) === (activeWorkspaceId || null));
}

function getNotesInFolder(folderId, filterBySearch = true) {
  const id = folderId || null;
  let list = notes.filter((n) => {
    if (n.deletedAt) return false;
    if ((n.folderId || null) !== id) return false;
    if (id === null && (n.workspaceId || null) !== (activeWorkspaceId || null)) return false;
    return true;
  });
  if (filterBySearch) {
    const q = getSearchQuery();
    const matchingIds = q ? searchNotes(q) : null;
    if (matchingIds && matchingIds.size === 0) return [];
    if (q) list = list.filter((n) => noteMatchesSearch(n, q, matchingIds));
  }
  return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function getActiveFolders() {
  return viewMode === 'trash' ? folders.filter((f) => f.deletedAt) : getRootFolders();
}

function getActiveNotes() {
  return viewMode === 'trash' ? notes.filter((n) => n.deletedAt) : notes.filter((n) => !n.deletedAt);
}

function populateFolderSelect() {
  const current = notes.find((n) => n.id === activeNoteId);
  const currentFolderId = current ? (current.folderId || UNCATEGORIZED) : UNCATEGORIZED;

  function buildOptions(parentId, indent = '') {
    return getChildFolders(parentId).flatMap((f) => {
      const opt = `<option value="${f.id}" ${currentFolderId === f.id ? 'selected' : ''}>${indent}${escapeHtml(f.name)}</option>`;
      return [opt, ...buildOptions(f.id, indent + '  ')];
    });
  }

  folderSelect.innerHTML = `<option value="">New Note</option>${buildOptions(null).join('')}`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

function renderFolderGroup(folder, depth = 0) {
  const folderNotes = getNotesInFolder(folder.id);
  const query = getSearchQuery();
  const matchingIds = query ? searchNotes(query) : null;
  const folderNameMatches = folderMatchesSearch(folder, query, matchingIds);
  const hasMatchingNotes = folderNotes.length > 0;
  if (query && !folderNameMatches && !hasMatchingNotes) return null;

  const isExpanded = query ? hasMatchingNotes || folderNameMatches : expandedFolderIds.has(folder.id);
  const group = document.createElement('div');
  group.className = 'folder-group' + (isExpanded ? '' : ' collapsed') + (depth > 0 ? ' nested' : '');
  group.dataset.folderId = folder.id;

  const header = document.createElement('div');
  header.className = 'folder-header';
  const toggle = document.createElement('span');
  toggle.className = 'folder-toggle';
  toggle.textContent = '▼';
  toggle.setAttribute('aria-label', isExpanded ? 'Collapse' : 'Expand');
  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    if (expandedFolderIds.has(folder.id)) expandedFolderIds.delete(folder.id);
    else expandedFolderIds.add(folder.id);
    group.classList.toggle('collapsed');
  });

  const nameEl = document.createElement('span');
  nameEl.className = 'folder-name';
  nameEl.textContent = folder.name;
  nameEl.addEventListener('click', () => startRenameFolder(folder, nameEl, group));

  const actions = document.createElement('div');
  actions.className = 'folder-actions';
  const subfolderBtn = document.createElement('button');
  subfolderBtn.className = 'folder-action-btn';
  subfolderBtn.textContent = '+';
  subfolderBtn.title = 'New subfolder';
  subfolderBtn.setAttribute('aria-label', 'New subfolder');
  subfolderBtn.addEventListener('click', (e) => { e.stopPropagation(); createFolder(folder.id); });
  const shareFolderBtn = document.createElement('button');
  shareFolderBtn.className = 'folder-action-btn';
  shareFolderBtn.textContent = '⎘';
  shareFolderBtn.title = 'Share folder';
  shareFolderBtn.setAttribute('aria-label', 'Share folder');
  shareFolderBtn.addEventListener('click', (e) => { e.stopPropagation(); openShareModal('folder', folder.id); });
  const renameBtn = document.createElement('button');
  renameBtn.className = 'folder-action-btn';
  renameBtn.textContent = '✎';
  renameBtn.title = 'Rename';
  renameBtn.setAttribute('aria-label', 'Rename folder');
  renameBtn.addEventListener('click', (e) => { e.stopPropagation(); startRenameFolder(folder, nameEl, group); });
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'folder-action-btn delete';
  deleteBtn.textContent = '×';
  deleteBtn.title = viewMode === 'trash' ? 'Delete permanently' : 'Move to trash';
  deleteBtn.setAttribute('aria-label', 'Delete folder');
  deleteBtn.addEventListener('click', (e) => { e.stopPropagation(); viewMode === 'trash' ? deleteFolderPermanent(folder.id) : softDeleteFolder(folder.id); });
  actions.append(subfolderBtn, shareFolderBtn, renameBtn, deleteBtn);
  header.append(toggle, nameEl, actions);
  group.appendChild(header);

  const children = document.createElement('div');
  children.className = 'folder-children';
  getChildFolders(folder.id).forEach((child) => {
    const childGroup = renderFolderGroup(child, depth + 1);
    if (childGroup) children.appendChild(childGroup);
  });
  folderNotes.forEach((note) => children.appendChild(createNoteItem(note)));
  group.appendChild(children);
  return group;
}

function renderSidebar() {
  sidebarNav.innerHTML = '';
  const query = getSearchQuery();
  const isSearching = !!query;

  if (viewMode === 'trash') {
    const trashedNotes = notes.filter((n) => n.deletedAt);
    const trashedFolders = folders.filter((f) => f.deletedAt);
    if (trashedNotes.length === 0 && trashedFolders.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = 'Trash is empty';
      sidebarNav.appendChild(empty);
      return;
    }
    trashedFolders.forEach((f) => {
      const group = document.createElement('div');
      group.className = 'folder-group';
      group.dataset.folderId = f.id;
      const header = document.createElement('div');
      header.className = 'folder-header';
      const nameEl = document.createElement('span');
      nameEl.className = 'folder-name';
      nameEl.textContent = f.name;
      const restoreBtn = document.createElement('button');
      restoreBtn.className = 'folder-action-btn';
      restoreBtn.textContent = '↩';
      restoreBtn.title = 'Restore';
      restoreBtn.addEventListener('click', (e) => { e.stopPropagation(); restoreFolder(f.id); });
      const delBtn = document.createElement('button');
      delBtn.className = 'folder-action-btn delete';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', (e) => { e.stopPropagation(); deleteFolderPermanent(f.id); });
      header.append(nameEl, restoreBtn, delBtn);
      group.appendChild(header);
      sidebarNav.appendChild(group);
    });
    trashedNotes.filter((n) => !n.folderId || folders.find((f) => f.id === n.folderId)?.deletedAt).forEach((note) => {
      sidebarNav.appendChild(createNoteItem(note, true));
    });
    return;
  }

  getActiveFolders().forEach((folder) => {
    const group = renderFolderGroup(folder);
    if (group) sidebarNav.appendChild(group);
  });

  const uncategorized = getNotesInFolder(null);
  const showUncategorized = uncategorized.length > 0 || (!isSearching && getRootFolders().length === 0);
  if (showUncategorized) {
    const section = document.createElement('div');
    section.className = 'folder-group uncategorized-section';
    section.dataset.folderId = UNCATEGORIZED;
    const header = document.createElement('div');
    header.className = 'folder-header';
    const toggle = document.createElement('span');
    toggle.className = 'folder-toggle';
    toggle.textContent = '▼';
    toggle.addEventListener('click', () => section.classList.toggle('collapsed'));
    const nameEl = document.createElement('span');
    nameEl.className = 'folder-name';
    nameEl.textContent = 'New Note';
    header.append(toggle, nameEl);
    section.appendChild(header);
    const children = document.createElement('div');
    children.className = 'folder-children';
    uncategorized.forEach((n) => children.appendChild(createNoteItem(n)));
    section.appendChild(children);
    sidebarNav.appendChild(section);
  }

  if (isSearching && sidebarNav.children.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'search-empty';
    empty.textContent = 'No notes match your search';
    sidebarNav.appendChild(empty);
  }
}

function createNoteItem(note, isTrash = false) {
  const item = document.createElement('div');
  item.className = 'note-item' + (note.id === activeNoteId ? ' active' : '');
  item.dataset.id = note.id;
  const preview = document.createElement('div');
  preview.className = 'note-item-preview';
  preview.textContent = getPreview(note.content);
  const date = document.createElement('div');
  date.className = 'note-item-date';
  date.textContent = formatDate(note.updatedAt || note.createdAt);
  item.append(preview, date);
  item.addEventListener('click', () => selectNote(note.id));
  if (isTrash) {
    const restore = document.createElement('button');
    restore.className = 'folder-action-btn';
    restore.textContent = '↩';
    restore.title = 'Restore';
    restore.addEventListener('click', (e) => { e.stopPropagation(); restoreNote(note.id); });
    item.appendChild(restore);
  }
  return item;
}

function startRenameFolder(folder, nameEl, group) {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'folder-name-input';
  input.value = folder.name;
  input.addEventListener('blur', () => finishRenameFolder(folder, input, nameEl));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
    if (e.key === 'Escape') { input.value = folder.name; input.blur(); }
  });
  nameEl.replaceWith(input);
  input.focus();
  input.select();
}

function finishRenameFolder(folder, input, nameEl) {
  const newName = input.value.trim();
  if (newName) { folder.name = newName; saveData(); }
  nameEl.textContent = folder.name;
  input.replaceWith(nameEl);
  populateFolderSelect();
}

function softDeleteFolder(folderId) {
  const f = folders.find((x) => x.id === folderId);
  if (!f) return;
  f.deletedAt = Date.now();
  notes.filter((n) => n.folderId === folderId).forEach((n) => { n.deletedAt = Date.now(); });
  saveData();
  if (activeNoteId && notes.find((n) => n.id === activeNoteId)?.folderId === folderId) {
    showEmptyState();
    activeNoteId = null;
  }
  renderSidebar();
  populateFolderSelect();
}

function restoreFolder(folderId) {
  const f = folders.find((x) => x.id === folderId);
  if (f) {
    f.deletedAt = null;
    saveData();
    viewMode = 'all';
    navAll.classList.add('active');
    navAll.setAttribute('aria-selected', 'true');
    navTrash.classList.remove('active');
    navTrash.setAttribute('aria-selected', 'false');
    updateDeleteButtonLabel();
    renderSidebar();
  }
}

function deleteFolderPermanent(folderId) {
  notes.filter((n) => n.folderId === folderId).forEach((n) => { n.folderId = null; });
  folders = folders.filter((f) => f.id !== folderId);
  saveData();
  if (activeNoteId) {
    const note = notes.find((n) => n.id === activeNoteId);
    if (note?.folderId === folderId) { showEmptyState(); activeNoteId = null; }
  }
  renderSidebar();
  populateFolderSelect();
}

function deleteFolder(folderId) {
  if (viewMode === 'trash') deleteFolderPermanent(folderId);
  else softDeleteFolder(folderId);
}

function showEmptyState() {
  emptyState.classList.remove('hidden');
  noteEditor.classList.add('hidden');
  tasksPanel.classList.add('hidden');
  calendarPanel.classList.add('hidden');
}

function showEditor(note) {
  emptyState.classList.add('hidden');
  noteEditor.classList.remove('hidden');
  tasksPanel.classList.add('hidden');
  calendarPanel.classList.add('hidden');
  editorContent.innerHTML = note.content || '';
  editorDate.textContent = formatDate(note.updatedAt || note.createdAt);
  populateFolderSelect();
  sortChecklist.checked = !!note.checklistSort;
  bindChecklistHandlers();
  renderAttachments(note);
  attachmentsArea.classList.toggle('hidden', !(note.attachmentIds || []).length);
  renderNoteComments();
  renderPresence();
  populateNoteCommentAssign();
}

function getCommentsForNote(noteId) {
  return comments.filter((c) => c.noteId === noteId).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}
function getCommentsForTask(taskId) {
  return comments.filter((c) => c.taskId === taskId).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}
function getAuthorName() {
  let name = localStorage.getItem(USER_NAME_KEY);
  if (!name || !name.trim()) {
    name = prompt('Enter your name for comments:', '') || 'Guest';
    localStorage.setItem(USER_NAME_KEY, name.trim() || 'Guest');
  }
  return name.trim() || 'Guest';
}
function addComment(noteId, taskId, text, assigneeId = null) {
  const t = (text || '').trim();
  if (!t) return;
  comments.push({
    id: generateId(),
    noteId: noteId || null,
    taskId: taskId || null,
    author: getAuthorName(),
    text: t,
    assigneeId: assigneeId || null,
    createdAt: Date.now(),
  });
  saveData();
}
function renderNoteComments() {
  if (!activeNoteId) return;
  const list = getCommentsForNote(activeNoteId);
  noteCommentsCount.textContent = list.length ? `(${list.length})` : '';
  const members = getWorkspaceMembers();
  noteCommentsList.innerHTML = list.map((c) => {
    const assignee = c.assigneeId ? getMemberName(c.assigneeId) : null;
    return `<div class="comment-item"><span class="comment-author">${escapeHtml(c.author)}</span>${assignee ? `<span class="comment-assignee">→ ${escapeHtml(assignee)}</span>` : ''}<span class="comment-date">${formatDate(c.createdAt)}</span><p class="comment-text">${escapeHtml(c.text)}</p></div>`;
  }).join('');
}
function populateNoteCommentAssign() {
  const sel = document.getElementById('note-comment-assign');
  if (!sel) return;
  const members = getWorkspaceMembers();
  sel.innerHTML = '<option value="">Assign to...</option>' + members.map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('');
}
function populateTaskCommentAssign() {
  const sel = document.getElementById('task-comment-assign');
  if (!sel) return;
  const members = getWorkspaceMembers();
  sel.innerHTML = '<option value="">Assign to...</option>' + members.map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('');
}
function openTaskComments(taskId) {
  activeTaskIdForComments = taskId;
  const task = tasks.find((t) => t.id === taskId);
  taskCommentsTaskTitle.textContent = task ? (task.title || 'Untitled task') : '';
  populateTaskCommentAssign();
  const list = getCommentsForTask(taskId);
  taskCommentsList.innerHTML = list.map((c) => {
    const assignee = c.assigneeId ? getMemberName(c.assigneeId) : null;
    return `<div class="comment-item"><span class="comment-author">${escapeHtml(c.author)}</span>${assignee ? `<span class="comment-assignee">→ ${escapeHtml(assignee)}</span>` : ''}<span class="comment-date">${formatDate(c.createdAt)}</span><p class="comment-text">${escapeHtml(c.text)}</p></div>`;
  }).join('');
  taskCommentsModal.classList.remove('hidden');
  taskCommentInput.value = '';
}
function closeTaskCommentsModal() {
  taskCommentsModal.classList.add('hidden');
  activeTaskIdForComments = null;
}

function getTasks(filterFolderId = null) {
  let list = [...tasks];
  if (filterFolderId) list = list.filter((t) => (t.folderId || null) === filterFolderId);
  return list.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const aDue = a.dueDate ? new Date(a.dueDate).getTime() : 0;
    const bDue = b.dueDate ? new Date(b.dueDate).getTime() : 0;
    if (aDue !== bDue) return (aDue || 9999999999999) - (bDue || 9999999999999);
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

function createTask(title, noteId = null, folderId = null, assigneeId = null) {
  const task = {
    id: generateId(),
    title: (title || '').trim(),
    noteId: noteId || null,
    folderId: folderId || null,
    dueDate: null,
    completed: false,
    completedAt: null,
    assigneeId: assigneeId || null,
    createdAt: Date.now(),
  };
  if (!task.title) return null;
  tasks.unshift(task);
  saveData();
  return task;
}

function updateTaskAssignee(taskId, assigneeId) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;
  task.assigneeId = assigneeId || null;
  saveData();
}

function toggleTaskComplete(taskId) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;
  task.completed = !task.completed;
  task.completedAt = task.completed ? Date.now() : null;
  saveData();
}

function deleteTask(taskId) {
  tasks = tasks.filter((t) => t.id !== taskId);
  saveData();
}

function updateTaskDueDate(taskId, dueDate) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;
  task.dueDate = dueDate || null;
  saveData();
}

function updateTaskFolder(taskId, folderId) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;
  task.folderId = folderId || null;
  saveData();
}

function convertSelectionToTask() {
  if (!activeNoteId) return;
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;
  const sel = window.getSelection();
  const text = sel && sel.toString ? sel.toString().trim() : '';
  const title = text || getPreview(note.content, 80);
  const task = createTask(title, activeNoteId, note.folderId);
  if (task) {
    viewMode = 'tasks';
    navTasks.classList.add('active');
    navTasks.setAttribute('aria-selected', 'true');
    navAll.classList.remove('active');
    navAll.setAttribute('aria-selected', 'false');
    navTrash.classList.remove('active');
    navTrash.setAttribute('aria-selected', 'false');
    navCalendar.classList.remove('active');
    navCalendar.setAttribute('aria-selected', 'false');
    showTasksPanel();
    renderTasksList();
    renderSidebar();
  }
}

function showTasksPanel() {
  emptyState.classList.add('hidden');
  noteEditor.classList.add('hidden');
  calendarPanel.classList.add('hidden');
  tasksPanel.classList.remove('hidden');
  populateTasksFolderFilter();
  populateTasksAssignSelect();
  renderTasksList();
}

function populateTasksFolderFilter() {
  const val = tasksFolderFilter.value || '';
  const wsFolders = folders.filter((f) => !f.deletedAt && (f.workspaceId || null) === (activeWorkspaceId || null));
  tasksFolderFilter.innerHTML = '<option value="">All folders</option>' + wsFolders.map((f) => `<option value="${f.id}" ${val === f.id ? 'selected' : ''}>${escapeHtml(f.name)}</option>`).join('');
}

function renderTasksList() {
  const folderId = tasksFolderFilter.value || null;
  const list = getTasks(folderId || undefined);
  tasksList.innerHTML = '';
  list.forEach((task) => {
    const row = document.createElement('div');
    row.className = 'task-row' + (task.completed ? ' completed' : '');
    row.dataset.taskId = task.id;

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = task.completed;
    check.setAttribute('aria-label', 'Mark complete');
    check.addEventListener('change', () => { toggleTaskComplete(task.id); renderTasksList(); });

    const content = document.createElement('div');
    content.className = 'task-row-content';
    const titleEl = document.createElement('span');
    titleEl.className = 'task-row-title';
    titleEl.textContent = task.title || 'Untitled task';
    const meta = document.createElement('div');
    meta.className = 'task-row-meta';
    if (task.dueDate) {
      const dueWrap = document.createElement('span');
      dueWrap.className = 'task-due-wrap';
      const dueInput = document.createElement('input');
      dueInput.type = 'date';
      dueInput.className = 'task-due-input';
      dueInput.value = task.dueDate ? task.dueDate.slice(0, 10) : '';
      dueInput.addEventListener('change', (e) => { updateTaskDueDate(task.id, e.target.value ? new Date(e.target.value).toISOString() : null); renderTasksList(); });
      dueWrap.appendChild(dueInput);
      meta.appendChild(dueWrap);
    } else {
      const addDue = document.createElement('button');
      addDue.type = 'button';
      addDue.className = 'task-add-due';
      addDue.textContent = '+ Due date';
      addDue.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'date';
        input.className = 'task-due-input-inline';
        input.addEventListener('change', (e) => { updateTaskDueDate(task.id, e.target.value ? new Date(e.target.value).toISOString() : null); renderTasksList(); });
        meta.appendChild(input);
        input.focus();
      });
      meta.appendChild(addDue);
    }
    const folderName = task.folderId ? (folders.find((f) => f.id === task.folderId)?.name) : null;
    if (folderName) {
      const folderSpan = document.createElement('span');
      folderSpan.className = 'task-folder';
      folderSpan.textContent = folderName;
      meta.appendChild(folderSpan);
    }
    if (task.noteId) {
      const noteLink = document.createElement('button');
      noteLink.type = 'button';
      noteLink.className = 'task-note-link';
      noteLink.textContent = 'Open note';
      noteLink.addEventListener('click', () => { viewMode = 'all'; navAll.classList.add('active'); navAll.setAttribute('aria-selected', 'true'); navTasks.classList.remove('active'); navTasks.setAttribute('aria-selected', 'false'); selectNote(task.noteId); renderSidebar(); });
      meta.appendChild(noteLink);
    }
    const assigneeWrap = document.createElement('span');
    assigneeWrap.className = 'task-assignee-wrap';
    const assignSelect = document.createElement('select');
    assignSelect.className = 'task-assign-select';
    assignSelect.setAttribute('aria-label', 'Assign to');
    const members = getWorkspaceMembers();
    assignSelect.innerHTML = '<option value="">Unassigned</option>' + members.map((m) => `<option value="${m.id}" ${task.assigneeId === m.id ? 'selected' : ''}>${escapeHtml(m.name)}</option>`).join('');
    assignSelect.addEventListener('change', () => { updateTaskAssignee(task.id, assignSelect.value || null); renderTasksList(); });
    assigneeWrap.appendChild(assignSelect);
    meta.appendChild(assigneeWrap);
    const taskCommentCount = getCommentsForTask(task.id).length;
    const commentBtn = document.createElement('button');
    commentBtn.type = 'button';
    commentBtn.className = 'task-comment-btn';
    commentBtn.textContent = taskCommentCount ? `💬 ${taskCommentCount}` : '💬';
    commentBtn.title = 'Comments';
    commentBtn.addEventListener('click', () => openTaskComments(task.id));
    meta.appendChild(commentBtn);
    content.append(titleEl, meta);
    row.append(check, content);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'task-delete';
    delBtn.textContent = '×';
    delBtn.setAttribute('aria-label', 'Delete task');
    delBtn.addEventListener('click', () => { deleteTask(task.id); renderTasksList(); });
    row.appendChild(delBtn);
    tasksList.appendChild(row);
  });
}

function showCalendarPanel() {
  emptyState.classList.add('hidden');
  noteEditor.classList.add('hidden');
  tasksPanel.classList.add('hidden');
  calendarPanel.classList.remove('hidden');
  renderCalendar();
}

function formatDateForInput(iso) {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function renderCalendar() {
  const y = calendarCurrentDate.getFullYear();
  const m = calendarCurrentDate.getMonth();
  calendarTitle.textContent = new Date(y, m, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });

  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  calendarWeekdays.innerHTML = weekdays.map((d) => `<span class="calendar-weekday">${d}</span>`).join('');

  const first = new Date(y, m, 1);
  const last = new Date(y, m + 1, 0);
  const startPad = first.getDay();
  const daysInMonth = last.getDate();
  const cells = [];
  for (let i = 0; i < startPad; i++) cells.push({ day: null, date: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(y, m, d);
    const dateStr = date.toISOString().slice(0, 10);
    const dayTasks = tasks.filter((t) => t.dueDate && t.dueDate.slice(0, 10) === dateStr);
    cells.push({ day: d, date: dateStr, tasks: dayTasks });
  }
  calendarGrid.innerHTML = cells.map((cell) => {
    if (!cell.day) return '<div class="calendar-cell empty"></div>';
    const count = (cell.tasks || []).length;
    const completed = (cell.tasks || []).filter((t) => t.completed).length;
    return `<div class="calendar-cell" data-date="${cell.date}"><span class="calendar-cell-day">${cell.day}</span>${count ? `<span class="calendar-cell-count">${completed}/${count}</span>` : ''}</div>`;
  }).join('');

  calendarGrid.querySelectorAll('.calendar-cell[data-date]').forEach((el) => {
    el.addEventListener('click', () => {
      const dateStr = el.dataset.date;
      const dayTasks = tasks.filter((t) => t.dueDate && t.dueDate.slice(0, 10) === dateStr);
      const d = new Date(dateStr);
      calendarDayDetailTitle.textContent = d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      calendarDayTasks.innerHTML = '';
      dayTasks.forEach((t) => {
        const li = document.createElement('li');
        li.className = 'calendar-day-task' + (t.completed ? ' completed' : '');
        li.innerHTML = `<input type="checkbox" ${t.completed ? 'checked' : ''} /><span>${escapeHtml(t.title)}</span>`;
        li.querySelector('input').addEventListener('change', () => { toggleTaskComplete(t.id); renderCalendar(); });
        calendarDayTasks.appendChild(li);
      });
      if (dayTasks.length === 0) calendarDayTasks.innerHTML = '<li class="calendar-day-empty">No tasks</li>';
      calendarDayDetail.classList.remove('hidden');
    });
  });
}

function hideCalendarDayDetail() {
  calendarDayDetail.classList.add('hidden');
}

function bindChecklistHandlers() {
  editorContent.querySelectorAll('.checklist li').forEach((li) => {
    li.replaceWith(li.cloneNode(true));
  });
  editorContent.querySelectorAll('.checklist li').forEach((li) => {
    li.addEventListener('click', (e) => {
      if (e.target.tagName === 'A' || e.target.tagName === 'IMG') return;
      const checked = li.getAttribute('data-checked') === 'true';
      li.setAttribute('data-checked', !checked);
      debouncedAutoSave();
    });
  });
}

function selectNote(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;
  activeNoteId = id;
  viewMode = 'all';
  setNavActive(navAll);
  updateDeleteButtonLabel();
  showEditor(note);
  renderSidebar();
  editorContent.focus();
}

function createNote() {
  const note = {
    id: generateId(),
    content: '',
    folderId: null,
    workspaceId: activeWorkspaceId,
    attachmentIds: [],
    checklistSort: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    deletedAt: null,
  };
  notes.unshift(note);
  saveData();
  activeNoteId = note.id;
  showEditor(note);
  renderSidebar();
  populateFolderSelect();
  editorContent.focus();
}

function createFolder(parentId = null) {
  const folder = { id: generateId(), name: `Folder ${folders.filter((f) => !f.deletedAt).length + 1}`, parentId, deletedAt: null, workspaceId: activeWorkspaceId };
  folders.push(folder);
  expandedFolderIds.add(folder.id);
  saveData();
  renderSidebar();
  populateFolderSelect();
  const nameEl = sidebarNav.querySelector(`[data-folder-id="${folder.id}"] .folder-name`);
  const group = sidebarNav.querySelector(`[data-folder-id="${folder.id}"]`);
  if (nameEl) startRenameFolder(folder, nameEl, group);
}

function deleteActiveNote() {
  if (!activeNoteId) return;
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;
  if (viewMode === 'trash') {
    notes = notes.filter((n) => n.id !== activeNoteId);
    saveData();
    activeNoteId = notes.find((n) => n.deletedAt)?.id || null;
  } else {
    note.deletedAt = Date.now();
    saveData();
    activeNoteId = getActiveNotes().find((n) => n.id !== activeNoteId)?.id || getActiveNotes()[0]?.id || null;
  }
  if (activeNoteId) selectNote(activeNoteId);
  else showEmptyState();
  renderSidebar();
  populateFolderSelect();
}

function restoreNote(id) {
  const note = notes.find((n) => n.id === id);
  if (note) {
    note.deletedAt = null;
    saveData();
    viewMode = 'all';
    navAll.classList.add('active');
    navAll.setAttribute('aria-selected', 'true');
    navTrash.classList.remove('active');
    navTrash.setAttribute('aria-selected', 'false');
    updateDeleteButtonLabel();
    renderSidebar();
  }
}

function moveNoteToFolder(folderId) {
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;
  note.folderId = folderId || null;
  note.updatedAt = Date.now();
  if (note.deletedAt) {
    note.deletedAt = null;
    viewMode = 'all';
    navAll.classList.add('active');
    navAll.setAttribute('aria-selected', 'true');
    navTrash.classList.remove('active');
    navTrash.setAttribute('aria-selected', 'false');
    updateDeleteButtonLabel();
  }
  saveData();
  renderSidebar();
}

function updateNoteContent(content) {
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;
  if (!note.versions) note.versions = [];
  const prev = (note.content || '').trim();
  if (prev) {
    note.versions.push({ content: note.content, updatedAt: note.updatedAt || Date.now() });
    if (note.versions.length > MAX_NOTE_VERSIONS) note.versions = note.versions.slice(-MAX_NOTE_VERSIONS);
  }
  note.content = content;
  note.updatedAt = Date.now();
  if (sortChecklist.checked) applyChecklistSort();
  note.checklistSort = !!sortChecklist.checked;
  saveData();
  const activeItem = sidebarNav.querySelector(`[data-id="${activeNoteId}"] .note-item-preview`);
  if (activeItem) activeItem.textContent = getPreview(content);
  const activeDateEl = sidebarNav.querySelector(`[data-id="${activeNoteId}"] .note-item-date`);
  if (activeDateEl) activeDateEl.textContent = formatDate(note.updatedAt);
  editorDate.textContent = formatDate(note.updatedAt);
}

function applyChecklistSort() {
  editorContent.querySelectorAll('.checklist').forEach((ul) => {
    const items = [...ul.querySelectorAll('li')];
    const checked = items.filter((i) => i.getAttribute('data-checked') === 'true');
    const unchecked = items.filter((i) => i.getAttribute('data-checked') !== 'true');
    ul.innerHTML = '';
    [...unchecked, ...checked].forEach((li) => ul.appendChild(li));
  });
}

function debouncedAutoSave() {
  clearTimeout(autoSaveTimeout);
  autoSaveTimeout = setTimeout(() => {
    if (activeNoteId) {
      updateNoteContent(editorContent.innerHTML);
      renderSidebar();
    }
  }, AUTO_SAVE_DELAY);
}

document.querySelectorAll('.toolbar-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    const cmd = btn.dataset.command;
    const value = btn.dataset.value;
    if (cmd === 'insertChecklist') {
      document.execCommand('insertHTML', false, '<ul class="checklist"><li data-checked="false">Item</li></ul>');
      bindChecklistHandlers();
    } else if (cmd && value) {
      document.execCommand(cmd, false, value);
    } else if (cmd) {
      document.execCommand(cmd, false, null);
    }
    debouncedAutoSave();
  });
});

sortChecklist.addEventListener('change', () => {
  if (activeNoteId) {
    const note = notes.find((n) => n.id === activeNoteId);
    if (note) {
      note.checklistSort = sortChecklist.checked;
      if (sortChecklist.checked) applyChecklistSort();
      saveData();
    }
  }
});

editorContent.addEventListener('input', debouncedAutoSave);
editorContent.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    document.execCommand('insertText', false, '\t');
    debouncedAutoSave();
  }
});
editorContent.addEventListener('click', (e) => {
  if (e.target.closest('.checklist li')) {
    setTimeout(bindChecklistHandlers, 0);
  }
});

editorContent.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.indexOf('image') !== -1) {
      e.preventDefault();
      const file = item.getAsFile();
      if (file) addAttachmentToNote(file);
      break;
    }
  }
});

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = (e) => {
      e.target.result.createObjectStore(ATTACHMENT_STORE, { keyPath: 'id' });
    };
  });
}

async function saveAttachment(id, name, type, data) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ATTACHMENT_STORE, 'readwrite');
    tx.objectStore(ATTACHMENT_STORE).put({ id, name, type, data });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadAttachment(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ATTACHMENT_STORE, 'readonly');
    const req = tx.objectStore(ATTACHMENT_STORE).get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function deleteAttachment(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ATTACHMENT_STORE, 'readwrite');
    tx.objectStore(ATTACHMENT_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function addAttachmentToNote(file) {
  if (!activeNoteId) return;
  const id = generateId();
  const reader = new FileReader();
  reader.onload = async () => {
    await saveAttachment(id, file.name, file.type, reader.result);
    const note = notes.find((n) => n.id === activeNoteId);
    if (note) {
      note.attachmentIds = note.attachmentIds || [];
      note.attachmentIds.push(id);
      note.updatedAt = Date.now();
      saveData();
      renderAttachments(note);
      attachmentsArea.classList.remove('hidden');
    }
  };
  reader.readAsDataURL(file);
}

async function removeAttachment(attId) {
  if (!activeNoteId) return;
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;
  note.attachmentIds = (note.attachmentIds || []).filter((x) => x !== attId);
  note.updatedAt = Date.now();
  saveData();
  await deleteAttachment(attId);
  renderAttachments(note);
  attachmentsArea.classList.toggle('hidden', !(note.attachmentIds || []).length);
}

async function renderAttachments(note) {
  attachmentsList.innerHTML = '';
  for (const attId of note.attachmentIds || []) {
    const att = await loadAttachment(attId);
    if (!att) continue;
    const item = document.createElement('div');
    item.className = 'attachment-item';
    if ((att.type || '').startsWith('image/')) {
      const img = document.createElement('img');
      img.src = att.data;
      img.alt = att.name;
      const link = document.createElement('a');
      link.href = att.data;
      link.download = att.name;
      link.target = '_blank';
      link.textContent = att.name;
      const removeBtn = document.createElement('button');
      removeBtn.className = 'attachment-remove';
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => removeAttachment(attId));
      item.append(img, link, removeBtn);
    } else {
      const link = document.createElement('a');
      link.href = att.data;
      link.download = att.name;
      link.textContent = att.name;
      const removeBtn = document.createElement('button');
      removeBtn.className = 'attachment-remove';
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => removeAttachment(attId));
      item.append(link, removeBtn);
    }
    attachmentsList.appendChild(item);
  }
}

attachBtn.addEventListener('click', () => fileInput.click());

function getFolderWithNotes(folderId) {
  const folder = folders.find((f) => f.id === folderId);
  if (!folder || folder.deletedAt) return null;
  const childFolders = folders.filter((f) => !f.deletedAt && f.parentId === folderId).map((f) => getFolderWithNotes(f.id)).filter(Boolean);
  const folderNotes = notes.filter((n) => !n.deletedAt && n.folderId === folderId);
  return {
    folder: { name: folder.name },
    notes: folderNotes.map((n) => ({ content: n.content, checklistSort: n.checklistSort })),
    subfolders: childFolders,
  };
}

function openShareModal(mode, folderId) {
  shareTypeSelect.value = mode;
  if (mode === 'folder' && folderId) {
    shareTypeSelect.dataset.folderId = folderId;
  } else if (mode === 'note' && activeNoteId) {
    const note = notes.find((n) => n.id === activeNoteId);
    if (note?.folderId) shareTypeSelect.dataset.folderId = note.folderId;
    else delete shareTypeSelect.dataset.folderId;
  } else {
    delete shareTypeSelect.dataset.folderId;
  }
  shareTypeSelect.querySelector('option[value="folder"]').disabled = !shareTypeSelect.dataset.folderId;
  generateShareLink();
  shareModal.classList.remove('hidden');
}

function generateShareLink() {
  const permission = document.querySelector('input[name="share-permission"]:checked')?.value || 'view';
  const type = shareTypeSelect.value;
  const folderId = shareTypeSelect.dataset.folderId;

  let payload;
  if (type === 'note' && activeNoteId) {
    const note = notes.find((n) => n.id === activeNoteId);
    if (!note) return;
    payload = { type: 'note', mode: permission, data: { content: note.content, checklistSort: note.checklistSort } };
  } else if (type === 'folder' && (folderId || (activeNoteId && notes.find((n) => n.id === activeNoteId)?.folderId))) {
    const fid = folderId || notes.find((n) => n.id === activeNoteId)?.folderId;
    const folderData = getFolderWithNotes(fid);
    if (!folderData) return;
    payload = { type: 'folder', mode: permission, data: folderData };
  } else {
    return;
  }

  const base = window.location.origin + window.location.pathname;
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  shareLinkInput.value = base + '#share=' + encoded;
}

shareNoteBtn.addEventListener('click', () => openShareModal('note'));

shareTypeSelect.addEventListener('change', () => {
  if (shareTypeSelect.value === 'folder' && activeNoteId) {
    const note = notes.find((n) => n.id === activeNoteId);
    if (note?.folderId) shareTypeSelect.dataset.folderId = note.folderId;
  }
  generateShareLink();
});

document.querySelectorAll('input[name="share-permission"]').forEach((radio) => {
  radio.addEventListener('change', generateShareLink);
});

copyLinkBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareLinkInput.value);
    copyLinkBtn.textContent = 'Copied!';
    setTimeout(() => (copyLinkBtn.textContent = 'Copy link'), 2000);
  } catch {
    shareLinkInput.select();
    document.execCommand('copy');
  }
});

closeShareModal.addEventListener('click', () => shareModal.classList.add('hidden'));
shareModalBackdrop.addEventListener('click', () => shareModal.classList.add('hidden'));

let sharedPayload = null;

function parseShareFromUrl() {
  const hash = window.location.hash || '';
  const match = hash.match(/#share=(.+)/);
  if (!match) return null;
  try {
    const json = decodeURIComponent(escape(atob(match[1])));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function showShareViewer(payload) {
  sharedPayload = payload;
  const isViewOnly = payload.mode === 'view';
  shareViewerPermission.textContent = isViewOnly ? 'View only' : 'Can edit';

  shareViewerBody.innerHTML = '';
  if (payload.type === 'note') {
    const wrap = document.createElement('div');
    wrap.className = 'share-viewer-note';
    const content = document.createElement('div');
    content.className = 'share-viewer-note-content' + (isViewOnly ? '' : ' editable');
    content.innerHTML = payload.data.content || '';
    content.contentEditable = isViewOnly ? 'false' : 'true';
    wrap.appendChild(content);
    shareViewerBody.appendChild(wrap);
  } else if (payload.type === 'workspace') {
    const wrap = document.createElement('div');
    wrap.className = 'share-viewer-folder';
    const title = document.createElement('h3');
    title.textContent = payload.data.name || 'Shared workspace';
    wrap.appendChild(title);
    const p = document.createElement('p');
    p.className = 'share-viewer-desc';
    p.textContent = `Contains ${payload.data.folders?.length || 0} folders and ${payload.data.notes?.length || 0} notes. Import to add them to your workspaces.`;
    wrap.appendChild(p);
    shareViewerBody.appendChild(wrap);
  } else if (payload.type === 'folder') {
    const wrap = document.createElement('div');
    wrap.className = 'share-viewer-folder';
    const title = document.createElement('h3');
    title.textContent = payload.data.folder?.name || 'Folder';
    wrap.appendChild(title);
    function renderFolder(data, depth = 0) {
      (data.notes || []).forEach((n) => {
        const noteDiv = document.createElement('div');
        noteDiv.className = 'share-viewer-note-preview';
        noteDiv.style.marginLeft = depth * 16 + 'px';
        const content = document.createElement('div');
        content.className = 'share-viewer-note-content' + (isViewOnly ? '' : ' editable');
        content.innerHTML = n.content || '';
        content.contentEditable = isViewOnly ? 'false' : 'true';
        noteDiv.appendChild(content);
        wrap.appendChild(noteDiv);
      });
      (data.subfolders || []).forEach((sf) => {
        const subTitle = document.createElement('h4');
        subTitle.textContent = sf.folder?.name || 'Subfolder';
        subTitle.style.marginLeft = (depth + 1) * 16 + 'px';
        wrap.appendChild(subTitle);
        renderFolder(sf, depth + 1);
      });
    }
    renderFolder(payload.data);
    shareViewerBody.appendChild(wrap);
  }

  shareViewer.classList.remove('hidden');
  history.replaceState(null, '', window.location.pathname + window.location.search);
}

function importSharedContent() {
  if (!sharedPayload) return;
  const contentEls = shareViewerBody.querySelectorAll('.share-viewer-note-content');
  let contentIdx = 0;

  if (sharedPayload.type === 'note') {
    const content = contentEls[0] ? contentEls[0].innerHTML : sharedPayload.data.content || '';
    const note = {
      id: generateId(),
      content,
      folderId: null,
      workspaceId: activeWorkspaceId,
      attachmentIds: [],
      checklistSort: sharedPayload.data.checklistSort || false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt: null,
    };
    notes.unshift(note);
    saveData();
    shareViewer.classList.add('hidden');
    sharedPayload = null;
    selectNote(note.id);
    renderSidebar();
  } else if (sharedPayload.type === 'folder') {
    const folder = {
      id: generateId(),
      name: sharedPayload.data.folder?.name || 'Shared folder',
      parentId: null,
      deletedAt: null,
      workspaceId: activeWorkspaceId,
    };
    folders.push(folder);

    function importFolderRecurse(data, parentId) {
      (data.notes || []).forEach((n) => {
        const content = contentEls[contentIdx] ? contentEls[contentIdx].innerHTML : (n.content || '');
        contentIdx++;
        notes.push({
          id: generateId(),
          content,
          folderId: parentId,
          workspaceId: activeWorkspaceId,
          attachmentIds: [],
          checklistSort: n.checklistSort || false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          deletedAt: null,
        });
      });
      (data.subfolders || []).forEach((sf) => {
        const subFolder = {
          id: generateId(),
          name: sf.folder?.name || 'Folder',
          parentId,
          deletedAt: null,
          workspaceId: activeWorkspaceId,
        };
        folders.push(subFolder);
        importFolderRecurse(sf, subFolder.id);
      });
    }
    importFolderRecurse(sharedPayload.data, folder.id);
    saveData();
    shareViewer.classList.add('hidden');
    sharedPayload = null;
    expandedFolderIds.add(folder.id);
    renderSidebar();
  } else if (sharedPayload.type === 'workspace') {
    const newWsId = generateId();
    const name = sharedPayload.data.name || 'Imported workspace';
    workspaces.push({ id: newWsId, name });
    const folderIdMap = {};
    const orderedFolders = sharedPayload.data.folders || [];
    orderedFolders.forEach((f) => { folderIdMap[f.id] = generateId(); });
    orderedFolders.forEach((f) => {
      folders.push({ id: folderIdMap[f.id], name: f.name || 'Folder', parentId: f.parentId ? folderIdMap[f.parentId] : null, deletedAt: null, workspaceId: newWsId });
    });
    (sharedPayload.data.notes || []).forEach((n) => {
      notes.push({
        id: generateId(),
        content: n.content || '',
        folderId: n.folderId ? (folderIdMap[n.folderId] || null) : null,
        workspaceId: newWsId,
        attachmentIds: [],
        checklistSort: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deletedAt: null,
      });
    });
    saveData();
    shareViewer.classList.add('hidden');
    sharedPayload = null;
    setActiveWorkspace(newWsId);
    renderSidebar();
  }
}

shareImportBtn.addEventListener('click', importSharedContent);
closeShareViewer.addEventListener('click', () => {
  shareViewer.classList.add('hidden');
  sharedPayload = null;
});
shareViewerBackdrop.addEventListener('click', () => {
  shareViewer.classList.add('hidden');
  sharedPayload = null;
});

function populateWorkspaceSelect() {
  workspaceSelect.innerHTML = workspaces.map((w) => `<option value="${w.id === null ? '' : w.id}" ${(w.id || null) === (activeWorkspaceId || null) ? 'selected' : ''}>${escapeHtml(w.name)}</option>`).join('');
}
function setActiveWorkspace(id) {
  activeWorkspaceId = id || null;
  saveData();
  renderSidebar();
  populateFolderSelect();
  if (activeNoteId) {
    const note = notes.find((n) => n.id === activeNoteId);
    if (note && (note.workspaceId || null) !== (activeWorkspaceId || null)) { showEmptyState(); activeNoteId = null; }
    else if (note) showEditor(note);
  }
}
function createWorkspace() {
  const name = (workspaceNameInput.value || '').trim() || `Workspace ${workspaces.length + 1}`;
  const id = generateId();
  workspaces.push({ id, name, members: [] });
  workspaceNameInput.value = '';
  saveData();
  populateWorkspaceSelect();
  setActiveWorkspace(id);
  workspaceModal.classList.add('hidden');
}

function renderWorkspaceMembers() {
  if (!workspaceMembersList) return;
  const members = getWorkspaceMembers();
  workspaceMembersList.innerHTML = members.map((m) => `<div class="workspace-member-item"><span>${escapeHtml(m.name)}</span><button type="button" class="btn-remove-member" data-member-id="${m.id}" aria-label="Remove member">×</button></div>`).join('');
  workspaceMembersList.querySelectorAll('.btn-remove-member').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ws = workspaces.find((w) => (w.id || null) === (activeWorkspaceId || null));
      if (!ws || !ws.members) return;
      ws.members = ws.members.filter((x) => x.id !== btn.dataset.memberId);
      saveData();
      renderWorkspaceMembers();
      renderPresence();
      populateNoteCommentAssign();
      populateTaskCommentAssign();
      populateTasksAssignSelect();
    });
  });
}
function shareWorkspace() {
  const wsId = activeWorkspaceId;
  const ws = workspaces.find((w) => (w.id || null) === (wsId || null));
  if (!ws) return;
  const wsFolders = folders.filter((f) => !f.deletedAt && (f.workspaceId || null) === (wsId || null));
  const wsNotes = notes.filter((n) => !n.deletedAt && ((n.workspaceId || null) === (wsId || null) || (n.folderId && wsFolders.some((f) => f.id === n.folderId))));
  const payload = { type: 'workspace', mode: 'edit', data: { name: ws.name, folders: wsFolders.map((f) => ({ id: f.id, name: f.name, parentId: f.parentId })), notes: wsNotes.map((n) => ({ content: n.content, folderId: n.folderId })) } };
  const base = window.location.origin + window.location.pathname;
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  try { navigator.clipboard.writeText(base + '#share=' + encoded); } catch { }
  shareWorkspaceBtn.textContent = 'Link copied!';
  setTimeout(() => { shareWorkspaceBtn.textContent = 'Share workspace link'; }, 2000);
}

workspaceSelect.addEventListener('change', () => {
  setActiveWorkspace(workspaceSelect.value || null);
  if (presenceYou && presenceTeam) renderPresence();
  populateNoteCommentAssign();
  populateTasksAssignSelect();
});
workspaceMenuBtn.addEventListener('click', () => {
  workspaceModal.classList.remove('hidden');
  renderWorkspaceMembers();
});
workspaceModalBackdrop.addEventListener('click', () => workspaceModal.classList.add('hidden'));
closeWorkspaceModal.addEventListener('click', () => workspaceModal.classList.add('hidden'));
createWorkspaceBtn.addEventListener('click', createWorkspace);
shareWorkspaceBtn.addEventListener('click', shareWorkspace);
if (addWorkspaceMemberBtn && workspaceMemberInput) {
  addWorkspaceMemberBtn.addEventListener('click', () => {
    const name = (workspaceMemberInput.value || '').trim();
    if (!name) return;
    const ws = workspaces.find((w) => (w.id || null) === (activeWorkspaceId || null));
    if (!ws) return;
    if (!ws.members) ws.members = [];
    ws.members.push({ id: generateId(), name });
    workspaceMemberInput.value = '';
    saveData();
    renderWorkspaceMembers();
    renderPresence();
    populateNoteCommentAssign();
    populateTaskCommentAssign();
    populateTasksAssignSelect();
  });
}

commentsToggle.addEventListener('click', () => {
  const open = commentsPanel.classList.toggle('hidden');
  commentsToggle.setAttribute('aria-expanded', open ? 'false' : 'true');
  commentsToggle.querySelector('.comments-toggle-icon').textContent = open ? '▸' : '▾';
});
noteCommentAdd.addEventListener('click', () => {
  const text = (noteCommentInput.value || '').trim();
  if (!text || !activeNoteId) return;
  const assignEl = document.getElementById('note-comment-assign');
  const assigneeId = (assignEl && assignEl.value) || null;
  addComment(activeNoteId, null, text, assigneeId);
  noteCommentInput.value = '';
  if (assignEl) assignEl.value = '';
  renderNoteComments();
});
noteCommentInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') noteCommentAdd.click(); });
taskCommentAdd.addEventListener('click', () => {
  const text = (taskCommentInput.value || '').trim();
  if (!text || !activeTaskIdForComments) return;
  const assignEl = document.getElementById('task-comment-assign');
  const assigneeId = (assignEl && assignEl.value) || null;
  addComment(null, activeTaskIdForComments, text, assigneeId);
  taskCommentInput.value = '';
  if (assignEl) assignEl.value = '';
  const list = getCommentsForTask(activeTaskIdForComments);
  taskCommentsList.innerHTML = list.map((c) => {
    const assignee = c.assigneeId ? getMemberName(c.assigneeId) : null;
    return `<div class="comment-item"><span class="comment-author">${escapeHtml(c.author)}</span>${assignee ? `<span class="comment-assignee">→ ${escapeHtml(assignee)}</span>` : ''}<span class="comment-date">${formatDate(c.createdAt)}</span><p class="comment-text">${escapeHtml(c.text)}</p></div>`;
  }).join('');
  renderTasksList();
});
taskCommentInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') taskCommentAdd.click(); });
closeTaskComments.addEventListener('click', closeTaskCommentsModal);
taskCommentsBackdrop.addEventListener('click', closeTaskCommentsModal);

if (noteHistoryBtn) noteHistoryBtn.addEventListener('click', openHistoryModal);
if (historyModalBackdrop) historyModalBackdrop.addEventListener('click', closeHistoryModalFn);
if (closeHistoryModal) closeHistoryModal.addEventListener('click', closeHistoryModalFn);
if (restoreVersionBtn) {
  restoreVersionBtn.addEventListener('click', () => {
    if (!selectedHistoryVersion || !editorContent) return;
    editorContent.innerHTML = selectedHistoryVersion.content || '';
    updateNoteContent(editorContent.innerHTML);
    closeHistoryModalFn();
  });
}

fileInput.addEventListener('change', (e) => {
  for (const file of e.target.files || []) addAttachmentToNote(file);
  e.target.value = '';
});

searchInput.addEventListener('input', () => renderSidebar());

function updateDeleteButtonLabel() {
  deleteNoteBtn.textContent = viewMode === 'trash' ? 'Delete permanently' : 'Move to trash';
}

function setNavActive(tab) {
  [navAll, navTasks, navCalendar, navTrash].forEach((t) => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
  tab.classList.add('active');
  tab.setAttribute('aria-selected', 'true');
}

navAll.addEventListener('click', () => {
  viewMode = 'all';
  setNavActive(navAll);
  updateDeleteButtonLabel();
  renderSidebar();
  if (activeNoteId) showEditor(notes.find((n) => n.id === activeNoteId));
  else showEmptyState();
});

navTasks.addEventListener('click', () => {
  viewMode = 'tasks';
  setNavActive(navTasks);
  showTasksPanel();
  renderSidebar();
});

navCalendar.addEventListener('click', () => {
  viewMode = 'calendar';
  setNavActive(navCalendar);
  showCalendarPanel();
  renderSidebar();
});

navTrash.addEventListener('click', () => {
  viewMode = 'trash';
  setNavActive(navTrash);
  updateDeleteButtonLabel();
  renderSidebar();
  if (activeNoteId && !notes.find((n) => n.id === activeNoteId)?.deletedAt) {
    showEmptyState();
    activeNoteId = null;
  }
});

convertToTaskBtn.addEventListener('click', convertSelectionToTask);

tasksFolderFilter.addEventListener('change', () => renderTasksList());

addTaskBtn.addEventListener('click', () => {
  const title = (tasksAddInput.value || '').trim();
  if (!title) return;
  const folderId = tasksFolderFilter.value || null;
  const assigneeId = (tasksAssignSelect && tasksAssignSelect.value) || null;
  createTask(title, null, folderId, assigneeId);
  tasksAddInput.value = '';
  if (tasksAssignSelect) tasksAssignSelect.value = '';
  renderTasksList();
});
tasksAddInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { addTaskBtn.click(); }
});

calendarPrev.addEventListener('click', () => {
  calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() - 1);
  renderCalendar();
});
calendarNext.addEventListener('click', () => {
  calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() + 1);
  renderCalendar();
});
closeDayDetail.addEventListener('click', hideCalendarDayDetail);

loadData();
if (workspaces.length === 0) workspaces = [{ id: null, name: 'Default', members: [] }];
populateWorkspaceSelect();

newNoteBtn.addEventListener('click', createNote);
newFolderBtn.addEventListener('click', () => createFolder(null));
deleteNoteBtn.addEventListener('click', deleteActiveNote);

folderSelect.addEventListener('change', (e) => moveNoteToFolder(e.target.value || null));

updateDeleteButtonLabel();
if (getActiveNotes().length > 0) {
  selectNote(getActiveNotes()[0].id);
} else {
  showEmptyState();
  renderSidebar();
}

const urlShare = parseShareFromUrl();
if (urlShare) {
  showShareViewer(urlShare);
}
