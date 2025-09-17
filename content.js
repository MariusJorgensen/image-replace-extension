// Content script for replacing images with local images
class ImageReplacer {
  constructor() {
    this.isEnabled = false;
    this.localImages = new Map();
    this.originalImages = new Map();
    this.observer = null;
    
    this.init();
  }

  async init() {
    // Load settings from storage
    const result = await chrome.storage.sync.get(['isEnabled', 'localImages']);
    this.isEnabled = result.isEnabled || false;
    this.localImages = new Map(Object.entries(result.localImages || {}));
    
    if (this.isEnabled) {
      this.startReplacing();
    }
  }

  startReplacing() {
    this.replaceExistingImages();
    this.observeNewImages();
  }

  stopReplacing() {
    this.restoreOriginalImages();
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }

  replaceExistingImages() {
    const images = document.querySelectorAll('img');
    images.forEach(img => this.replaceImage(img));
  }

  observeNewImages() {
    this.observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Check if the added node is an image
            if (node.tagName === 'IMG') {
              this.replaceImage(node);
            }
            // Check for images within the added node
            const images = node.querySelectorAll && node.querySelectorAll('img');
            if (images) {
              images.forEach(img => this.replaceImage(img));
            }
          }
        });
      });
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  replaceImage(img) {
    if (!this.isEnabled || !img.src) return;

    // Store original image if not already stored
    if (!this.originalImages.has(img)) {
      this.originalImages.set(img, {
        src: img.src,
        alt: img.alt,
        title: img.title
      });
    }

    // Find matching local image
    const localImageUrl = this.findMatchingLocalImage(img.src);
    if (localImageUrl) {
      img.src = localImageUrl;
      img.setAttribute('data-replaced', 'true');
    }
  }

  findMatchingLocalImage(originalSrc) {
    // Try exact match first
    if (this.localImages.has(originalSrc)) {
      return this.localImages.get(originalSrc);
    }

    // Try partial matches (domain, filename, etc.)
    for (const [originalUrl, localUrl] of this.localImages) {
      if (this.isImageMatch(originalSrc, originalUrl)) {
        return localUrl;
      }
    }

    return null;
  }

  isImageMatch(src, pattern) {
    try {
      const srcUrl = new URL(src);
      const patternUrl = new URL(pattern);
      
      // Match by domain
      if (srcUrl.hostname === patternUrl.hostname) {
        return true;
      }
      
      // Match by filename
      const srcFilename = srcUrl.pathname.split('/').pop();
      const patternFilename = patternUrl.pathname.split('/').pop();
      if (srcFilename && patternFilename && srcFilename === patternFilename) {
        return true;
      }
      
      // Match by partial path
      if (srcUrl.pathname.includes(patternUrl.pathname) || 
          patternUrl.pathname.includes(srcUrl.pathname)) {
        return true;
      }
    } catch (e) {
      // If URL parsing fails, try simple string matching
      return src.includes(pattern) || pattern.includes(src);
    }
    
    return false;
  }

  restoreOriginalImages() {
    this.originalImages.forEach((originalData, img) => {
      if (img.hasAttribute('data-replaced')) {
        img.src = originalData.src;
        img.alt = originalData.alt;
        img.title = originalData.title;
        img.removeAttribute('data-replaced');
      }
    });
  }

  updateSettings(isEnabled, localImages) {
    this.isEnabled = isEnabled;
    this.localImages = new Map(Object.entries(localImages || {}));
    
    if (this.isEnabled) {
      this.startReplacing();
    } else {
      this.stopReplacing();
    }
  }
}

// Initialize the image replacer
const imageReplacer = new ImageReplacer();

// Prevent default drag and drop behavior to avoid file opening
window.addEventListener('dragover', (event) => {
  event.preventDefault();
}, false);

window.addEventListener('drop', (event) => {
  event.preventDefault();
}, false);

// Store the last right-clicked image element
let lastRightClickedImage = null;

// Add click listener to track right-clicked images
document.addEventListener('contextmenu', (event) => {
  if (event.target.tagName === 'IMG') {
    // Remove any previous visual indicators
    document.querySelectorAll('.image-replacer-highlight').forEach(el => {
      el.classList.remove('image-replacer-highlight');
    });
    
    lastRightClickedImage = event.target;
    console.log('Right-clicked image stored:', lastRightClickedImage);
    console.log('Image src:', lastRightClickedImage.src);
    console.log('Image srcset:', lastRightClickedImage.getAttribute('srcset') || 'none');
    
    // Add visual indicator to show which image was selected
    lastRightClickedImage.classList.add('image-replacer-highlight');
    lastRightClickedImage.style.outline = '3px solid #ff6b35';
    lastRightClickedImage.style.outlineOffset = '2px';
    
    // Remove the highlight after 5 seconds
    setTimeout(() => {
      if (lastRightClickedImage) {
        lastRightClickedImage.classList.remove('image-replacer-highlight');
        lastRightClickedImage.style.outline = '';
        lastRightClickedImage.style.outlineOffset = '';
      }
    }, 5000);
  }
}, true);

// Add drag and drop functionality with capture phase to ensure we handle first
document.addEventListener('dragover', (event) => {
  if (event.target.tagName === 'IMG') {
    // Prevent default behavior to avoid file opening
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    
    event.dataTransfer.dropEffect = 'copy';
    
    // Add visual feedback for drag over
    event.target.classList.add('image-replacer-drag-over');
    event.target.style.outline = '3px dashed #4CAF50';
    event.target.style.outlineOffset = '2px';
    event.target.style.opacity = '0.8';
  }
}, true);

document.addEventListener('dragleave', (event) => {
  if (event.target.tagName === 'IMG') {
    // Remove visual feedback when drag leaves
    event.target.classList.remove('image-replacer-drag-over');
    event.target.style.outline = '';
    event.target.style.outlineOffset = '';
    event.target.style.opacity = '';
  }
}, true);

document.addEventListener('drop', (event) => {
  if (event.target.tagName === 'IMG') {
    // Prevent default behavior to avoid file opening
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    
    // Remove visual feedback
    event.target.classList.remove('image-replacer-drag-over');
    event.target.style.outline = '';
    event.target.style.outlineOffset = '';
    event.target.style.opacity = '';
    
    const files = event.dataTransfer.files;
    const url = event.dataTransfer.getData('text/uri-list') || event.dataTransfer.getData('text/plain');
    const dataUrl = event.dataTransfer.getData('text/uri-list');
    
    console.log('Drop event:', { files: files.length, url, dataUrl: dataUrl ? 'present' : 'none', target: event.target });
    
    // Handle file drops
    if (files.length > 0) {
      const file = files[0];
      
      // Check if it's an image file
      if (file.type.startsWith('image/')) {
        console.log('Image file dropped:', file.name, file.type);
        
        // Create object URL for the dropped file
        const fileUrl = URL.createObjectURL(file);
        
        // Replace the image
        replaceImageDirectly(event.target.src, fileUrl);
        
        showSuccessMessage('Image replaced successfully!');
      } else {
        showErrorMessage('Please drop an image file (jpg, png, gif, etc.)');
      }
    }
    // Handle data URLs (base64 encoded images)
    else if (dataUrl && dataUrl.startsWith('data:image/')) {
      console.log('Data URL dropped:', dataUrl.substring(0, 50) + '...');
      
      // Convert data URL to blob, then to object URL
      fetch(dataUrl)
        .then(res => res.blob())
        .then(blob => {
          const objectUrl = URL.createObjectURL(blob);
          console.log('Data URL converted to object URL:', objectUrl);
          
          // Replace the image
          replaceImageDirectly(event.target.src, objectUrl);
          
          showSuccessMessage('Image replaced successfully!');
        })
        .catch(error => {
          console.error('Error converting data URL:', error);
          showErrorMessage('Failed to process data URL image');
        });
    }
    // Handle file:// URLs (when dragging from file explorer)
    else if (url && url.startsWith('file://')) {
      console.log('File URL dropped:', url);
      showErrorMessage('Please drag the actual image file, not the file path. Try dragging the image file directly from your file explorer.');
    }
    // Handle URL drops (from other websites, image search, etc.)
    else if (url && isImageUrl(url)) {
      console.log('Image URL dropped:', url);
      
      // Test if the URL is accessible
      testImageUrl(url).then(result => {
        if (result.success) {
          // Replace the image
          replaceImageDirectly(event.target.src, url);
          showSuccessMessage('Image replaced successfully!');
        } else {
          showErrorMessage(`Invalid image URL: ${result.error}`);
        }
      });
    }
    // Handle text drops that might be URLs
    else if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      console.log('Potential image URL dropped:', url);
      
      // Test if it's an image URL
      testImageUrl(url).then(result => {
        if (result.success) {
          // Replace the image
          replaceImageDirectly(event.target.src, url);
          showSuccessMessage('Image replaced successfully!');
        } else {
          showErrorMessage(`Invalid image URL: ${result.error}`);
        }
      });
    }
    else {
      showErrorMessage('Please drop an image file, image URL, or data URL');
    }
  }
}, true);

// Helper function to check if a URL is likely an image
function isImageUrl(url) {
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.ico'];
  const lowerUrl = url.toLowerCase();
  
  // Check if URL ends with image extension
  if (imageExtensions.some(ext => lowerUrl.includes(ext))) {
    return true;
  }
  
  // Check if URL contains image-related paths
  if (lowerUrl.includes('/image') || lowerUrl.includes('/img') || lowerUrl.includes('/photo') || lowerUrl.includes('/picture')) {
    return true;
  }
  
  // Check common image hosting services
  const imageHosts = ['imgur.com', 'flickr.com', 'unsplash.com', 'pexels.com', 'pixabay.com', 'images.google.com'];
  if (imageHosts.some(host => lowerUrl.includes(host))) {
    return true;
  }
  
  return false;
}

// Show file picker for selecting local image
function showFilePicker(originalImageSrc) {
  // Create a hidden file input element
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.style.display = 'none';
  
  fileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) {
      // Create object URL for the selected file
      const fileUrl = URL.createObjectURL(file);
      replaceImageDirectly(originalImageSrc, fileUrl);
      
      // Clean up the file input
      document.body.removeChild(fileInput);
    }
  });
  
  // Add to DOM and trigger click
  document.body.appendChild(fileInput);
  fileInput.click();
}

// Show URL input dialog
async function showUrlInput(originalImageSrc) {
  const url = prompt('Enter the URL of the replacement image:', '');
  if (url && url.trim()) {
    const trimmedUrl = url.trim();
    
    // Test if the URL is accessible
    showTemporaryMessage('Testing image URL...', 'info');
    const testResult = await testImageUrl(trimmedUrl);
    
    if (testResult.success) {
      showTemporaryMessage(`Image URL is valid (${testResult.width}x${testResult.height})`, 'success');
      
      // Ask user which replacement method to use
      const method = confirm('Image URL is valid! Click OK to use standard replacement, or Cancel to use new element replacement (more reliable for some websites).');
      
      setTimeout(() => {
        if (method) {
          replaceImageDirectly(originalImageSrc, trimmedUrl);
        } else {
          replaceImageWithNewElement(originalImageSrc, trimmedUrl);
        }
      }, 1000);
    } else {
      showErrorMessage(`Invalid image URL: ${testResult.error}. Please check the URL and try again.`);
    }
  }
}

// Debug function to help troubleshoot image matching
function debugImageMatching(originalImageSrc) {
  console.log('=== Image Replacement Debug ===');
  console.log('Original URL from context menu:', originalImageSrc);
  
  const images = document.querySelectorAll('img');
  console.log(`Found ${images.length} images on the page:`);
  
  images.forEach((img, index) => {
    console.log(`Image ${index + 1}:`, {
      src: img.src,
      srcset: img.getAttribute('srcset') || 'none',
      complete: img.complete,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      dataset: img.dataset,
      attributes: Array.from(img.attributes).map(attr => `${attr.name}="${attr.value}"`).join(', ')
    });
  });
  
  // Try to extract the actual image URL from Next.js format
  try {
    const originalUrl = new URL(originalImageSrc);
    if (originalUrl.pathname.includes('/_next/image') && originalUrl.searchParams.has('url')) {
      const actualImageUrl = decodeURIComponent(originalUrl.searchParams.get('url'));
      console.log('Extracted actual image URL:', actualImageUrl);
    }
  } catch (e) {
    console.log('Could not parse original URL:', e);
  }
}

// Function to test if an image URL is accessible
function testImageUrl(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ success: true, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ success: false, error: 'Failed to load' });
    img.src = url;
  });
}

// Function to create a new srcset with the replacement image
function createNewSrcset(newImageSrc, originalSrcset) {
  // Parse the original srcset to extract width descriptors
  const srcsetEntries = originalSrcset.split(',').map(entry => {
    const parts = entry.trim().split(' ');
    return {
      url: parts[0],
      width: parts[1] || ''
    };
  });
  
  // If the new image is a local file (blob URL), just use it for all sizes
  if (newImageSrc.startsWith('blob:') || newImageSrc.startsWith('data:')) {
    return srcsetEntries.map(entry => `${newImageSrc} ${entry.width}`).join(', ');
  }
  
  // If the new image is a URL, try to create different sizes
  // For now, we'll use the same URL for all sizes, but this could be enhanced
  // to generate different sized versions if the service supports it
  return srcsetEntries.map(entry => `${newImageSrc} ${entry.width}`).join(', ');
}

// Replace image directly without going through the mapping system
function replaceImageDirectly(originalImageSrc, newImageSrc) {
  let targetImage = null;
  
  console.log('=== SEARCHING FOR TARGET IMAGE ===');
  console.log('Looking for image with src:', originalImageSrc);
  
  // ALWAYS use the stored right-clicked image if available and still in DOM
  if (lastRightClickedImage && document.contains(lastRightClickedImage)) {
    targetImage = lastRightClickedImage;
    console.log('Using stored right-clicked image (ignoring src match):', targetImage);
    console.log('Stored image src:', lastRightClickedImage.src);
    console.log('Requested image src:', originalImageSrc);
  } else {
    // Clear invalid stored image
    if (lastRightClickedImage && !document.contains(lastRightClickedImage)) {
      console.log('Stored image no longer in DOM, clearing reference');
      lastRightClickedImage = null;
    }
    console.log('No stored right-clicked image available, searching...');
    
    // Find the image element with the matching src
    const images = document.querySelectorAll('img');
    console.log('Total images on page:', images.length);
    
    // First try exact match
    for (const img of images) {
      if (img.src === originalImageSrc) {
        targetImage = img;
        console.log('Found exact match:', img);
        break;
      }
    }
    
    // If no exact match, try to find by URL parameters or similar patterns
    if (!targetImage) {
      console.log('No exact match found, trying pattern matching...');
      targetImage = findImageByUrlPattern(images, originalImageSrc);
      if (targetImage) {
        console.log('Found pattern match:', targetImage);
      }
    }
    
    // If still no match, try to find by data attributes or other identifiers
    if (!targetImage) {
      console.log('No pattern match found, trying context matching...');
      targetImage = findImageByContext(images, originalImageSrc);
      if (targetImage) {
        console.log('Found context match:', targetImage);
      }
    }
    
    // If still no match, show all images for debugging
    if (!targetImage) {
      console.log('No match found. All images on page:');
      images.forEach((img, index) => {
        console.log(`Image ${index + 1}:`, {
          src: img.src,
          srcset: img.getAttribute('srcset') || 'none',
          alt: img.alt,
          className: img.className
        });
      });
    }
  }
  
  if (targetImage && document.contains(targetImage)) {
    // Store original image data if not already stored
    if (!imageReplacer.originalImages.has(targetImage)) {
      imageReplacer.originalImages.set(targetImage, {
        src: targetImage.src,
        alt: targetImage.alt,
        title: targetImage.title
      });
    }
    
    // Store the original src for debugging
    const originalSrc = targetImage.src;
    
    console.log('=== IMAGE REPLACEMENT DEBUG ===');
    console.log('Target image found:', targetImage);
    console.log('Original src:', originalSrc);
    console.log('New src:', newImageSrc);
    console.log('Image element:', targetImage);
    
    // Clear any existing event listeners to avoid conflicts
    const newImg = targetImage.cloneNode(true);
    targetImage.parentNode.replaceChild(newImg, targetImage);
    targetImage = newImg;
    
    // Clear the stored right-clicked image since it's no longer valid
    lastRightClickedImage = null;
    
    // Replace the image with multiple approaches
    targetImage.src = newImageSrc;
    targetImage.setAttribute('src', newImageSrc);
    
    // Also update srcset if it exists (for responsive images)
    const originalSrcset = targetImage.getAttribute('srcset');
    if (originalSrcset) {
      console.log('Original srcset:', originalSrcset);
      // Create a new srcset with the replacement image
      const newSrcset = createNewSrcset(newImageSrc, originalSrcset);
      targetImage.setAttribute('srcset', newSrcset);
      console.log('New srcset:', newSrcset);
    }
    
    targetImage.setAttribute('data-replaced', 'true');
    targetImage.setAttribute('data-replaced-by', 'context-menu');
    targetImage.setAttribute('data-original-src', originalSrc);
    targetImage.setAttribute('data-original-srcset', originalSrcset || '');
    
    // Force reload the image
    targetImage.load && targetImage.load();
    
    // Add error handling for the new image
    targetImage.addEventListener('error', (e) => {
      console.error('Failed to load replacement image:', newImageSrc, e);
      showErrorMessage(`Failed to load replacement image. Check the URL: ${newImageSrc}`);
      // Restore original image on error
      targetImage.src = originalSrc;
    });
    
    targetImage.addEventListener('load', () => {
      console.log('Replacement image loaded successfully:', newImageSrc);
      console.log('New image dimensions:', targetImage.naturalWidth, 'x', targetImage.naturalHeight);
    });
    
    // Force a style update to make the change more visible
    targetImage.style.border = '3px solid #4CAF50';
    targetImage.style.boxShadow = '0 0 10px rgba(76, 175, 80, 0.5)';
    targetImage.style.transform = 'scale(1.05)';
    targetImage.style.transition = 'all 0.3s ease';
    
    // Remove the border after 3 seconds
    setTimeout(() => {
      targetImage.style.border = '';
      targetImage.style.boxShadow = '';
      targetImage.style.transform = '';
    }, 3000);
    
    // Set up a watcher to prevent the website from reverting our changes
    let revertAttempts = 0;
    const maxRevertAttempts = 10;
    
    const watchForRevert = setInterval(() => {
      if (targetImage.src !== newImageSrc) {
        console.warn(`Image was reverted! Attempting to restore replacement (attempt ${revertAttempts + 1})`);
        targetImage.src = newImageSrc;
        targetImage.setAttribute('src', newImageSrc);
        
        // Also restore srcset if it was changed
        const originalSrcset = targetImage.getAttribute('data-original-srcset');
        if (originalSrcset) {
          const newSrcset = createNewSrcset(newImageSrc, originalSrcset);
          targetImage.setAttribute('srcset', newSrcset);
        }
        
        revertAttempts++;
        
        if (revertAttempts >= maxRevertAttempts) {
          clearInterval(watchForRevert);
          showErrorMessage('Website is actively preventing image replacement. Try refreshing the page and replacing again.');
        }
      }
    }, 50);
    
    // Stop watching after 5 seconds
    setTimeout(() => {
      clearInterval(watchForRevert);
    }, 5000);
    
    // Check if the image actually changed after a short delay
    setTimeout(() => {
      console.log('Image src after replacement:', targetImage.src);
      console.log('Image complete:', targetImage.complete);
      console.log('Image natural dimensions:', targetImage.naturalWidth, 'x', targetImage.naturalHeight);
      
      if (targetImage.src === originalSrc) {
        console.warn('Image src was reverted back to original!');
        showErrorMessage('Image replacement was reverted. The website may be interfering with the change.');
      } else if (targetImage.src === newImageSrc) {
        console.log('Image replacement successful!');
        showSuccessMessage('Image replaced successfully!');
      }
    }, 100);
  } else {
    // Show debug info and offer fallback options
    debugImageMatching(originalImageSrc);
    showImageSelectionDialog(originalImageSrc, newImageSrc);
  }
}

// Find image by URL pattern matching (for Next.js and other optimized images)
function findImageByUrlPattern(images, originalImageSrc) {
  try {
    const originalUrl = new URL(originalImageSrc);
    
    // For Next.js images, extract the actual image URL from the url parameter
    if (originalUrl.pathname.includes('/_next/image') && originalUrl.searchParams.has('url')) {
      const actualImageUrl = decodeURIComponent(originalUrl.searchParams.get('url'));
      
      for (const img of images) {
        // Check if the image src contains the actual URL or vice versa
        if (img.src.includes(actualImageUrl) || actualImageUrl.includes(img.src)) {
          return img;
        }
        
        // Also check data-src and other common attributes
        if (img.dataset.src && (img.dataset.src.includes(actualImageUrl) || actualImageUrl.includes(img.dataset.src))) {
          return img;
        }
      }
    }
    
    // Try to match by domain and filename
    const originalDomain = originalUrl.hostname;
    const originalFilename = originalUrl.pathname.split('/').pop();
    
    for (const img of images) {
      try {
        const imgUrl = new URL(img.src);
        const imgFilename = imgUrl.pathname.split('/').pop();
        
        // Match by domain and filename
        if (imgUrl.hostname === originalDomain && imgFilename === originalFilename) {
          return img;
        }
        
        // Match by filename only (in case of CDN differences)
        if (originalFilename && imgFilename === originalFilename) {
          return img;
        }
      } catch (e) {
        // Skip invalid URLs
        continue;
      }
    }
  } catch (e) {
    // If URL parsing fails, try simple string matching
    for (const img of images) {
      if (img.src.includes(originalImageSrc) || originalImageSrc.includes(img.src)) {
        return img;
      }
    }
  }
  
  return null;
}

// Find image by context (position, size, etc.)
function findImageByContext(images, originalImageSrc) {
  // This is a fallback method - could be enhanced with more sophisticated matching
  // For now, we'll try to find images that might be related by checking for similar patterns
  
  const urlParts = originalImageSrc.split('/');
  const lastPart = urlParts[urlParts.length - 1];
  
  for (const img of images) {
    // Check if the image src ends with the same filename
    if (img.src.endsWith(lastPart)) {
      return img;
    }
    
    // Check data attributes that might contain the original URL
    for (const attr of img.attributes) {
      if (attr.value && attr.value.includes(lastPart)) {
        return img;
      }
    }
  }
  
  return null;
}

// Alternative approach: Replace with a completely new image element
function replaceImageWithNewElement(originalImageSrc, newImageSrc) {
  let targetImage = null;
  
  console.log('=== NEW ELEMENT REPLACEMENT ===');
  console.log('Looking for image with src:', originalImageSrc);
  
  // ALWAYS use the stored right-clicked image if available and still in DOM
  if (lastRightClickedImage && document.contains(lastRightClickedImage)) {
    targetImage = lastRightClickedImage;
    console.log('Using stored right-clicked image for new element replacement (ignoring src match):', targetImage);
    console.log('Stored image src:', lastRightClickedImage.src);
    console.log('Requested image src:', originalImageSrc);
  } else {
    // Clear invalid stored image
    if (lastRightClickedImage && !document.contains(lastRightClickedImage)) {
      console.log('Stored image no longer in DOM, clearing reference');
      lastRightClickedImage = null;
    }
    console.log('No stored right-clicked image available, searching...');
    
    const images = document.querySelectorAll('img');
    
    // Find the target image using the same logic as before
    for (const img of images) {
      if (img.src === originalImageSrc) {
        targetImage = img;
        break;
      }
    }
    
    if (!targetImage) {
      targetImage = findImageByUrlPattern(images, originalImageSrc);
    }
    
    if (!targetImage) {
      targetImage = findImageByContext(images, originalImageSrc);
    }
  }
  
  if (targetImage && document.contains(targetImage)) {
    console.log('=== REPLACING WITH NEW ELEMENT ===');
    console.log('Original image:', targetImage);
    
    // Store original data
    const originalData = {
      src: targetImage.src,
      srcset: targetImage.getAttribute('srcset') || '',
      alt: targetImage.alt,
      title: targetImage.title,
      className: targetImage.className,
      style: targetImage.style.cssText,
      width: targetImage.width,
      height: targetImage.height
    };
    
    // Create a completely new image element
    const newImg = document.createElement('img');
    newImg.src = newImageSrc;
    newImg.alt = originalData.alt;
    newImg.title = originalData.title;
    newImg.className = originalData.className;
    newImg.style.cssText = originalData.style;
    newImg.width = originalData.width;
    newImg.height = originalData.height;
    
    // Copy all other attributes from the original image
    Array.from(targetImage.attributes).forEach(attr => {
      if (!['src', 'srcset', 'alt', 'title', 'class', 'style', 'width', 'height'].includes(attr.name)) {
        newImg.setAttribute(attr.name, attr.value);
      }
    });
    
    // Set the new srcset if the original had one
    if (originalData.srcset) {
      const newSrcset = createNewSrcset(newImageSrc, originalData.srcset);
      newImg.setAttribute('srcset', newSrcset);
      console.log('New element srcset:', newSrcset);
    }
    
    // Add our custom attributes
    newImg.setAttribute('data-replaced', 'true');
    newImg.setAttribute('data-replaced-by', 'context-menu');
    newImg.setAttribute('data-original-src', originalData.src);
    newImg.setAttribute('data-replacement-method', 'new-element');
    
    // Add visual feedback
    newImg.style.border = '3px solid #4CAF50';
    newImg.style.boxShadow = '0 0 10px rgba(76, 175, 80, 0.5)';
    newImg.style.transform = 'scale(1.05)';
    newImg.style.transition = 'all 0.3s ease';
    
    // Replace the old image with the new one
    targetImage.parentNode.replaceChild(newImg, targetImage);
    
    // Store in our tracking system
    imageReplacer.originalImages.set(newImg, originalData);
    
    // Add event listeners
    newImg.addEventListener('error', (e) => {
      console.error('Failed to load replacement image:', newImageSrc, e);
      showErrorMessage(`Failed to load replacement image. Check the URL: ${newImageSrc}`);
    });
    
    newImg.addEventListener('load', () => {
      console.log('Replacement image loaded successfully:', newImageSrc);
      console.log('New image dimensions:', newImg.naturalWidth, 'x', newImg.naturalHeight);
    });
    
    // Remove visual feedback after 3 seconds
    setTimeout(() => {
      newImg.style.border = '';
      newImg.style.boxShadow = '';
      newImg.style.transform = '';
    }, 3000);
    
    showSuccessMessage('Image replaced successfully!');
  } else {
    showErrorMessage('Could not find the target image to replace.');
  }
}

// Show image selection dialog when automatic matching fails
function showImageSelectionDialog(originalImageSrc, newImageSrc) {
  const images = document.querySelectorAll('img');
  
  if (images.length === 0) {
    showErrorMessage('No images found on the page.');
    return;
  }
  
  // Create a simple dialog to let user select the correct image
  const dialog = document.createElement('div');
  dialog.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.8);
    z-index: 10001;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  `;
  
  const dialogContent = document.createElement('div');
  dialogContent.style.cssText = `
    background: white;
    border-radius: 12px;
    padding: 20px;
    max-width: 600px;
    max-height: 80vh;
    overflow-y: auto;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
  `;
  
  dialogContent.innerHTML = `
    <h3 style="margin: 0 0 15px 0; color: #333;">Select the image to replace:</h3>
    <p style="margin: 0 0 15px 0; color: #666; font-size: 14px;">
      Could not automatically find the target image. Please select the correct image from the list below:
    </p>
    <div id="image-list" style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;"></div>
    <div style="display: flex; gap: 10px; justify-content: flex-end;">
      <button id="cancel-btn" style="padding: 8px 16px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer;">Cancel</button>
    </div>
  `;
  
  const imageList = dialogContent.querySelector('#image-list');
  
  // Add each image as a selectable option
  images.forEach((img, index) => {
    const imageOption = document.createElement('div');
    imageOption.style.cssText = `
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.2s;
    `;
    
    imageOption.innerHTML = `
      <img src="${img.src}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px;" onerror="this.style.display='none'">
      <div style="flex: 1;">
        <div style="font-weight: 500; margin-bottom: 4px;">Image ${index + 1}</div>
        <div style="font-size: 12px; color: #666; word-break: break-all;">${img.src}</div>
      </div>
    `;
    
    imageOption.addEventListener('click', () => {
      // Replace the selected image
      if (!imageReplacer.originalImages.has(img)) {
        imageReplacer.originalImages.set(img, {
          src: img.src,
          alt: img.alt,
          title: img.title
        });
      }
      
      // Store the original src for debugging
      const originalSrc = img.src;
      
      img.src = newImageSrc;
      img.setAttribute('data-replaced', 'true');
      img.setAttribute('data-replaced-by', 'context-menu');
      img.setAttribute('data-original-src', originalSrc);
      
      // Add error handling for the new image
      img.addEventListener('error', () => {
        console.error('Failed to load replacement image:', newImageSrc);
        showErrorMessage(`Failed to load replacement image. Check the URL: ${newImageSrc}`);
      });
      
      img.addEventListener('load', () => {
        console.log('Replacement image loaded successfully:', newImageSrc);
      });
      
      // Force a style update to make the change more visible
      img.style.border = '3px solid #4CAF50';
      img.style.boxShadow = '0 0 10px rgba(76, 175, 80, 0.5)';
      
      // Remove the border after 3 seconds
      setTimeout(() => {
        img.style.border = '';
        img.style.boxShadow = '';
      }, 3000);
      
      // Close dialog
      document.body.removeChild(dialog);
      showSuccessMessage('Image replaced successfully!');
    });
    
    imageOption.addEventListener('mouseenter', () => {
      imageOption.style.background = '#f5f5f5';
    });
    
    imageOption.addEventListener('mouseleave', () => {
      imageOption.style.background = 'white';
    });
    
    imageList.appendChild(imageOption);
  });
  
  // Add cancel button functionality
  dialogContent.querySelector('#cancel-btn').addEventListener('click', () => {
    document.body.removeChild(dialog);
  });
  
  // Close dialog when clicking outside
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      document.body.removeChild(dialog);
    }
  });
  
  dialog.appendChild(dialogContent);
  document.body.appendChild(dialog);
}

// Show success message
function showSuccessMessage(message) {
  showTemporaryMessage(message, 'success');
}

// Show error message
function showErrorMessage(message) {
  showTemporaryMessage(message, 'error');
}

// Show temporary message overlay
function showTemporaryMessage(message, type) {
  // Remove any existing message
  const existingMessage = document.getElementById('image-replacer-message');
  if (existingMessage) {
    existingMessage.remove();
  }
  
  // Create message element
  const messageEl = document.createElement('div');
  messageEl.id = 'image-replacer-message';
  messageEl.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    border-radius: 8px;
    color: white;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    font-weight: 500;
    z-index: 10000;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    transition: opacity 0.3s ease;
    max-width: 300px;
    word-wrap: break-word;
  `;
  
  if (type === 'success') {
    messageEl.style.background = 'linear-gradient(135deg, #4CAF50, #45a049)';
  } else if (type === 'info') {
    messageEl.style.background = 'linear-gradient(135deg, #2196F3, #1976D2)';
  } else {
    messageEl.style.background = 'linear-gradient(135deg, #f44336, #da190b)';
  }
  
  messageEl.textContent = message;
  
  // Add to page
  document.body.appendChild(messageEl);
  
  // Remove after 3 seconds
  setTimeout(() => {
    if (messageEl.parentNode) {
      messageEl.style.opacity = '0';
      setTimeout(() => {
        if (messageEl.parentNode) {
          messageEl.remove();
        }
      }, 300);
    }
  }, 3000);
}

// Listen for messages from popup and background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Content script received message:', request);
  
  if (request.action === 'toggle') {
    imageReplacer.updateSettings(request.isEnabled, request.localImages);
    sendResponse({ success: true });
  } else if (request.action === 'getStatus') {
    sendResponse({
      isEnabled: imageReplacer.isEnabled,
      localImages: Object.fromEntries(imageReplacer.localImages)
    });
  } else if (request.action === 'showFilePicker') {
    console.log('Showing file picker for image:', request.imageSrc);
    showFilePicker(request.imageSrc);
    sendResponse({ success: true });
  } else if (request.action === 'showUrlInput') {
    console.log('Showing URL input for image:', request.imageSrc);
    showUrlInput(request.imageSrc);
    sendResponse({ success: true });
  } else if (request.action === 'replaceImageDirectly') {
    replaceImageDirectly(request.imageSrc, request.newImageSrc);
    sendResponse({ success: true });
  } else if (request.action === 'debugImageMatching') {
    debugImageMatching(request.imageSrc);
    sendResponse({ success: true });
  } else if (request.action === 'replaceImageWithNewElement') {
    replaceImageWithNewElement(request.imageSrc, request.newImageSrc);
    sendResponse({ success: true });
  }
});
