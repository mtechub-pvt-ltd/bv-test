# Live Stream Share Modal - Usage Guide

## Overview
The `LiveStreamShareModal` is a customizable modal component for sharing live streams to multiple social platforms without using the WebShare API. It provides a clean interface for users to share live streams on Facebook, Twitter, WhatsApp, LinkedIn, and Email, as well as copy the direct link.

## Features
- **Multi-Platform Support**: Facebook, Twitter, WhatsApp, LinkedIn, Email
- **Copy Link**: Direct link copy functionality
- **No WebShare API**: Uses traditional window.open() for social platform sharing
- **Customizable Platforms**: Show all platforms or select specific ones
- **Dark Mode Support**: Full dark mode compatibility
- **Responsive Design**: Works on mobile and desktop
- **Toast Notifications**: Feedback on user actions

## Installation

The component is located at:
```
src/components/modal/LiveStreamShareModal.jsx
```

Supporting utilities:
```
src/utils/liveStreamShare.js
src/hooks/useLiveStreamShare.js
```

## Basic Usage

### 1. Simple Usage with State Management

```jsx
import { useState } from 'react';
import LiveStreamShareModal from '../../components/modal/LiveStreamShareModal';
import { FaShare } from 'react-icons/fa6';

function LiveStreamComponent() {
  const [showShareModal, setShowShareModal] = useState(false);
  const streamUrl = "https://example.com/live/stream-123";

  return (
    <>
      <button onClick={() => setShowShareModal(true)}>
        <FaShare /> Share Stream
      </button>

      <LiveStreamShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        streamUrl={streamUrl}
        streamTitle="My Live Stream"
        streamDescription="Join me for an exciting live session"
      />
    </>
  );
}

export default LiveStreamComponent;
```

### 2. Using the Custom Hook (Recommended)

```jsx
import { useLiveStreamShare } from '../../hooks/useLiveStreamShare';
import LiveStreamShareModal from '../../components/modal/LiveStreamShareModal';

function LiveStreamPage() {
  const {
    isOpen,
    streamData,
    openShareModal,
    closeShareModal,
  } = useLiveStreamShare();

  const handleShare = () => {
    openShareModal(
      "https://example.com/live/stream-123",
      "My Awesome Stream",
      "Come watch me do amazing things"
    );
  };

  return (
    <>
      <button onClick={handleShare}>Share Stream</button>

      <LiveStreamShareModal
        isOpen={isOpen}
        onClose={closeShareModal}
        streamUrl={streamData.url}
        streamTitle={streamData.title}
        streamDescription={streamData.description}
        platform={streamData.platforms}
      />
    </>
  );
}

export default LiveStreamPage;
```

### 3. Show Specific Platforms Only

```jsx
<LiveStreamShareModal
  isOpen={showShareModal}
  onClose={() => setShowShareModal(false)}
  streamUrl={streamUrl}
  streamTitle="My Live Stream"
  streamDescription="Join me now!"
  platform={['facebook', 'whatsapp', 'email']} // Only show these platforms
/>
```

### 4. Show All Platforms (Default)

```jsx
<LiveStreamShareModal
  isOpen={showShareModal}
  onClose={() => setShowShareModal(false)}
  streamUrl={streamUrl}
  streamTitle="My Live Stream"
  platform="all" // Shows Facebook, Twitter, WhatsApp, LinkedIn, Email, Copy
/>
```

## Props

### LiveStreamShareModal Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `isOpen` | `boolean` | `false` | Controls modal visibility |
| `onClose` | `function` | Required | Callback when modal closes |
| `streamUrl` | `string` | Required | The URL of the live stream |
| `streamTitle` | `string` | `"Watch Live Stream"` | Title of the stream for sharing |
| `streamDescription` | `string` | `""` | Description of the stream |
| `platform` | `string \| array` | `"all"` | Platforms to show: `"all"` or `['facebook', 'twitter', 'whatsapp', 'linkedin', 'email']` |

## Utility Functions

### `liveStreamShare.js` Functions

#### 1. Generate Share URLs

```javascript
import {
  generateFacebookShareUrl,
  generateTwitterShareUrl,
  generateWhatsAppShareUrl,
  generateLinkedInShareUrl,
  generateEmailShareUrl,
  generateAllShareUrls,
} from '../../utils/liveStreamShare';

// Generate individual URLs
const fbUrl = generateFacebookShareUrl('https://stream.url', 'My Stream', 'Description');
const twitterUrl = generateTwitterShareUrl('https://stream.url', 'Check my stream', '#live');
const waUrl = generateWhatsAppShareUrl('https://stream.url', 'My Stream', 'Join me!');

// Generate all URLs at once
const allUrls = generateAllShareUrls('https://stream.url', {
  title: 'My Stream',
  description: 'Come watch!',
  hashtags: '#live,#stream'
});
// Returns: { facebook: '...', twitter: '...', whatsapp: '...', linkedin: '...', email: '...', direct: '...' }
```

#### 2. Share to Specific Platform

```javascript
import { shareToSocialPlatform } from '../../utils/liveStreamShare';

const handleShare = () => {
  shareToSocialPlatform('facebook', 'https://stream.url', {
    title: 'My Stream',
    description: 'Watch me live!'
  });
};
```

#### 3. Open Share Window Manually

```javascript
import { openShareWindow } from '../../utils/liveStreamShare';

const customShareUrl = 'https://example.com/share?url=...';
openShareWindow(customShareUrl, 'Share Stream', 800, 600);
```

## Custom Hook: `useLiveStreamShare`

### Usage

```javascript
import { useLiveStreamShare } from '../../hooks/useLiveStreamShare';

const {
  isOpen,           // boolean - modal open state
  streamData,       // object - current stream data
  openShareModal,   // function - open modal with stream data
  closeShareModal,  // function - close modal
  updateStreamData, // function - update stream data
  resetShareModal,  // function - reset to initial state
} = useLiveStreamShare({
  url: '',
  title: 'My Stream',
  description: '',
  platforms: 'all'
});
```

### Example with Hook Methods

```jsx
function StreamDetail() {
  const {
    isOpen,
    streamData,
    openShareModal,
    closeShareModal,
    updateStreamData,
  } = useLiveStreamShare();

  const handleShareClick = () => {
    openShareModal(
      stream.url,
      stream.title,
      stream.description,
      ['facebook', 'whatsapp'] // Only these platforms
    );
  };

  const handleChangePlatforms = (platforms) => {
    updateStreamData({ platforms });
  };

  return (
    <>
      <button onClick={handleShareClick}>Share</button>
      
      <LiveStreamShareModal
        isOpen={isOpen}
        onClose={closeShareModal}
        streamUrl={streamData.url}
        streamTitle={streamData.title}
        streamDescription={streamData.description}
        platform={streamData.platforms}
      />
    </>
  );
}
```

## Integration with LiveStream Component

```jsx
import { useLiveStreamShare } from '../../hooks/useLiveStreamShare';
import LiveStreamShareModal from '../../components/modal/LiveStreamShareModal';
import { FaShare } from 'react-icons/fa6';

function LiveStreamPage({ stream }) {
  const {
    isOpen,
    streamData,
    openShareModal,
    closeShareModal,
  } = useLiveStreamShare();

  return (
    <div className="stream-container">
      <video src={stream.videoUrl} controls />
      
      <div className="stream-info">
        <h1>{stream.title}</h1>
        <p>{stream.description}</p>
        
        <button
          onClick={() => openShareModal(
            stream.shareUrl,
            stream.title,
            stream.description,
            'all'
          )}
          className="share-btn"
        >
          <FaShare /> Share Stream
        </button>
      </div>

      <LiveStreamShareModal
        isOpen={isOpen}
        onClose={closeShareModal}
        streamUrl={streamData.url}
        streamTitle={streamData.title}
        streamDescription={streamData.description}
        platform={streamData.platforms}
      />
    </div>
  );
}

export default LiveStreamPage;
```

## Platform Share Behavior

| Platform | Behavior |
|----------|----------|
| **Facebook** | Opens Facebook share dialog with stream URL and title |
| **Twitter** | Opens Twitter compose with stream URL and title |
| **WhatsApp** | Opens WhatsApp with pre-filled message (web version) |
| **LinkedIn** | Opens LinkedIn share dialog with stream URL |
| **Email** | Opens default email client with pre-filled subject and body |
| **Copy** | Copies stream URL to clipboard with toast notification |

## Translation Support

The component uses the `useTranslation` hook for i18n support. Make sure these translation keys are available:

```javascript
{
  "shareStream": "Share Live Stream",
  "shareOn": "Share On",
  "sharing": "Sharing",
  "copied": "Copied",
  "copy": "Copy",
  "shareStreamInfo": "Click on a platform to share your live stream. A new window will open where you can confirm the share.",
  "pleaseProvideLiveStreamUrl": "Please provide a live stream URL"
}
```

## Important Notes

1. **No WebShare API**: The modal uses traditional social media share URLs and window.open() instead of the browser's WebShare API
2. **Security**: Always validate and sanitize stream URLs on the backend
3. **User Authentication**: Social platforms may require users to be logged in to complete the share
4. **CORS**: Email and some social platforms may be blocked by browser security policies
5. **Window Blocking**: Some browsers may block popup windows - inform users accordingly

## Styling

The component respects the Redux theme state for dark mode support. Customize styling by modifying the Tailwind classes in `LiveStreamShareModal.jsx`:

```jsx
// Example: Change button colors
className={`... ${config.bgColor} ${config.hoverColor} ...`}
```

## Troubleshooting

### Window blocked by browser
- Some browsers block popup windows. Add instructions for users to allow popups
- Use `openShareWindow()` directly with proper parameters

### Share not working
- Verify the stream URL is valid and accessible
- Check that the user is logged into the target social media platform
- Inspect browser console for errors

### Mobile issues
- On mobile, some platforms may open in-app instead of web
- Test on actual devices for best results

## Examples in Production

See implementation examples in:
- `src/views/LiveStream/` - Main live stream component
- `src/services/liveStream/` - Live stream service integration

## Support

For issues or feature requests, refer to the component documentation or create an issue in the project repository.
