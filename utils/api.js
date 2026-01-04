// ChispaSearch API client for extension

const API_BASE = 'https://api.cognitivesovereignty.institute';

/**
 * ChispaSearch API Client
 * Handles all communication with the ChispaSearch backend
 */
class ChispaAPI {
  constructor() {
    this.token = null;
    this.user = null;
  }

  /**
   * Initialize the API client with stored credentials
   */
  async init() {
    try {
      const { auth } = await chrome.storage.local.get('auth');
      if (auth) {
        this.token = auth.token;
        this.user = auth.user;
      }
    } catch (err) {
      console.error('Failed to initialize ChispaAPI:', err);
    }
    return this;
  }

  /**
   * Make an authenticated API request
   */
  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || `API error: ${response.status}`);
      }

      return response.json();
    } catch (err) {
      console.error(`API request failed: ${endpoint}`, err);
      throw err;
    }
  }

  /**
   * Perform a search
   */
  async search(query, options = {}) {
    const params = new URLSearchParams({
      q: query,
      ...options
    });
    return this.request(`/search?${params}`);
  }

  /**
   * Get live search stats
   */
  async getStats() {
    return this.request('/stats/live');
  }

  /**
   * Get user's personal stats (requires auth)
   */
  async getUserStats() {
    if (!this.token) {
      throw new Error('Authentication required');
    }
    return this.request('/user/stats');
  }

  /**
   * Submit a query to Hexad for 6 perspectives
   */
  async hexadQuery(query, options = {}) {
    return this.request('/hexad', {
      method: 'POST',
      body: JSON.stringify({
        query,
        ...options
      })
    });
  }

  /**
   * Get Hexad session status
   */
  async getHexadSession(sessionId) {
    return this.request(`/hexad/session/${sessionId}`);
  }

  /**
   * Report a result as slop
   */
  async reportSlop(url, reason) {
    return this.request('/feedback/slop', {
      method: 'POST',
      body: JSON.stringify({ url, reason })
    });
  }

  /**
   * Get the current slop domain list
   */
  async getSlopDomains() {
    return this.request('/slop/domains');
  }

  /**
   * Set authentication token
   */
  setToken(token, user = null) {
    this.token = token;
    this.user = user;
    chrome.storage.local.set({
      auth: { token, user }
    });
  }

  /**
   * Clear authentication
   */
  clearAuth() {
    this.token = null;
    this.user = null;
    chrome.storage.local.remove('auth');
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return !!this.token;
  }

  /**
   * Get current user info
   */
  getUser() {
    return this.user;
  }
}

// Singleton instance
const chispaAPI = new ChispaAPI();

// Export for use in other scripts
if (typeof globalThis !== 'undefined') {
  globalThis.ChispaAPI = ChispaAPI;
  globalThis.chispaAPI = chispaAPI;
}

// For module environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ChispaAPI, chispaAPI };
}
