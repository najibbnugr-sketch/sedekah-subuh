const API = {
    url: localStorage.getItem('gas_api_url') || '',
    spreadsheetUrl: localStorage.getItem('gas_spreadsheet_url') || '',
    
    setURL(newUrl, newSpreadsheetUrl) {
        this.url = newUrl;
        this.spreadsheetUrl = newSpreadsheetUrl;
        localStorage.setItem('gas_api_url', newUrl);
        localStorage.setItem('gas_spreadsheet_url', newSpreadsheetUrl);
    },

    async fetchSheet(sheetName) {
        if (!this.url) throw new Error("API URL belum diset");
        try {
            const urlObj = new URL(this.url);
            urlObj.searchParams.set('sheet', sheetName);
            if (this.spreadsheetUrl) {
                urlObj.searchParams.set('spreadsheetUrl', this.spreadsheetUrl);
            }
            const response = await fetch(urlObj.toString());
            const result = await response.json();
            if (result.error) throw new Error(result.error);
            return result.data || [];
        } catch (error) {
            console.error(`Error fetching ${sheetName}:`, error);
            throw error;
        }
    },

    async mutate(action, sheetName, data = null, id = null) {
        if (!this.url) throw new Error("API URL belum diset");
        
        const payload = {
            action: action,
            sheet: sheetName,
            data: data,
            id: id,
            spreadsheetUrl: this.spreadsheetUrl
        };

        try {
            // Mengirim sebagai text/plain untuk menghindari CORS preflight issues
            const response = await fetch(this.url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8'
                },
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            if (result.error) throw new Error(result.error);
            return result;
        } catch (error) {
            console.error(`Error mutating ${sheetName}:`, error);
            throw error;
        }
    },

    // Shortcuts
    async getDonatur() { return this.fetchSheet('Donatur'); },
    async getTransaksi() { return this.fetchSheet('Transaksi Masuk'); },
    async getSedekah() { return this.fetchSheet('Sedekah Harian'); },
    async getRingkasanSaldo() { return this.fetchSheet('Ringkasan Saldo'); },
    
    async createDonatur(data) { return this.mutate('create', 'Donatur', data); },
    async updateDonatur(id, data) { return this.mutate('update', 'Donatur', data, id); },
    async deleteDonatur(id) { return this.mutate('delete', 'Donatur', null, id); },
    
    async createTransaksi(data) { return this.mutate('create', 'Transaksi Masuk', data); },
    async updateTransaksi(id, data) { return this.mutate('update', 'Transaksi Masuk', data, id); },
    async deleteTransaksi(id) { return this.mutate('delete', 'Transaksi Masuk', null, id); },
    
    async createSedekah(data) { return this.mutate('create', 'Sedekah Harian', data); },
    async updateSedekah(id, data) { return this.mutate('update', 'Sedekah Harian', data, id); },
    async deleteSedekah(id) { return this.mutate('delete', 'Sedekah Harian', null, id); }
};
