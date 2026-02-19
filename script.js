const STORAGE_KEY = 'notes-app-v4';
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
const navTrash = document.getElementById('nav-trash');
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

let notes = [];
let folders = [];
let attachments = {};
let activeNoteId = null;
let expandedFolderIds = new Set();
let viewMode = 'all';
let autoSaveTimeout = null;
let searchIndex = null;
const AUTO_SAVE_DELAY = 400;
const UNCATEGORIZED = '';

function loadData() {
  try {
    let data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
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
    }));
    notes = (parsed.notes || []).map((n) => ({
      id: n.id || generateId(),
      content: n.content ?? '',
      folderId: n.folderId ?? null,
      attachmentIds: Array.isArray(n.attachmentIds) ? n.attachmentIds : [],
      checklistSort: n.checklistSort ?? false,
      createdAt: n.createdAt || Date.now(),
      updatedAt: n.updatedAt || n.createdAt || Date.now(),
      deletedAt: n.deletedAt ?? null,
    }));
    folders.forEach((f) => { if (!f.deletedAt) expandedFolderIds.add(f.id); });
  } catch {
    notes = [];
    folders = [];
  }
  buildSearchIndex();
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ notes, folders }));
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

function getRootFolders() {
  return folders.filter((f) => !f.deletedAt && !f.parentId);
}

function getChildFolders(parentId) {
  return folders.filter((f) => !f.deletedAt && (f.parentId || null) === (parentId || null));
}

function getNotesInFolder(folderId, filterBySearch = true) {
  const id = folderId || null;
  let list = notes.filter((n) => !n.deletedAt && (n.folderId || null) === id);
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
}

function showEditor(note) {
  emptyState.classList.add('hidden');
  noteEditor.classList.remove('hidden');
  editorContent.innerHTML = note.content || '';
  editorDate.textContent = formatDate(note.updatedAt || note.createdAt);
  populateFolderSelect();
  sortChecklist.checked = !!note.checklistSort;
  bindChecklistHandlers();
  renderAttachments(note);
  attachmentsArea.classList.toggle('hidden', !(note.attachmentIds || []).length);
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
  showEditor(note);
  renderSidebar();
  editorContent.focus();
}

function createNote() {
  const note = {
    id: generateId(),
    content: '',
    folderId: null,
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
  const folder = { id: generateId(), name: `Folder ${folders.filter((f) => !f.deletedAt).length + 1}`, parentId, deletedAt: null };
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
fileInput.addEventListener('change', (e) => {
  for (const file of e.target.files || []) addAttachmentToNote(file);
  e.target.value = '';
});

searchInput.addEventListener('input', () => renderSidebar());
function updateDeleteButtonLabel() {
  deleteNoteBtn.textContent = viewMode === 'trash' ? 'Delete permanently' : 'Move to trash';
}

navAll.addEventListener('click', () => {
  viewMode = 'all';
  navAll.classList.add('active');
  navAll.setAttribute('aria-selected', 'true');
  navTrash.classList.remove('active');
  navTrash.setAttribute('aria-selected', 'false');
  updateDeleteButtonLabel();
  renderSidebar();
});
navTrash.addEventListener('click', () => {
  viewMode = 'trash';
  navTrash.classList.add('active');
  navTrash.setAttribute('aria-selected', 'true');
  navAll.classList.remove('active');
  navAll.setAttribute('aria-selected', 'false');
  updateDeleteButtonLabel();
  renderSidebar();
  if (activeNoteId && !notes.find((n) => n.id === activeNoteId)?.deletedAt) {
    showEmptyState();
    activeNoteId = null;
  }
});

loadData();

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
