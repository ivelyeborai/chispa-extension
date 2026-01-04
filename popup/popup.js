const SEARCH_URL = 'https://search.cognitivesovereignty.institute';

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  // Load stats
  await updateStats();

  // Set up search
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');
  const hexadHint = document.getElementById('hexadHint');
  const askHexad = document.getElementById('askHexad');

  searchBtn.addEventListener('click', doSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') doSearch();
  });

  // Show Hexad hint for complex queries (questions, long queries)
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    const isComplex = query.length > 30 ||
                      query.includes('?') ||
                      query.toLowerCase().startsWith('how') ||
                      query.toLowerCase().startsWith('why') ||
                      query.toLowerCase().startsWith('what');

    hexadHint.classList.toggle('visible', isComplex);
  });

  // Hexad link
  askHexad.addEventListener('click', (e) => {
    e.preventDefault();
    const query = searchInput.value.trim();
    if (query) {
      chrome.tabs.create({
        url: `${SEARCH_URL}/hexad?q=${encodeURIComponent(query)}&src=ext`
      });
      window.close();
    }
  });

  // Settings button
  document.getElementById('settingsBtn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // Focus input
  searchInput.focus();
});

// ============================================
// STATS
// ============================================

async function updateStats() {
  try {
    const { stats } = await chrome.storage.local.get('stats');

    if (!stats) {
      document.getElementById('searchesToday').textContent = '0';
      document.getElementById('slopFiltered').textContent = '0%';
      return;
    }

    // Reset if new day
    const today = new Date().toDateString();
    if (stats.lastReset !== today) {
      stats.searchesToday = 0;
      stats.lastReset = today;
      await chrome.storage.local.set({ stats });
    }

    document.getElementById('searchesToday').textContent = stats.searchesToday || 0;

    // Calculate filter rate (approximate from total searches)
    // Assume ~20 results per search, some percentage filtered
    const filterRate = stats.totalSearches > 0
      ? Math.round((stats.slopFiltered / (stats.totalSearches * 20)) * 100)
      : 0;
    document.getElementById('slopFiltered').textContent = `${Math.min(filterRate, 99)}%`;
  } catch (err) {
    console.error('Failed to load stats:', err);
  }
}

// ============================================
// SEARCH
// ============================================

function doSearch() {
  const query = document.getElementById('searchInput').value.trim();

  if (!query) return;

  // Check for hexad prefix
  if (query.toLowerCase().startsWith('hexad:')) {
    const hexadQuery = query.slice(6).trim();
    chrome.tabs.create({
      url: `${SEARCH_URL}/hexad?q=${encodeURIComponent(hexadQuery)}&src=ext`
    });
  } else {
    // Regular search
    chrome.tabs.create({
      url: `${SEARCH_URL}/search?q=${encodeURIComponent(query)}&src=ext`
    });
  }

  // Notify background to increment count
  chrome.runtime.sendMessage({ type: 'SEARCH_COMPLETE', filtered: 0 });

  // Close popup
  window.close();
}

// ============================================
// KEYBOARD SHORTCUTS
// ============================================

document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + Enter = Hexad search
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    const query = document.getElementById('searchInput').value.trim();
    if (query) {
      chrome.tabs.create({
        url: `${SEARCH_URL}/hexad?q=${encodeURIComponent(query)}&src=ext`
      });
      window.close();
    }
  }

  // Escape = close popup
  if (e.key === 'Escape') {
    window.close();
  }
});
