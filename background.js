// Service Worker for ChispaSearch Extension

const SEARCH_URL = 'https://search.cognitivesovereignty.institute';
const API_URL = 'https://api.cognitivesovereignty.institute';

// ============================================
// INITIALIZATION
// ============================================

chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('ChispaSearch extension installed');

  // Initialize storage with defaults
  await chrome.storage.local.set({
    stats: {
      searchesToday: 0,
      totalSearches: 0,
      slopFiltered: 0,
      lastReset: new Date().toDateString()
    },
    settings: {
      hexadEnabled: true,
      showStats: true,
      blockSlop: false
    }
  });

  // Create context menu
  chrome.contextMenus.create({
    id: 'searchChispa',
    title: 'Search ChispaSearch for "%s"',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'askHexad',
    title: 'Ask Hexad about "%s"',
    contexts: ['selection']
  });

  // Show welcome page on first install
  if (details.reason === 'install') {
    chrome.tabs.create({
      url: `${SEARCH_URL}/welcome?src=ext`
    });
  }
});

// ============================================
// CONTEXT MENU HANDLERS
// ============================================

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const selectedText = info.selectionText;

  if (info.menuItemId === 'searchChispa') {
    chrome.tabs.create({
      url: `${SEARCH_URL}/search?q=${encodeURIComponent(selectedText)}&src=ext`
    });
    incrementSearchCount();
  }

  if (info.menuItemId === 'askHexad') {
    chrome.tabs.create({
      url: `${SEARCH_URL}/hexad?q=${encodeURIComponent(selectedText)}&src=ext`
    });
  }
});

// ============================================
// OMNIBOX (Address bar "cs" keyword)
// ============================================

chrome.omnibox.onInputEntered.addListener((text) => {
  chrome.tabs.update({
    url: `${SEARCH_URL}/search?q=${encodeURIComponent(text)}&src=ext`
  });
  incrementSearchCount();
});

chrome.omnibox.setDefaultSuggestion({
  description: 'Search ChispaSearch for: %s'
});

// Provide suggestions as user types
chrome.omnibox.onInputChanged.addListener((text, suggest) => {
  if (text.length < 2) return;

  // Suggest common search patterns
  suggest([
    { content: text, description: `Search for: <match>${text}</match>` },
    { content: `${text} site:github.com`, description: `Search GitHub: <match>${text}</match>` },
    { content: `hexad:${text}`, description: `Ask Hexad: <match>${text}</match>` }
  ]);
});

// ============================================
// STATS TRACKING
// ============================================

async function incrementSearchCount() {
  const { stats } = await chrome.storage.local.get('stats');

  // Reset daily count if new day
  const today = new Date().toDateString();
  if (stats.lastReset !== today) {
    stats.searchesToday = 0;
    stats.lastReset = today;
  }

  stats.searchesToday++;
  stats.totalSearches++;

  await chrome.storage.local.set({ stats });

  // Update badge
  const { settings } = await chrome.storage.local.get('settings');
  if (settings?.showStats !== false) {
    chrome.action.setBadgeText({ text: stats.searchesToday.toString() });
    chrome.action.setBadgeBackgroundColor({ color: '#c9ff00' });
  }
}

async function recordSlopFiltered(count) {
  const { stats } = await chrome.storage.local.get('stats');
  stats.slopFiltered += count;
  await chrome.storage.local.set({ stats });
}

// ============================================
// MESSAGE HANDLING (from content scripts)
// ============================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SEARCH_COMPLETE') {
    incrementSearchCount();
    if (message.filtered > 0) {
      recordSlopFiltered(message.filtered);
    }
    sendResponse({ success: true });
  }

  if (message.type === 'GET_STATS') {
    chrome.storage.local.get('stats').then(({ stats }) => {
      sendResponse(stats);
    });
    return true; // Keep channel open for async response
  }

  if (message.type === 'OPEN_HEXAD') {
    chrome.tabs.create({
      url: `${SEARCH_URL}/hexad?q=${encodeURIComponent(message.query)}&src=ext`
    });
    sendResponse({ success: true });
  }

  if (message.type === 'UPDATE_BADGE') {
    if (message.show) {
      chrome.storage.local.get('stats').then(({ stats }) => {
        chrome.action.setBadgeText({ text: (stats?.searchesToday || 0).toString() });
        chrome.action.setBadgeBackgroundColor({ color: '#c9ff00' });
      });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
    sendResponse({ success: true });
  }
});

// ============================================
// OPTIONAL: BLOCK SLOP DOMAINS
// ============================================

const BLOCKED_DOMAINS = [
  'ehow.com',
  'wikihow.com',
  'answers.com',
  'pinterest.com',
  'quora.com',
  'medium.com/@',
  'buzzfeed.com',
  'ranker.com',
  'screenrant.com'
];

async function checkSlopBlocking() {
  const { settings } = await chrome.storage.local.get('settings');
  if (settings?.blockSlop) {
    enableSlopBlocking();
  }
}

function enableSlopBlocking() {
  // In MV3, we'd use declarativeNetRequest
  // This is a placeholder for the blocking rules
  console.log('Slop blocking enabled for domains:', BLOCKED_DOMAINS);

  // Note: Full implementation would require:
  // 1. Add "declarativeNetRequest" permission
  // 2. Add rules in a separate JSON file
  // 3. Reference in manifest under "declarative_net_request"
}

// Initialize on startup
checkSlopBlocking();

// ============================================
// ALARM FOR DAILY RESET CHECK
// ============================================

chrome.alarms.create('dailyReset', { periodInMinutes: 60 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'dailyReset') {
    const { stats } = await chrome.storage.local.get('stats');
    const today = new Date().toDateString();

    if (stats.lastReset !== today) {
      stats.searchesToday = 0;
      stats.lastReset = today;
      await chrome.storage.local.set({ stats });

      // Clear badge for new day
      const { settings } = await chrome.storage.local.get('settings');
      if (settings?.showStats !== false) {
        chrome.action.setBadgeText({ text: '0' });
      }
    }
  }
});
