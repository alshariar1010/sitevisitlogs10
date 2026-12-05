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

let allVisits = [];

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
  renderVisits(allVisits);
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

    renderVisits(allVisits);
  } catch (err) {
    loading.innerHTML = `<div class="glass-card rounded-2xl p-6 text-center text-red-400 text-sm">ডাটা লোড করতে সমস্যা হয়েছে। সার্ভার চেক করুন।</div>`;
  }
}

// কার্ড রেন্ডার করা
function renderVisits(visits) {
  const isAdmin = Boolean(localStorage.getItem('adminSecret'));

  if (visits.length === 0) {
    visitsContainer.innerHTML = `
      <div class="glass-card rounded-2xl p-12 text-center">
        <div class="w-12 h-12 rounded-full bg-white/5 mx-auto flex items-center justify-center mb-3 text-zinc-500">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <p class="text-zinc-400 text-sm">কোনো সাইট ভিজিট রেকর্ড পাওয়া যায়নি।</p>
      </div>`;
    return;
  }

  visitsContainer.innerHTML = visits.map((v, index) => `
    <article class="glass-card rounded-2xl p-5 sm:p-6 transition-all duration-300 group relative">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div class="flex items-center gap-2.5 flex-wrap">
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            ${formatDate(v.visitDate)}
          </span>
          <span class="text-[11px] text-zinc-500 font-mono">#${visits.length - index}</span>
        </div>

        ${isAdmin ? `
          <button onclick="deleteVisit('${v._id}')" title="Delete Record"
            class="self-start sm:self-auto inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 px-2.5 py-1 rounded-lg transition">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            ডিলিট
          </button>
        ` : ''}
      </div>

      <h3 class="text-lg sm:text-xl font-bold text-white group-hover:text-indigo-300 transition">
        ${escapeHTML(v.siteName)}
      </h3>

      <p class="text-zinc-300 text-sm sm:text-[15px] mt-2.5 leading-relaxed whitespace-pre-line border-t border-white/[0.05] pt-3">
        ${escapeHTML(v.description)}
      </p>
    </article>
  `).join('');
}

// লাইভ সার্চ ফিল্টার
searchInput.addEventListener('input', (e) => {
  const term = e.target.value.toLowerCase().trim();
  const filtered = allVisits.filter(v =>
    v.siteName.toLowerCase().includes(term) ||
    v.description.toLowerCase().includes(term) ||
    v.visitDate.includes(term)
  );
  renderVisits(filtered);
});

// নতুন ভিজিট সাবমিট করা
visitForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'আপলোড হচ্ছে...';

  const payload = {
    siteName: document.getElementById('siteName').value,
    visitDate: document.getElementById('visitDate').value,
    description: document.getElementById('description').value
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
    if (!res.ok) throw new Error(data.error || 'আপলোড ব্যর্থ হয়েছে');

    localStorage.setItem('adminSecret', secret);
    checkAdminSession();

    showStatus('সফলভাবে রেকর্ড যুক্ত হয়েছে!', 'text-emerald-400');
    document.getElementById('siteName').value = '';
    document.getElementById('description').value = '';
    
    await loadVisits();
    setTimeout(closeModal, 700);
  } catch (err) {
    showStatus(err.message, 'text-red-400');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'রেকর্ড আপলোড করুন';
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
  statusMsg.className = `text-xs font-medium ${colorClass}`;
  statusMsg.classList.remove('hidden');
  setTimeout(() => statusMsg.classList.add('hidden'), 3500);
}

// ইনিশিয়াল লোড
checkAdminSession();
loadVisits();