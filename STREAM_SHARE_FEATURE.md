# Stream Share Feature Documentation

## Overview
Users can now easily share live streams with others. When someone shares a stream, the recipient receives a link that automatically sets them up as an audience member, allowing them to join the stream seamlessly.

## How It Works

### For the Sharer (Host/User)
1. Navigate to the **Live Streams** page (`/streams`)
2. Find the stream card you want to share
3. Click the **Share** button (share icon) on the stream card
4. The app will:
   - **On Mobile/Browsers with Web Share API**: Show native share sheet with social options
   - **Fallback**: Copy the stream link to your clipboard
5. A toast notification confirms the action
6. Share the link via:
   - WhatsApp, Facebook, Twitter, etc. (native share)
   - Email
   - Direct message
   - Copy-paste

### For the Recipient
1. Click on the shared stream link
2. The app automatically opens the stream in **audience mode**
3. User can immediately:
   - Watch the live stream video
   - Listen to the stream audio
   - View chat messages
   - See participant count
4. Audience members cannot:
   - Broadcast their own video/audio
   - Start a new stream

## Technical Details

### Share Link Format
```
https://yourdomain.com/live-stream/{channelName}?role=audience&topic={streamTopic}
```

**Query Parameters:**
- `role=audience` - Ensures the user joins in read-only mode
- `topic` - Pre-fills the stream topic for context

### Implementation Files
- **Share Logic**: `/src/views/StreamList/index.jsx`
  - `handleShare()` function - Generates and shares the link
  - Uses Web Share API with clipboard fallback
- **Join Logic**: `/src/views/LiveStream/index.jsx`
  - `getRoleFromQuery()` - Extracts role from URL
  - Automatically joins as audience if role parameter is not "host"

## Features

✅ **Native Mobile Share** - Uses device's native share sheet when available
✅ **Clipboard Fallback** - Works on all browsers
✅ **User Feedback** - Toast notifications confirm share action
✅ **Automatic Audience Mode** - Recipients always join as viewers
✅ **Context Sharing** - Stream topic included in share data
✅ **Social Integration** - Supports sharing to any platform

## Error Handling

If the share action is cancelled or fails:
- Native share cancellation is silent (user manually closed)
- If Web Share API fails, link is automatically copied to clipboard
- Toast notification confirms the fallback action

## Example Share Flow

1. **Host creates a stream**
   - Opens livestream, broadcast starts
   
2. **Host shares the stream**
   - Navigates to `/streams` page
   - Clicks share button
   - System generates: `https://example.com/live-stream/user-123?role=audience&topic=Gaming%20Session`
   - Web share dialog appears or link copied
   
3. **Friend receives the link**
   - Clicks on the link
   - Automatically joins the stream as audience
   - Can watch and listen
   - Cannot broadcast

## Testing the Feature

### Test Scenario 1: Native Share API
1. Use a modern mobile browser or Chrome/Edge
2. Go to `/streams`
3. Click share button
4. Verify native share sheet appears
5. Select a contact/app and verify link includes parameters

### Test Scenario 2: Clipboard Fallback
1. Use Safari or older browser without Web Share API
2. Go to `/streams`
3. Click share button
4. Verify link is copied to clipboard
5. Paste and verify it includes `role=audience&topic=...`

### Test Scenario 3: Audience Join
1. Get the shared link
2. Open in incognito/private window (simulates different user)
3. Verify the stream opens in audience mode
4. Confirm:
   - You can see video feed
   - You can hear audio
   - Mic/Camera buttons are unavailable
   - Chat is visible

## Browser Support

| Feature | Support |
|---------|---------|
| Web Share API | Chrome 61+, Edge 79+, Safari 13+, Opera 48+ |
| Clipboard Copy | All modern browsers |
| Link Sharing | All browsers |
| Mobile Share Sheet | iOS Safari, Android Chrome |

## Future Enhancements

Potential improvements:
- Add analytics to track share clicks
- Show preview image when sharing
- Add stream metadata (duration, participant count)
- Generate QR codes for physical sharing
- Add custom share messages

## Troubleshooting

**Q: Share button doesn't work**
- A: Check if you have network connectivity
- Ensure the stream is active
- Try a different browser

**Q: Recipient can't join after clicking shared link**
- A: Verify the host is still streaming
- Check if the recipient has an internet connection
- Ensure they're not behind a strict firewall

**Q: Share text looks incomplete**
- A: The Web Share API uses device defaults
- Text is properly formatted on sender's end
- Platform may format display differently

---

**Last Updated**: April 16, 2026
**Feature Status**: ✅ Active and Ready to Use
