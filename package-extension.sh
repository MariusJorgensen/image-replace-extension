#!/bin/bash

# Chrome Image Replacer Extension Packaging Script
# This script creates a clean zip file for distribution

echo "📦 Packaging Chrome Image Replacer Extension..."

# Get the current directory name
EXTENSION_NAME="chrome-image-replacer"
ZIP_NAME="${EXTENSION_NAME}-v1.0.zip"

# Remove any existing zip file
if [ -f "$ZIP_NAME" ]; then
    echo "🗑️  Removing existing zip file..."
    rm "$ZIP_NAME"
fi

# Create the zip file, excluding unnecessary files
echo "📁 Creating zip file: $ZIP_NAME"
zip -r "$ZIP_NAME" . \
    -x "*.DS_Store" \
    -x "node_modules/*" \
    -x ".git/*" \
    -x "*.log" \
    -x "package-extension.sh" \
    -x "*.zip" \
    -x ".vscode/*" \
    -x "*.md.bak"

# Check if zip was created successfully
if [ -f "$ZIP_NAME" ]; then
    echo "✅ Successfully created: $ZIP_NAME"
    echo "📊 File size: $(du -h "$ZIP_NAME" | cut -f1)"
    echo ""
    echo "📋 Contents:"
    unzip -l "$ZIP_NAME" | grep -E "\.(js|json|html|md)$"
    echo ""
    echo "🚀 Ready to share with your colleagues!"
    echo "   Just send them the $ZIP_NAME file and the installation instructions."
else
    echo "❌ Failed to create zip file"
    exit 1
fi
