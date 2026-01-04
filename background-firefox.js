// Background script for ChispaSearch Extension (Firefox MV2)
// Adapted from Chrome's service worker for Firefox compatibility

const SEARCH_URL = 'https://search.cognitivesovereignty.institute';
const API_URL = 'https://api.cognitivesovereignty.institute';

// ============================================
// INITIALIZATION
// ============================================

browser.runtime.onInstalled.addListener(async (details) => {
  console.log('ChispaSearch extension installed');

  // Initialize storage with defaults
  await browser.storage.local.set({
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
  browser.contextMenus.create({
    id: 'searchChispa',
    title: 'Search ChispaSearch for "%s"',
    contexts: ['selection']
  });

  browser.contextMenus.create({
    id: 'askHexad',
    title: 'Ask Hexad about "%s"',
    contexts: ['selection']
  });

  // Show welcome page on first install
  if (details.reason === 'install') {
    browser.tabs.create({
      url: `${SEARCH_URL}/welcome?src=ext`
    });
  }
});

// ============================================
// CONTEXT MENU HANDLERS
// ============================================

browser.contextMenus.onClicked.addListener((info, tab) => {
  const selectedText = info.selectionText;

  if (info.menuItemId === 'searchChispa') {
    browser.tabs.create({
      url: `${SEARCH_URL}/search?q=${encodeURIComponent(selectedText)}&src=ext`
    });
    incrementSearchCount();
  }

  if (info.menuItemId === 'askHexad') {
    browser.tabs.create({
      url: `${SEARCH_URL}/hexad?q=${encodeURIComponent(selectedText)}&src=ext`
    });
  }
});

// ============================================
// OMNIBOX (Address bar "cs" keyword)
// ============================================

browser.omnibox.onInputEntered.addListener((text) => {
  browser.tabs.update({
    url: `${SEARCH_URL}/search?q=${encodeURIComponent(text)}&src=ext`
  });
  incrementSearchCount();
});

browser.omnibox.setDefaultSuggestion({
  description: 'Search ChispaSearch for: %s'
});

// Provide suggestions as user types
browser.omnibox.onInputChanged.addListener((text, suggest) => {
  if (text.length < 2) return;

  suggest([
    { content: text, description: `Search for: ${text}` },
    { content: `${text} site:github.com`, description: `Search GitHub: ${text}` },
    { content: `hexad:${text}`, description: `Ask Hexad: ${text}` }
  ]);
});

// ============================================
// STATS TRACKING
// ============================================

async function incrementSearchCount() {
  const { stats } = await browser.storage.local.get('stats');

  // Reset daily count if new day
  const today = new Date().toDateString();
  if (stats.lastReset !== today) {
    stats.searchesToday = 0;
    stats.lastReset = today;
  }

  stats.searchesToday++;
  stats.totalSearches++;

  await browser.storage.local.set({ stats });

  // Update badge
  const { settings } = await browser.storage.local.get('settings');
  if (settings?.showStats !== false) {
    browser.browserAction.setBadgeText({ text: stats.searchesToday.toString() });
    browser.browserAction.setBadgeBackgroundColor({ color: '#c9ff00' });
  }
}

async function recordSlopFiltered(count) {
  const { stats } = await browser.storage.local.get('stats');
  stats.slopFiltered += count;
  await browser.storage.local.set({ stats });
}

// ============================================
// MESSAGE HANDLING (from content scripts)
// ============================================

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SEARCH_COMPLETE') {
    incrementSearchCount();
    if (message.filtered > 0) {
      recordSlopFiltered(message.filtered);
    }
    return Promise.resolve({ success: true });
  }

  if (message.type === 'GET_STATS') {
    return browser.storage.local.get('stats').then(({ stats }) => stats);
  }

  if (message.type === 'OPEN_HEXAD') {
    browser.tabs.create({
      url: `${SEARCH_URL}/hexad?q=${encodeURIComponent(message.query)}&src=ext`
    });
    return Promise.resolve({ success: true });
  }

  if (message.type === 'UPDATE_BADGE') {
    if (message.show) {
      return browser.storage.local.get('stats').then(({ stats }) => {
        browser.browserAction.setBadgeText({ text: (stats?.searchesToday || 0).toString() });
        browser.browserAction.setBadgeBackgroundColor({ color: '#c9ff00' });
        return { success: true };
      });
    } else {
      browser.browserAction.setBadgeText({ text: '' });
      return Promise.resolve({ success: true });
    }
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
  'buzzfeed.com',
  'ranker.com',
  'screenrant.com'
];

async function checkSlopBlocking() {
  const { settings } = await browser.storage.local.get('settings');
  if (settings?.blockSlop) {
    enableSlopBlocking();
  }
}

function enableSlopBlocking() {
  console.log('Slop blocking enabled for domains:', BLOCKED_DOMAINS);
  // Firefox would use webRequest API for blocking
}

// Initialize on startup
checkSlopBlocking();

// ============================================
// ALARM FOR DAILY RESET CHECK
// ============================================

browser.alarms.create('dailyReset', { periodInMinutes: 60 });

browser.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'dailyReset') {
    const { stats } = await browser.storage.local.get('stats');
    const today = new Date().toDateString();

    if (stats.lastReset !== today) {
      stats.searchesToday = 0;
      stats.lastReset = today;
      await browser.storage.local.set({ stats });

      const { settings } = await browser.storage.local.get('settings');
      if (settings?.showStats !== false) {
        browser.browserAction.setBadgeText({ text: '0' });
      }
    }
  }
});
