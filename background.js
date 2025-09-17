// Background script for Chrome extension
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Local Image Replacer extension installed');
  
  // Set default settings
  chrome.storage.sync.set({
    isEnabled: false,
    localImages: {}
  });

  // Create context menu
  chrome.contextMenus.create({
    id: 'replaceImage',
    title: 'Replace with Local Image',
    contexts: ['image'],
    documentUrlPatterns: ['<all_urls>']
  });

  chrome.contextMenus.create({
    id: 'replaceWithUrl',
    title: 'Replace with URL',
    contexts: ['image'],
    documentUrlPatterns: ['<all_urls>']
  });
});

// Handle extension icon click
chrome.action.onClicked.addListener((tab) => {
  // This is handled by the popup, but we can add additional logic here if needed
  console.log('Extension icon clicked on tab:', tab.url);
});

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getSettings') {
    chrome.storage.sync.get(['isEnabled', 'localImages'], (result) => {
      sendResponse({
        isEnabled: result.isEnabled || false,
        localImages: result.localImages || {}
      });
    });
    return true; // Keep message channel open for async response
  }
});

// Handle tab updates to inject content script if needed
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Content script is automatically injected via manifest
    // This is just for logging purposes
    console.log('Tab updated:', tab.url);
  }
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  console.log('Context menu clicked:', info.menuItemId, 'on tab:', tab.id);
  console.log('Image src:', info.srcUrl);
  
  if (info.menuItemId === 'replaceImage') {
    // Handle file picker for local image
    handleFilePicker(info, tab);
  } else if (info.menuItemId === 'replaceWithUrl') {
    // Handle URL input dialog
    handleUrlInput(info, tab);
  }
});

// Handle file picker for local images
async function handleFilePicker(info, tab) {
  try {
    console.log('Sending file picker message to tab:', tab.id);
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'showFilePicker',
      imageSrc: info.srcUrl
    });
    console.log('File picker response:', response);
  } catch (error) {
    console.error('Error handling file picker:', error);
    // Try to inject the content script if it's not loaded
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
      // Retry the message
      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'showFilePicker',
        imageSrc: info.srcUrl
      });
      console.log('File picker response after injection:', response);
    } catch (injectionError) {
      console.error('Error injecting content script:', injectionError);
    }
  }
}

// Handle URL input dialog
async function handleUrlInput(info, tab) {
  try {
    console.log('Sending URL input message to tab:', tab.id);
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'showUrlInput',
      imageSrc: info.srcUrl
    });
    console.log('URL input response:', response);
  } catch (error) {
    console.error('Error handling URL input:', error);
    // Try to inject the content script if it's not loaded
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
      // Retry the message
      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'showUrlInput',
        imageSrc: info.srcUrl
      });
      console.log('URL input response after injection:', response);
    } catch (injectionError) {
      console.error('Error injecting content script:', injectionError);
    }
  }
}

// Handle extension startup
chrome.runtime.onStartup.addListener(() => {
  console.log('Local Image Replacer extension started');
});
