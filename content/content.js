// Content script injected into ChispaSearch results pages
// Communicates stats and enhancements back to extension

(function() {
  'use strict';

  // Only run on search results pages
  const urlParams = new URLSearchParams(window.location.search);
  const query = urlParams.get('q');

  if (!query) return;

  // ============================================
  // NOTIFY EXTENSION OF SEARCH
  // ============================================

  function notifySearch() {
    // Look for filter stats in page (if exposed by ChispaSearch)
    const filterStats = document.querySelector('[data-filter-stats]');
    const filtered = filterStats ? parseInt(filterStats.dataset.filtered, 10) : 0;

    chrome.runtime.sendMessage({
      type: 'SEARCH_COMPLETE',
      query,
      filtered,
      timestamp: Date.now()
    }).catch(() => {
      // Extension context may be invalidated, ignore
    });
  }

  // Notify after page loads
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', notifySearch);
  } else {
    notifySearch();
  }

  // ============================================
  // EXTENSION BADGE (shows source)
  // ============================================

  function addExtensionBadge() {
    // Only show if came from extension
    if (!urlParams.get('src') || urlParams.get('src') !== 'ext') {
      return;
    }

    const badge = document.createElement('div');
    badge.className = 'chispa-ext-badge';
    badge.textContent = 'via ChispaSearch Extension';

    document.body.appendChild(badge);

    // Fade out after 3 seconds
    setTimeout(() => {
      badge.classList.add('fade-out');
      setTimeout(() => badge.remove(), 500);
    }, 3000);
  }

  // ============================================
  // HEXAD SUGGESTION
  // ============================================

  function maybeShowHexadSuggestion() {
    // Check if query looks like it would benefit from Hexad
    const isComplexQuery = query.length > 40 ||
                           query.includes('?') ||
                           /^(how|why|what|should|is it|can i)/i.test(query);

    if (!isComplexQuery) return;

    // Check if Hexad is enabled
    chrome.storage.local.get('settings').then(({ settings }) => {
      if (!settings?.hexadEnabled) return;

      // Look for a good place to insert the suggestion
      const resultsContainer = document.querySelector('.search-results, .results, main');
      if (!resultsContainer) return;

      const suggestion = document.createElement('div');
      suggestion.className = 'chispa-hexad-suggestion';
      suggestion.innerHTML = `
        <span class="hexad-icon">&#9889;</span>
        <span class="hexad-text">This looks like a complex question.
          <a href="/hexad?q=${encodeURIComponent(query)}&src=ext" class="hexad-link">
            Get 6 perspectives from Hexad
          </a>
        </span>
        <button class="hexad-dismiss" aria-label="Dismiss">&times;</button>
      `;

      // Insert at the top of results
      resultsContainer.insertBefore(suggestion, resultsContainer.firstChild);

      // Dismiss button
      suggestion.querySelector('.hexad-dismiss').addEventListener('click', () => {
        suggestion.classList.add('fade-out');
        setTimeout(() => suggestion.remove(), 300);
      });
    }).catch(() => {});
  }

  // ============================================
  // KEYBOARD SHORTCUTS ON RESULTS PAGE
  // ============================================

  function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // 'h' key opens Hexad for current query
      if (e.key === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const activeElement = document.activeElement;
        const isInput = activeElement.tagName === 'INPUT' ||
                        activeElement.tagName === 'TEXTAREA' ||
                        activeElement.isContentEditable;

        if (!isInput) {
          e.preventDefault();
          window.location.href = `/hexad?q=${encodeURIComponent(query)}&src=ext`;
        }
      }

      // '/' key focuses search box
      if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
        const searchInput = document.querySelector('input[type="search"], input[name="q"], .search-input');
        if (searchInput) {
          e.preventDefault();
          searchInput.focus();
          searchInput.select();
        }
      }
    });
  }

  // ============================================
  // SLOP INDICATOR
  // ============================================

  function addSlopIndicators() {
    // Look for result items
    const results = document.querySelectorAll('.result, .search-result, [data-result]');

    results.forEach(result => {
      const linkEl = result.querySelector('a[href]');
      if (!linkEl) return;

      try {
        const url = new URL(linkEl.href);
        const domain = url.hostname.replace('www.', '');

        // Check against known slop domains
        const slopDomains = [
          'ehow.com', 'wikihow.com', 'answers.com', 'pinterest.com',
          'quora.com', 'buzzfeed.com', 'ranker.com', 'screenrant.com'
        ];

        if (slopDomains.some(slop => domain.includes(slop))) {
          result.classList.add('chispa-slop-result');

          const indicator = document.createElement('span');
          indicator.className = 'chispa-slop-indicator';
          indicator.textContent = 'Low quality';
          indicator.title = 'This domain is known for low-quality content';

          const domainEl = result.querySelector('.domain, .url, cite');
          if (domainEl) {
            domainEl.appendChild(indicator);
          }
        }
      } catch (e) {
        // Invalid URL, skip
      }
    });
  }

  // ============================================
  // INITIALIZE
  // ============================================

  function init() {
    addExtensionBadge();
    maybeShowHexadSuggestion();
    setupKeyboardShortcuts();
    addSlopIndicators();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
