/* Simple client-only Community Issue Tracker
Data model stored in localStorage under key 'cit_issues'
*/
const STORAGE_KEY = 'cit_issues_v1'

// Utilities
const uid = () => 'i_' + Math.random().toString(36).slice(2, 9)
const timeNow = () => new Date().toISOString()

// Show toast notification
function showToast(message, type = 'default', duration = 3000) {
  const toast = document.getElementById('toast')
  toast.textContent = message
  toast.className = 'toast'
  toast.classList.add(type, 'visible')

  setTimeout(() => {
    toast.classList.remove('visible')
  }, duration)
}

// Seed sample data if none
function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seed = [
        { id: uid(), title: 'Pothole near central bus stop', category: 'Road / Pothole', location: 'Central Bus Stop', description: 'Large pothole getting worse, dangerous at night.', status: 'open', createdAt: timeNow(), comments: [] },
        { id: uid(), title: 'Broken streetlight on Maple Ave', category: 'Streetlight', location: '15 Maple Ave', description: 'Lamp not working for 3 weeks.', status: 'progress', createdAt: timeNow(), comments: [] }
      ]
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
      return seed
    }
    return JSON.parse(raw)
  } catch (e) {
    console.error(e);
    showToast('Error reading stored data', 'error', 5000)
    return []
  }
}

function writeStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (e) {
    console.error(e)
    showToast('Error saving data. Storage might be full.', 'error', 5000)
  }
}

// App state
let issues = readStorage()
let filterStatus = 'all'
let searchTerm = ''
let sortBy = 'newest'

// DOM refs
const issuesList = document.getElementById('issuesList')
const issueForm = document.getElementById('issueForm')
const countEl = document.getElementById('count')
const statusFilters = document.getElementById('statusFilters')
const searchInput = document.getElementById('search')
const sortSelect = document.getElementById('sortBy')
const clearAllBtn = document.getElementById('clearAll')

function render() {
  // apply filters
  let out = issues.slice()
  if (filterStatus !== 'all') out = out.filter(i => i.status === filterStatus)
  if (searchTerm) out = out.filter(i => (i.title + i.location + i.description).toLowerCase().includes(searchTerm.toLowerCase()))
  // sort
  out.sort((a, b) => sortBy === 'newest' ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt))

  issuesList.innerHTML = ''
  if (out.length === 0) {
    if (issues.length === 0) {
      // No issues at all
      issuesList.innerHTML = `
                    <div class="empty-state">
                        <svg width="64" height="41" viewBox="0 0 64 41" xmlns="http://www.w3.org/2000/svg">
                            <g transform="translate(0 1)" fill="none" fill-rule="evenodd">
                                <ellipse fill="#F5F5F5" cx="32" cy="33" rx="32" ry="7"></ellipse>
                                <g fill-rule="nonzero" stroke="#D9D9D9">
                                    <path d="M55 12.76L44.854 1.258C44.367.474 43.656 0 42.907 0H21.093c-.749 0-1.46.474-1.947 1.257L9 12.761V22h46v-9.24z"></path>
                                    <path d="M41.613 15.931c0-1.605.994-2.93 2.227-2.931H55v18.137C55 33.26 53.68 35 52.05 35h-40.1C10.32 35 9 33.259 9 31.137V13h11.16c1.233 0 2.227 1.323 2.227 2.928v.022c0 1.605 1.005 2.901 2.237 2.901h14.752c1.232 0 2.237-1.308 2.237-2.913v-.007z" fill="#FAFAFA"></path>
                                </g>
                            </g>
                        </svg>
                        <h3>No issues reported yet</h3>
                        <p>Be the first to report a community issue using the form on the left.</p>
                    </div>
                `
    } else {
      // Issues exist but filtered out
      issuesList.innerHTML = '<div class="muted" style="text-align:center;padding:40px 20px">No issues match your filters.</div>'
    }
    countEl.textContent = '0 issues'
    return
  }

  out.forEach(i => {
    const el = document.createElement('div')
    el.className = 'issue'
    el.innerHTML = `
          <div class="left">
            <h3>${escapeHtml(i.title)}</h3>
            <div class="meta">
              <span>${i.category}</span>
              <span>${i.location || 'Location not provided'}</span>
              <span>${new Date(i.createdAt).toLocaleString()}</span>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:end;gap:8px">
            <div class="status ${statusClass(i.status)}">${statusLabel(i.status)}</div>
            <div class="controls">
              <button class="small" data-action="view" data-id="${i.id}" aria-label="View issue details">View</button>
              <button class="small" data-action="change" data-id="${i.id}" aria-label="Change issue status">Change</button>
            </div>
          </div>
        `
    issuesList.appendChild(el)
  })

  countEl.textContent = `${out.length} issue${out.length === 1 ? '' : 's'}`
}

function statusClass(s) { if (s === 'open') return 'open'; if (s === 'progress') return 'progress'; return 'resolved' }
function statusLabel(s) { if (s === 'open') return 'Open'; if (s === 'progress') return 'In Progress'; return 'Resolved' }

// basic XSS escape for insertion
function escapeHtml(str) { return String(str || '').replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m] }) }

// Handlers
issueForm.addEventListener('submit', e => {
  e.preventDefault()
  const title = document.getElementById('title').value.trim()
  const category = document.getElementById('category').value
  const location = document.getElementById('location').value.trim()
  const desc = document.getElementById('desc').value.trim()
  if (!title) {
    showToast('Please enter a title', 'warning')
    document.getElementById('title').focus()
    return
  }
  const newIssue = { id: uid(), title, category, location, description: desc, status: 'open', createdAt: timeNow(), comments: [] }
  issues.unshift(newIssue)
  writeStorage(issues)
  issueForm.reset()
  render()
  showToast('Issue reported successfully!', 'success')
})

statusFilters.addEventListener('click', e => {
  const chip = e.target.closest('.chip')
  if (!chip) return
  Array.from(statusFilters.querySelectorAll('.chip')).forEach(c => c.classList.remove('active'))
  chip.classList.add('active')
  filterStatus = chip.dataset.status
  render()
})

searchInput.addEventListener('input', e => { searchTerm = e.target.value; render() })
sortSelect.addEventListener('change', e => { sortBy = e.target.value; render() })

// delegate view/change buttons
issuesList.addEventListener('click', e => {
  const btn = e.target.closest('button')
  if (!btn) return
  const action = btn.dataset.action
  const id = btn.dataset.id
  const issue = issues.find(x => x.id === id)
  if (!issue) return
  if (action === 'view') openModal(issue)
  if (action === 'change') showChangePrompt(issue)
})

function openModal(issue) {
  const modal = document.getElementById('detailModal')
  document.getElementById('detailTitle').textContent = issue.title
  const body = document.getElementById('detailBody')
  body.innerHTML = `
        <div style="display:flex;gap:16px;flex-direction:column">
          <div><strong>Category:</strong> ${escapeHtml(issue.category)}</div>
          <div><strong>Location:</strong> ${escapeHtml(issue.location || 'Not provided')}</div>
          <div style="margin-top:8px"><strong>Description</strong><p class="muted">${escapeHtml(issue.description || '—')}</p></div>
          <div style="margin-top:8px"><strong>Status:</strong> <span class="status ${statusClass(issue.status)}">${statusLabel(issue.status)}</span></div>
          <div style="margin-top:12px">
            <strong>Comments</strong>
            <div id="commentsList">
              ${issue.comments.length ? issue.comments.map(c => `<div style=\"padding:12px;border-radius:8px;border:1px solid #f1f5f9;margin-top:8px;background:#f8fafc\">${escapeHtml(c.text)}<div class=\"muted\" style=\"font-size:12px;margin-top:6px\">${new Date(c.createdAt).toLocaleString()}</div></div>`).join('') : '<div class="muted">No comments yet.</div>'}
            </div>
            <div style="margin-top:12px;display:flex;gap:8px">
              <input id="newComment" placeholder="Add a comment" style="flex:1;padding:10px;border-radius:8px;border:1px solid #e6e9ef" />
              <button id="addCommentBtn" class="small">Add</button>
            </div>
          </div>
          <div style="display:flex;gap:8px;margin-top:16px">
            <button class="btn-ghost small" id="deleteIssue">Delete</button>
            <div style="flex:1"></div>
            <button id="markOpen" class="btn-ghost small">Mark Open</button>
            <button id="markProgress" class="btn-ghost small">Mark In Progress</button>
            <button id="markResolved" class="btn-ghost small">Mark Resolved</button>
          </div>
        </div>
      `
  modal.style.display = 'flex'

  // wire modal buttons
  document.getElementById('closeModal').onclick = () => { modal.style.display = 'none' }
  document.getElementById('addCommentBtn').onclick = () => {
    const txt = document.getElementById('newComment').value.trim()
    if (!txt) return
    issue.comments.push({ id: uid(), text: txt, createdAt: timeNow() })
    writeStorage(issues)
    showToast('Comment added', 'success')
    openModal(issue) // re-open to refresh
  }
  document.getElementById('deleteIssue').onclick = () => {
    if (!confirm('Delete this issue?')) return
    issues = issues.filter(x => x.id !== issue.id)
    writeStorage(issues)
    modal.style.display = 'none'
    render()
    showToast('Issue deleted', 'success')
  }
  document.getElementById('markOpen').onclick = () => {
    issue.status = 'open';
    writeStorage(issues);
    openModal(issue);
    render();
    showToast('Status changed to Open', 'success')
  }
  document.getElementById('markProgress').onclick = () => {
    issue.status = 'progress';
    writeStorage(issues);
    openModal(issue);
    render();
    showToast('Status changed to In Progress', 'success')
  }
  document.getElementById('markResolved').onclick = () => {
    issue.status = 'resolved';
    writeStorage(issues);
    openModal(issue);
    render();
    showToast('Status changed to Resolved', 'success')
  }
}

document.getElementById('closeModal').addEventListener('click', () => { document.getElementById('detailModal').style.display = 'none' })

function showChangePrompt(issue) {
  const choice = prompt('Change status to (open / progress / resolved). Leave blank to cancel.', issue.status)
  if (!choice) return
  const v = choice.trim().toLowerCase()
  if (!['open', 'progress', 'resolved'].includes(v)) {
    showToast('Invalid status. Use open, progress or resolved.', 'warning')
    return
  }
  issue.status = v
  writeStorage(issues)
  render()
  showToast(`Status changed to ${statusLabel(v)}`, 'success')
}

clearAllBtn.addEventListener('click', () => {
  if (!confirm('Clear ALL issues from local storage? This cannot be undone.')) return
  issues = []
  writeStorage(issues)
  render()
  showToast('All issues cleared', 'success')
})

// initial render
render()

// close modal on backdrop click
document.getElementById('detailModal').addEventListener('click', e => { if (e.target.id === 'detailModal') e.target.style.display = 'none' })

