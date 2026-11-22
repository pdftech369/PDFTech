const marketplaceIcons = {
 'amazon-label-cropper': 'amazon.ico',
 'flipkart-label-cropper': 'flipkart.png',
 'meesho-label-cropper': 'meesho.ico'
};

export function marketplaceIcon(toolId) {
 const file = marketplaceIcons[toolId];
 return file ? `<img class="marketplace-icon" src="/marketplace/${file}" width="24" height="24" alt="">` : '';
}

export function toolIcon(tool) {
 return marketplaceIcon(tool.id) || `<i data-lucide="${tool.icon}"></i>`;
}
