# Chrome Image Replacer Extension

A Chrome extension that allows you to replace images on any website with your own images using drag & drop or right-click context menu.

## Features

- **Drag & Drop**: Drag image files directly onto any image on a webpage
- **Right-Click Menu**: Right-click any image to replace with local file or URL
- **Multiple Formats**: Supports all image formats (jpg, png, gif, webp, svg, etc.)
- **Data URLs**: Supports base64 encoded images
- **Responsive Images**: Handles Next.js and other optimized images with srcset
- **Visual Feedback**: Green borders and success messages confirm replacements

## Installation

1. **Extract this zip file** to a folder on your computer
2. **Open Chrome** and navigate to: `chrome://extensions/`
3. **Enable Developer mode** by toggling the switch in the top-right corner
4. **Click "Load unpacked"** button
5. **Select the extracted folder** containing the extension files
6. **The extension is now installed!** You'll see it in your extensions list

## Usage

### Method 1: Drag & Drop (Easiest)
- **Drag any image file** from your computer onto an image on a webpage
- **Drop it** → The image will be replaced instantly!

### Method 2: Right-Click Menu
- **Right-click any image** on a webpage
- **Choose "Replace with Local Image"** → File picker opens
- **Choose "Replace with URL"** → Enter an image URL

### Method 3: From Other Websites
- **Drag images from Google Images** or other websites
- **Drop them onto webpage images** for instant replacement

## Supported Sources

- **Local files**: Any image file from your computer
- **Web images**: Images from Google Images, Imgur, Flickr, etc.
- **Image URLs**: Copy and paste image URLs
- **Data URLs**: Base64 encoded images from canvas exports, etc.

## Troubleshooting

### Extension not working?
- Make sure Developer mode is enabled in `chrome://extensions/`
- Try refreshing the webpage after installing
- Check the browser console (F12) for any error messages

### Images not replacing?
- Try the "new element replacement" option when prompted
- Some websites may interfere with image replacement
- Refresh the page and try again

### Drag & drop not working?
- Make sure you're dragging the actual image file, not a file path
- Try right-clicking instead if drag & drop fails

## Updates

When you receive a new version:
1. **Remove the old extension** from `chrome://extensions/`
2. **Extract the new zip file**
3. **Load the new version** using "Load unpacked"

## Privacy

This extension:
- ✅ Only runs on webpages you visit
- ✅ Doesn't collect or send any data
- ✅ All image processing happens locally in your browser
- ✅ No external servers or tracking

## Support

If you encounter any issues, check the browser console (F12 → Console) for error messages and share them with the extension developer.

---

**Version**: 1.0  
**Compatible with**: Chrome, Edge, and other Chromium-based browsers