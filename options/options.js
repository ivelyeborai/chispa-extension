const SEARCH_URL = 'https://search.cognitivesovereignty.institute';

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  // Load current settings
  const { settings, stats } = await chrome.storage.local.get(['settings', 'stats']);

  // Populate checkboxes
  document.getElementById('hexadEnabled').checked = settings?.hexadEnabled ?? true;
  document.getElementById('showStats').checked = settings?.showStats ?? true;
  document.getElementById('blockSlop').checked = settings?.blockSlop ?? false;

  // Show/hide blocked domains list
  updateBlockedDomainsVisibility(settings?.blockSlop ?? false);

  // Populate stats
  document.getElementById('totalSearches').textContent = stats?.totalSearches || 0;
  document.getElementById('slopFiltered').textContent = stats?.slopFiltered || 0;

  // Calculate days used
  if (stats?.firstUsed) {
    const firstUsed = new Date(stats.firstUsed);
    const today = new Date();
    const daysUsed = Math.ceil((today - firstUsed) / (1000 * 60 * 60 * 24));
    document.getElementById('daysUsed').textContent = daysUsed;
  } else {
    document.getElementById('daysUsed').textContent = '1';
    // Set first used date
    await chrome.storage.local.set({
      stats: { ...stats, firstUsed: new Date().toISOString() }
    });
  }

  // Add change listeners
  document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
    checkbox.addEventListener('change', saveSettings);
  });

  // Block slop toggle also shows/hides domain list
  document.getElementById('blockSlop').addEventListener('change', (e) => {
    updateBlockedDomainsVisibility(e.target.checked);
  });

  // Reset stats button
  document.getElementById('resetStats').addEventListener('click', resetStats);

  // Login button
  document.getElementById('loginBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: `${SEARCH_URL}/login?src=ext&redirect=settings` });
  });

  // Check for auth token (passed back from login)
  checkAuthStatus();
});

// ============================================
// SETTINGS
// ============================================

async function saveSettings() {
  const settings = {
    hexadEnabled: document.getElementById('hexadEnabled').checked,
    showStats: document.getElementById('showStats').checked,
    blockSlop: document.getElementById('blockSlop').checked
  };

  await chrome.storage.local.set({ settings });

  // Update badge visibility
  chrome.runtime.sendMessage({
    type: 'UPDATE_BADGE',
    show: settings.showStats
  });

  showToast('Settings saved');
}

function updateBlockedDomainsVisibility(visible) {
  const blockedDomains = document.getElementById('blockedDomains');
  blockedDomains.classList.toggle('visible', visible);
}

// ============================================
// STATS
// ============================================

async function resetStats() {
  if (!confirm('Reset all your search stats? This cannot be undone.')) {
    return;
  }

  const newStats = {
    searchesToday: 0,
    totalSearches: 0,
    slopFiltered: 0,
    lastReset: new Date().toDateString(),
    firstUsed: new Date().toISOString()
  };

  await chrome.storage.local.set({ stats: newStats });

  document.getElementById('totalSearches').textContent = '0';
  document.getElementById('slopFiltered').textContent = '0';
  document.getElementById('daysUsed').textContent = '1';

  // Clear badge
  chrome.runtime.sendMessage({ type: 'UPDATE_BADGE', show: false });

  showToast('Stats reset');
}

// ============================================
// AUTH
// ============================================

async function checkAuthStatus() {
  const { auth } = await chrome.storage.local.get('auth');

  if (auth?.token && auth?.user) {
    document.getElementById('accountStatus').innerHTML = `
      Logged in as <strong>${auth.user.email}</strong>
    `;
    document.getElementById('loginBtn').textContent = 'Disconnect';
    document.getElementById('loginBtn').onclick = disconnectAccount;
  }
}

async function disconnectAccount() {
  if (!confirm('Disconnect your account?')) {
    return;
  }

  await chrome.storage.local.remove('auth');

  document.getElementById('accountStatus').textContent = 'Not logged in';
  document.getElementById('loginBtn').textContent = 'Connect Account';
  document.getElementById('loginBtn').onclick = () => {
    chrome.tabs.create({ url: `${SEARCH_URL}/login?src=ext&redirect=settings` });
  };

  showToast('Account disconnected');
}

// ============================================
// TOAST NOTIFICATIONS
// ============================================

function showToast(message) {
  // Remove existing toast
  const existingToast = document.querySelector('.toast');
  if (existingToast) {
    existingToast.remove();
  }

  // Create new toast
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  // Show toast
  requestAnimationFrame(() => {
    toast.classList.add('visible');
  });

  // Hide after 2 seconds
  setTimeout(() => {
    toast.classList.remove('visible');
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

// ============================================
// MESSAGE LISTENER (for auth callback)
// ============================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'AUTH_SUCCESS') {
    chrome.storage.local.set({
      auth: {
        token: message.token,
        user: message.user
      }
    }).then(() => {
      checkAuthStatus();
      showToast('Account connected!');
    });
    sendResponse({ success: true });
  }
});
