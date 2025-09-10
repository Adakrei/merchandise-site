class MerchandiseSite {
    constructor() {
        this.csvUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTrpKqUnEyb1s9fi4PiAHJ3SNVbE3V33jHtl4eMpcUgz6n_yl6OoB2342W3ogfFJdGZPTGzVTvUMVLp/pub?output=csv';
        this.merchandiseGrid = document.getElementById('merchandise-grid');
        this.loading = document.getElementById('loading');
        this.allMerchandises = [];
        this.filteredMerchandises = [];
        this.init();
    }

    async init() {
        try {
            const csvData = await this.fetchCSVData();
            const merchandises = this.parseCSVData(csvData);
            this.allMerchandises = merchandises;
            this.filteredMerchandises = merchandises;
            this.renderMerchandises(merchandises);
            this.setupEventListeners();
        } catch (error) {
            console.error('載入商品資料時發生錯誤:', error);
            this.showError('載入商品資料失敗，請稍後再試。');
        }
    }

    async fetchCSVData() {
        const response = await fetch(this.csvUrl, {
            mode: 'cors'
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return await response.text();
    }

    parseCSVData(csvText) {
        const lines = csvText.trim().split('\n');
        const headers = this.parseCSVLine(lines[0]);
        const merchandises = [];

        for (let i = 1; i < lines.length; i++) {
            const values = this.parseCSVLine(lines[i]);
            if (values.length >= headers.length && values[1]) {
                const merchandise = {};
                headers.forEach((header, index) => {
                    merchandise[header] = values[index] || '';
                });
                
                if (merchandise['Merchandise Title'] && merchandise['Price']) {
                    merchandises.push(merchandise);
                }
            }
        }

        return merchandises;
    }

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            
            if (char === '"') {
                if (inQuotes && line[i + 1] === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }
        
        result.push(current);
        return result;
    }

    renderMerchandises(merchandises) {
        this.loading.style.display = 'none';
        
        if (merchandises.length === 0) {
            this.merchandiseGrid.innerHTML = '<p style="text-align: center; color: #666;">目前沒有商品資料</p>';
            return;
        }

        this.merchandiseGrid.innerHTML = merchandises.map(merchandise => 
            this.createMerchandiseCard(merchandise)
        ).join('');
    }

    createMerchandiseCard(merchandise) {
        const title = merchandise['Merchandise Title'] || '無標題';
        const price = merchandise['Price'] || '0';
        const description = merchandise['Description'] || '無描述';
        const imageUrl = this.extractImageUrl(merchandise['Upload Photos']);
        const timestamp = merchandise['Timestamp'] || '';

        return `
            <div class="merchandise-card">
                <div class="card-image">
                    ${imageUrl ? 
                        `<img src="${imageUrl}" alt="${title}" class="product-image">` : 
                        '<div class="no-image">無圖片</div>'
                    }
                </div>
                <div class="card-content">
                    <h2 class="card-title">${this.escapeHtml(title)}</h2>
                    <div class="card-price">${price}</div>
                    <p class="card-description">${this.escapeHtml(description)}</p>
                    ${timestamp ? `<div class="card-timestamp">上傳時間: ${timestamp}</div>` : ''}
                </div>
            </div>
        `;
    }

    extractImageUrl(driveUrl) {
        if (!driveUrl) {
            return null;
        }
        
        // Handle direct image URLs (non-Google Drive)
        if (driveUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
            return driveUrl;
        }
        
        // Handle Google Drive URLs
        if (!driveUrl.includes('drive.google.com')) {
            return null;
        }
        
        let fileId = null;
        
        // Pattern 1: /d/FILE_ID format
        let match = driveUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
        if (match) {
            fileId = match[1];
        } else {
            // Pattern 2: id=FILE_ID format
            match = driveUrl.match(/[?&]id=([a-zA-Z0-9-_]+)/);
            if (match) {
                fileId = match[1];
            } else {
                // Pattern 3: open?id=FILE_ID format
                match = driveUrl.match(/open\?id=([a-zA-Z0-9-_]+)/);
                if (match) {
                    fileId = match[1];
                } else {
                    // Pattern 4: file/d/FILE_ID format
                    match = driveUrl.match(/file\/d\/([a-zA-Z0-9-_]+)/);
                    if (match) {
                        fileId = match[1];
                    }
                }
            }
        }
        
        if (fileId) {
            // Convert to lh3.googleusercontent.com format for better compatibility
            return `https://lh3.googleusercontent.com/d/${fileId}`;
        }
        
        console.warn('Could not extract file ID from Google Drive URL:', driveUrl);
        return null;
    }

    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    showError(message) {
        this.loading.style.display = 'none';
        this.merchandiseGrid.innerHTML = `
            <div style="text-align: center; color: #e74c3c; padding: 2rem;">
                <h3>錯誤</h3>
                <p>${message}</p>
            </div>
        `;
    }

    setupEventListeners() {
        const searchInput = document.getElementById('searchInput');
        const searchBtn = document.getElementById('searchBtn');
        const priceFilter = document.getElementById('priceFilter');

        searchBtn.addEventListener('click', () => this.applyFilters());
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.applyFilters();
            }
        });
        priceFilter.addEventListener('change', () => this.applyFilters());
    }

    applyFilters() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const priceRange = document.getElementById('priceFilter').value;

        let filtered = this.allMerchandises.filter(merchandise => {
            const title = (merchandise['Merchandise Title'] || '').toLowerCase();
            const description = (merchandise['Description'] || '').toLowerCase();
            const matchesSearch = !searchTerm || title.includes(searchTerm) || description.includes(searchTerm);

            let matchesPrice = true;
            if (priceRange) {
                const price = parseFloat(merchandise['Price'] || '0');
                switch (priceRange) {
                    case '0-100':
                        matchesPrice = price >= 0 && price <= 100;
                        break;
                    case '100-300':
                        matchesPrice = price > 100 && price <= 300;
                        break;
                    case '300-500':
                        matchesPrice = price > 300 && price <= 500;
                        break;
                    case '500+':
                        matchesPrice = price > 500;
                        break;
                }
            }

            return matchesSearch && matchesPrice;
        });

        this.filteredMerchandises = filtered;
        this.renderMerchandises(filtered);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new MerchandiseSite();
});