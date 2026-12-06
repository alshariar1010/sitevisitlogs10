const adminModal = document.getElementById('adminModal');
const secretAdminTrigger = document.getElementById('secretAdminTrigger');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelModalBtn = document.getElementById('cancelModalBtn');
const visitForm = document.getElementById('visitForm');
const visitsContainer = document.getElementById('visitsContainer');
const loading = document.getElementById('loading');
const statusMsg = document.getElementById('statusMsg');
const adminSecretInput = document.getElementById('adminSecret');
const searchInput = document.getElementById('searchInput');

// Navbar Admin Controls
const adminBadge = document.getElementById('adminBadge');
const openAdminFromBadge = document.getElementById('openAdminFromBadge');
const logoutAdminBtn = document.getElementById('logoutAdminBtn');

const paginationEl = document.getElementById('pagination');
const singleBar = document.getElementById('singleBar');
const toastEl = document.getElementById('toast');
const searchWrap = searchInput.parentElement;

const categoryFilterEl = document.getElementById('categoryFilter');
const categoryPickerEl = document.getElementById('categoryPicker');
const authorInput = document.getElementById('authorName');

// ক্যাটাগরি: কী, লেবেল, আইকন
const CATEGORIES = [
  { key: 'note',         label: 'Note',          icon: ['M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'] },
  { key: 'knowledge',    label: 'Basic Knowledge', icon: ['M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253'] },
  { key: 'announcement', label: 'Announcement',  icon: ['M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9'] },
  { key: 'location',     label: 'Location',      icon: ['M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z', 'M15 11a3 3 0 11-6 0 3 3 0 016 0z'] },
  { key: 'event',        label: 'Event',         icon: ['M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z'] },
  { key: 'job',          label: 'Job Circular',  icon: ['M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z'] }
];
const ALL_ICON = ['M4 6h16M4 12h16M4 18h7'];
const catByKey = Object.fromEntries(CATEGORIES.map(c => [c.key, c]));

function iconSVG(paths, cls = 'w-3.5 h-3.5') {
  return `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">${paths.map(d => `<path stroke-linecap="round" stroke-linejoin="round" d="${d}" />`).join('')}</svg>`;
}

// ভেরিফাইড ব্যাজ
const verifiedSVG = `
  <svg class="w-4 h-4 text-indigo-400" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" d="M12 2.5l2.3 1.8 2.9-.2 1.1 2.7 2.5 1.6-.7 2.8.7 2.8-2.5 1.6-1.1 2.7-2.9-.2L12 21.5l-2.3-1.8-2.9.2-1.1-2.7L3.2 15.6l.7-2.8-.7-2.8 2.5-1.6 1.1-2.7 2.9.2L12 2.5z" />
    <path fill="none" stroke="#0a0a0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8.6 12.2l2.5 2.5 4.4-4.9" />
  </svg>`;

const PAGE_SIZE = 10; // প্রতি পেজে পোস্ট সংখ্যা
let allVisits = [];
let currentPage = 1;
let currentTerm = '';
let currentCategory = 'all';

// শেয়ার লিংক: /post/<id> খুললে শুধু ওই পোস্ট দেখানো হবে
const singleMatch = location.pathname.match(/^\/post\/([a-f0-9]{24})\/?$/i);
const singleId = singleMatch ? singleMatch[1] : null;

// কে কোন পোস্টে লাভ দিয়েছে (এই ব্রাউজারে সেভ থাকে)
function getLikedSet() {
  try { return new Set(JSON.parse(localStorage.getItem('likedVisits') || '[]')); }
  catch { return new Set(); }
}
function saveLikedSet(set) {
  try { localStorage.setItem('likedVisits', JSON.stringify([...set])); } catch {}
}
const pendingLoves = new Set();

// ফুটারে বর্তমান সাল সেট করা
document.getElementById('currentYear').textContent = new Date().getFullYear();

// আজকের তারিখ ডিফল্ট হিসেবে সেট করা
document.getElementById('visitDate').valueAsDate = new Date();

// অ্যাডমিন মোড চেক ও UI আপডেট
function checkAdminSession() {
  const savedKey = localStorage.getItem('adminSecret');
  if (savedKey) {
    adminSecretInput.value = savedKey;
    adminBadge.classList.remove('hidden');
    adminBadge.classList.add('flex');
  } else {
    adminBadge.classList.add('hidden');
    adminBadge.classList.remove('flex');
  }
}

// মডাল ওপেন ও ক্লোজ ফাংশন
function openModal() {
  adminModal.classList.remove('hidden');
  adminModal.classList.add('flex');
  prefillAdminForm();
  document.getElementById('siteName').focus();
}

function closeModal() {
  adminModal.classList.add('hidden');
  adminModal.classList.remove('flex');
}

// ফুটারের লক বাটনে ক্লিক করলে মডাল খুলবে
secretAdminTrigger.addEventListener('click', openModal);
openAdminFromBadge.addEventListener('click', openModal);
closeModalBtn.addEventListener('click', closeModal);
cancelModalBtn.addEventListener('click', closeModal);

// মডালের বাইরে ক্লিক করলে বন্ধ হবে
adminModal.addEventListener('click', (e) => {
  if (e.target === adminModal) closeModal();
});

// কিবোর্ড শর্টকাট: Ctrl + Shift + A চাপলে অ্যাডমিন প্যানেল খুলবে
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
    e.preventDefault();
    adminModal.classList.contains('hidden') ? openModal() : closeModal();
  }
  if (e.key === 'Escape' && !adminModal.classList.contains('hidden')) {
    closeModal();
  }
});

// অ্যাডমিন লগআউট / লক
logoutAdminBtn.addEventListener('click', () => {
  localStorage.removeItem('adminSecret');
  adminSecretInput.value = '';
  checkAdminSession();
  renderVisits();
});

// XSS প্রোটেকশন
function escapeHTML(str) {
  return String(str).replace(/[&<>'"]/g, tag => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[tag]));
}

// তারিখ সুন্দর ফরম্যাটে দেখানো (যেমন: 05 Dec, 2026)
function formatDate(dateStr) {
  const date = new Date(dateStr);
  if (isNaN(date)) return escapeHTML(dateStr);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

// ডাটাবেস থেকে ভিজিট লোড করা
async function loadVisits() {
  try {
    const res = await fetch('/api/visits');
    allVisits = await res.json();
    loading.classList.add('hidden');

    // স্ট্যাটাস আপডেট
    document.getElementById('totalVisitsCount').textContent = allVisits.length;
    document.getElementById('latestVisitDate').textContent =
      allVisits.length > 0 ? formatDate(allVisits[0].visitDate) : '--';

    renderVisits();
  } catch (err) {
    loading.innerHTML = `<div class="card rounded-xl p-6 text-center text-red-400 text-sm">ডাটা লোড করা যায়নি। সার্ভার চালু আছে কি না দেখুন।</div>`;
  }
}

function getFilteredVisits() {
  const term = currentTerm;
  return allVisits.filter(v => {
    const cat = catByKey[v.category] ? v.category : 'note';
    if (currentCategory !== 'all' && cat !== currentCategory) return false;
    if (!term) return true;
    return v.siteName.toLowerCase().includes(term) ||
      v.description.toLowerCase().includes(term) ||
      v.visitDate.includes(term) ||
      (v.author || '').toLowerCase().includes(term);
  });
}

const heartSVG = `
  <svg class="w-4 h-4 transition" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
    <path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>`;

const linkSVG = `
  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
    <path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
  </svg>`;

// একটি কার্ডের HTML
function cardHTML(v, isAdmin, likedSet, i = 0) {
  const number = allVisits.length - allVisits.indexOf(v);
  const liked = likedSet.has(v._id);
  const loves = v.loves || 0;
  const cat = catByKey[v.category] || catByKey.note;
  const author = (v.author || '').trim();

  return `
    <article id="post-${v._id}" class="card fade-up rounded-xl p-6 sm:p-7" style="animation-delay:${Math.min(i, 9) * 45}ms">
      <div class="flex items-center justify-between gap-3 mb-4">
        <div class="flex items-center gap-2.5 flex-wrap text-xs text-slate-400 tabular-nums">
          <span class="inline-flex items-center gap-1.5 font-medium text-slate-200 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">${iconSVG(cat.icon)}${cat.label}</span>
          <time>${formatDate(v.visitDate)}</time>
          <span class="text-slate-600">·</span>
          <span>#${number}</span>
        </div>

        ${isAdmin ? `
          <button onclick="deleteVisit('${v._id}')" title="ডিলিট করুন"
            class="btn focus-ring inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-400 hover:bg-red-500/10 px-2 py-1 -mr-2 rounded-md">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            ডিলিট
          </button>
        ` : ''}
      </div>

      <h3 class="heading text-lg sm:text-xl font-semibold text-slate-50">${escapeHTML(v.siteName)}</h3>

      <p class="text-[15px] text-slate-300 mt-2.5 leading-7 whitespace-pre-line">${escapeHTML(v.description)}</p>

      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 mt-6 pt-5 border-t border-white/[0.06]">
        ${author ? `
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-6 h-6 shrink-0 rounded-full bg-white/10 text-slate-200 text-[11px] font-semibold flex items-center justify-center">${escapeHTML([...author][0].toUpperCase())}</span>
            <span class="text-[13px] font-medium text-slate-200 truncate">${escapeHTML(author)}</span>
            <span title="Verified" aria-label="Verified" class="shrink-0 inline-flex">${verifiedSVG}</span>
          </div>` : '<div></div>'}

        <div class="flex items-center gap-2">
          <button type="button" data-love="${v._id}" aria-pressed="${liked}" title="লাভ দিন"
            class="love-btn btn focus-ring inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-white/20 px-3 py-1.5 rounded-lg ${liked ? 'liked' : ''}">
            ${heartSVG}
            <span class="love-count tabular-nums">${loves}</span>
          </button>

          <button type="button" data-share="${v._id}" title="পোস্টের লিংক কপি করুন"
            class="btn focus-ring inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-white/20 px-3 py-1.5 rounded-lg">
            ${linkSVG}
            লিংক কপি
          </button>
        </div>
      </div>
    </article>`;
}

function emptyHTML(msg) {
  return `
    <div class="card fade-up rounded-xl px-6 py-14 text-center">
      <p class="text-sm text-slate-400">${msg}</p>
    </div>`;
}

// কার্ড রেন্ডার করা (সার্চ + পেজিনেশন + সিঙ্গেল পোস্ট ভিউ)
function renderVisits() {
  const isAdmin = Boolean(localStorage.getItem('adminSecret'));
  const likedSet = getLikedSet();

  // শেয়ার লিংক ভিউ: শুধু একটি পোস্ট
  if (singleId) {
    searchWrap.classList.add('hidden');
    categoryFilterEl.classList.add('hidden');
    singleBar.classList.remove('hidden');
    paginationEl.innerHTML = '';
    const v = allVisits.find(x => x._id === singleId);
    visitsContainer.innerHTML = v
      ? cardHTML(v, isAdmin, likedSet, 0)
      : emptyHTML('এই ভিজিটটি পাওয়া যায়নি বা ডিলিট করা হয়েছে।');
    return;
  }

  renderCategoryFilter();
  const filtered = getFilteredVisits();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  if (filtered.length === 0) {
    visitsContainer.innerHTML = emptyHTML((currentTerm || currentCategory !== 'all')
      ? 'এই খোঁজার সাথে মিলে এমন কোনো ভিজিট নেই।'
      : 'এখনো কোনো ভিজিট যোগ করা হয়নি।');
    paginationEl.innerHTML = '';
    return;
  }

  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);
  visitsContainer.innerHTML = pageItems.map((v, i) => cardHTML(v, isAdmin, likedSet, i)).join('');
  renderPagination(totalPages);
}

// পেজ নম্বর বাটন
function renderPagination(totalPages) {
  if (totalPages <= 1) {
    paginationEl.innerHTML = '';
    return;
  }

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }

  const base = 'btn focus-ring min-w-[2.25rem] h-9 px-3 inline-flex items-center justify-center rounded-lg text-[13px] font-medium border tabular-nums';
  const idle = 'text-slate-300 bg-white/[0.03] border-white/10 hover:border-white/20 hover:text-white';
  const active = 'text-slate-900 bg-slate-100 border-slate-100';
  const disabled = 'text-slate-600 bg-white/[0.03] border-white/5 cursor-not-allowed';

  paginationEl.innerHTML = `
    <button data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''}
      class="${base} ${currentPage === 1 ? disabled : idle}">← আগের</button>
    ${pages.map(p => p === '…'
      ? `<span class="px-1 text-slate-500">…</span>`
      : `<button data-page="${p}" class="${base} ${p === currentPage ? active : idle}" ${p === currentPage ? 'aria-current="page"' : ''}>${p}</button>`
    ).join('')}
    <button data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''}
      class="${base} ${currentPage === totalPages ? disabled : idle}">পরের →</button>
  `;
}

paginationEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-page]');
  if (!btn || btn.disabled) return;
  currentPage = Number(btn.dataset.page);
  renderVisits();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// লাভ ও শেয়ার বাটন (ইভেন্ট ডেলিগেশন)
visitsContainer.addEventListener('click', (e) => {
  const loveBtn = e.target.closest('[data-love]');
  if (loveBtn) return toggleLove(loveBtn.dataset.love, loveBtn);

  const shareBtn = e.target.closest('[data-share]');
  if (shareBtn) return copyPostLink(shareBtn.dataset.share);
});

// লাভ দেওয়া / তুলে নেওয়া
async function toggleLove(id, btn) {
  const visit = allVisits.find(v => v._id === id);
  if (!visit || pendingLoves.has(id)) return;

  const likedSet = getLikedSet();
  const wasLiked = likedSet.has(id);
  const prevLoves = visit.loves || 0;

  // সঙ্গে সঙ্গে UI আপডেট (optimistic)
  if (wasLiked) likedSet.delete(id); else likedSet.add(id);
  visit.loves = Math.max(0, prevLoves + (wasLiked ? -1 : 1));
  saveLikedSet(likedSet);
  paintLove(btn, !wasLiked, visit.loves, !wasLiked);

  pendingLoves.add(id);
  try {
    const res = await fetch(`/api/visits/${id}/love`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: wasLiked ? 'unlike' : 'like' })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    visit.loves = data.loves; // সার্ভারের আসল সংখ্যা
    paintLove(btn, !wasLiked, visit.loves, false);
  } catch (err) {
    // ব্যর্থ হলে আগের অবস্থায় ফেরত
    if (wasLiked) likedSet.add(id); else likedSet.delete(id);
    visit.loves = prevLoves;
    saveLikedSet(likedSet);
    paintLove(btn, wasLiked, prevLoves, false);
    showToast('লাভ সেভ করা যায়নি। আবার চেষ্টা করুন।', true);
  } finally {
    pendingLoves.delete(id);
  }
}

function renderCategoryFilter() {
  const counts = {};
  allVisits.forEach(v => {
    const k = catByKey[v.category] ? v.category : 'note';
    counts[k] = (counts[k] || 0) + 1;
  });
  const items = [{ key: 'all', label: 'All', icon: ALL_ICON }, ...CATEGORIES];

  categoryFilterEl.innerHTML = items.map(c => {
    const active = c.key === currentCategory;
    const n = c.key === 'all' ? allVisits.length : (counts[c.key] || 0);
    const style = active
      ? 'text-slate-900 bg-slate-100 border-slate-100'
      : 'text-slate-300 bg-white/[0.03] border-white/10 hover:border-white/20 hover:text-white';
    return `<button type="button" role="tab" aria-selected="${active}" data-cat="${c.key}"
      class="btn focus-ring shrink-0 inline-flex items-center gap-1.5 text-[13px] font-medium px-3 py-1.5 rounded-lg border ${style}">
      ${iconSVG(c.icon)}${c.label}<span class="tabular-nums text-slate-500">${n}</span></button>`;
  }).join('');
}

categoryFilterEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cat]');
  if (!btn) return;
  currentCategory = btn.dataset.cat;
  currentPage = 1;
  renderVisits();
});

// অ্যাডমিন ফর্মের ক্যাটাগরি পিকার
function renderCategoryPicker() {
  categoryPickerEl.innerHTML = CATEGORIES.map((c, i) => `
    <label class="cursor-pointer">
      <input type="radio" name="category" value="${c.key}" class="peer sr-only" ${i === 0 ? 'checked' : ''} />
      <span class="btn inline-flex items-center gap-1.5 text-[13px] font-medium px-3 py-1.5 rounded-lg border text-slate-300 bg-white/[0.03] border-white/10 hover:border-white/20 peer-checked:text-slate-900 peer-checked:bg-slate-100 peer-checked:border-slate-100 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-indigo-400">
        ${iconSVG(c.icon)}${c.label}
      </span>
    </label>`).join('');
}

function getSelectedCategory() {
  const r = categoryPickerEl.querySelector('input[name="category"]:checked');
  return r ? r.value : 'note';
}

// লোকালি সেভ করা নাম ও শেষ ব্যবহৃত ক্যাটাগরি ফর্মে বসানো (পাসওয়ার্ড checkAdminSession বসায়)
function prefillAdminForm() {
  authorInput.value = localStorage.getItem('authorName') || '';
  const last = localStorage.getItem('lastCategory');
  if (CATEGORIES.some(c => c.key === last)) {
    categoryPickerEl.querySelector(`input[value="${last}"]`).checked = true;
  }
}

function paintLove(btn, liked, count, animate) {
  if (!btn.isConnected) return;
  btn.classList.toggle('liked', liked);
  btn.setAttribute('aria-pressed', String(liked));
  btn.querySelector('.love-count').textContent = count;
  if (animate) {
    btn.classList.remove('pop');
    void btn.offsetWidth; // অ্যানিমেশন রিস্টার্ট
    btn.classList.add('pop');
  }
}

// পোস্টের লিংক কপি
async function copyPostLink(id) {
  const url = `${location.origin}/post/${id}`;
  let ok = false;
  try {
    await navigator.clipboard.writeText(url);
    ok = true;
  } catch {
    // পুরনো ব্রাউজার / http হলে ফলব্যাক
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
  }
  showToast(ok ? 'লিংক কপি হয়েছে' : 'কপি করা যায়নি। লিংক: ' + url, !ok);
}

let toastTimer;
function showToast(msg, isError = false) {
  toastEl.textContent = msg;
  toastEl.classList.toggle('toast-error', isError);
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// লাইভ সার্চ ফিল্টার
searchInput.addEventListener('input', (e) => {
  currentTerm = e.target.value.toLowerCase().trim();
  currentPage = 1;
  renderVisits();
});

// নতুন ভিজিট সাবমিট করা
visitForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'সংরক্ষণ হচ্ছে…';

  const payload = {
    siteName: document.getElementById('siteName').value,
    visitDate: document.getElementById('visitDate').value,
    description: document.getElementById('description').value,
    author: authorInput.value.trim(),
    category: getSelectedCategory()
  };
  const secret = adminSecretInput.value;

  try {
    const res = await fetch('/api/visits', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': secret
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'সংরক্ষণ করা যায়নি');

    localStorage.setItem('adminSecret', secret);
    localStorage.setItem('authorName', payload.author);
    localStorage.setItem('lastCategory', payload.category);
    checkAdminSession();

    showStatus('ভিজিট সংরক্ষণ হয়েছে।', 'text-slate-200');
    document.getElementById('siteName').value = '';
    document.getElementById('description').value = '';
    
    await loadVisits();
    setTimeout(closeModal, 700);
  } catch (err) {
    showStatus(err.message, 'text-red-400');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'সংরক্ষণ করুন';
  }
});

// ভিজিট ডিলিট করা
async function deleteVisit(id) {
  if (!confirm('আপনি কি নিশ্চিতভাবে এই ভিজিট রেকর্ডটি ডিলিট করতে চান?')) return;
  const secret = localStorage.getItem('adminSecret');
  if (!secret) return;

  try {
    const res = await fetch(`/api/visits/${id}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': secret }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    loadVisits();
  } catch (err) {
    alert(err.message);
  }
}

function showStatus(msg, colorClass) {
  statusMsg.textContent = msg;
  statusMsg.className = `text-[13px] font-medium ${colorClass}`;
  statusMsg.classList.remove('hidden');
  setTimeout(() => statusMsg.classList.add('hidden'), 3500);
}

// ইনিশিয়াল লোড
renderCategoryPicker();
prefillAdminForm();
checkAdminSession();
loadVisits();