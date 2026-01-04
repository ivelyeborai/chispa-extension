# ChispaSearch Browser Extension

**Search without the slop. Quality results, zero tracking.**

The habit layer for ChispaSearch. One install = ChispaSearch becomes your daily default.

## Features

- **Default Search Provider**: Sets ChispaSearch as your default search engine
- **Context Menu Integration**: Right-click any selected text to search
- **Hexad Integration**: Get 6 perspectives on complex queries
- **Stats Tracking**: See your daily search count and slop filtering stats
- **Quick Links**: Fast access to ALETHE, DLP, Dashboard, and Hexad
- **Keyboard Shortcuts**: `cs` + Tab for address bar search

## Project Structure

```
chispa-extension/
├── manifest.json           # Chrome MV3 manifest
├── manifest-firefox.json   # Firefox MV2 manifest
├── background.js           # Chrome service worker
├── background-firefox.js   # Firefox background script
├── popup/
│   ├── popup.html          # Extension popup UI
│   ├── popup.css           # Popup styling
│   └── popup.js            # Popup logic
├── content/
│   ├── content.js          # Injected into search results
│   └── content.css         # Content script styling
├── options/
│   ├── options.html        # Settings page
│   ├── options.css         # Settings styling
│   └── options.js          # Settings logic
├── icons/
│   ├── icon16.png          # Toolbar icon
│   ├── icon48.png          # Extension list icon
│   └── icon128.png         # Store icon
└── utils/
    └── api.js              # ChispaSearch API client
```

## Installation (Development)

### Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top right)
3. Click **Load unpacked**
4. Select the `chispa-extension` folder
5. The extension icon should appear in your toolbar

### Firefox

1. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Select `manifest-firefox.json` from the extension folder
4. The extension icon should appear in your toolbar

## Usage

### Address Bar Search

Type `cs` followed by Tab, then enter your search query:

```
cs how to learn rust → ChispaSearch results for "how to learn rust"
```

### Context Menu

1. Select any text on a webpage
2. Right-click and choose:
   - **Search ChispaSearch for "[text]"** - Regular search
   - **Ask Hexad about "[text]"** - Get 6 perspectives

### Popup

Click the extension icon to:
- See today's search count
- View slop filtering stats
- Perform a quick search
- Access ecosystem quick links

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `cs` + Tab | Search from address bar |
| Ctrl/Cmd + Enter | Send to Hexad (from popup) |
| Right-click → Search | Search selected text |
| Right-click → Hexad | Ask Hexad about selection |
| `h` on results page | Open current query in Hexad |
| `/` on results page | Focus search box |

## Configuration

Click **Settings** (gear icon) in the popup to configure:

- **Hexad Integration**: Show Hexad suggestions for complex queries
- **Show Stats Badge**: Display daily search count on extension icon
- **Block Slop Domains**: Prevent loading of known low-quality sites

## Building for Production

### Chrome Web Store

1. Remove development files:
   ```bash
   rm -rf icons/*.svg icons/generate-icons.js
   rm manifest-firefox.json background-firefox.js
   ```

2. Create ZIP:
   ```bash
   zip -r chispa-extension.zip . -x "*.git*" -x "*.md"
   ```

3. Submit to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)

### Firefox Add-ons

1. Rename Firefox manifest:
   ```bash
   cp manifest-firefox.json manifest.json
   ```

2. Create ZIP:
   ```bash
   zip -r chispa-extension-firefox.zip . -x "*.git*" -x "*.md"
   ```

3. Submit to [Firefox Add-ons](https://addons.mozilla.org/developers/)

## API Integration

The extension communicates with:

- `https://search.cognitivesovereignty.institute` - Search interface
- `https://api.cognitivesovereignty.institute` - API endpoints

## Privacy

- **Zero tracking**: No user data is sent to third parties
- **Local stats only**: Search counts stored locally in browser
- **No analytics**: No Google Analytics or similar

## License

MIT License - Cognitive Sovereignty Institute

---

**#FTP — For The People**
