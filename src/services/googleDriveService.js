const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const { GOOGLE_DRIVE_FOLDER_ID, GOOGLE_SERVICE_ACCOUNT_KEY_PATH } = require('../config/env');

class GoogleDriveService {
    constructor() {
        // Load service account credentials
        let keyPath = GOOGLE_SERVICE_ACCOUNT_KEY_PATH;
        if (!path.isAbsolute(keyPath)) {
            keyPath = path.resolve(process.cwd(), keyPath);
        }
        if (!fs.existsSync(keyPath)) {
            throw new Error('Google service account key file not found: ' + keyPath);
        }
        const credentials = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
        
        this.auth = new google.auth.GoogleAuth({
            credentials,
            scopes: ['https://www.googleapis.com/auth/drive.file']
        });

        this.drive = google.drive({ version: 'v3', auth: this.auth });
        this.folderId = GOOGLE_DRIVE_FOLDER_ID;
    }

    async uploadFile(filePath, type = 'file') {
        const fileName = path.basename(filePath);
        const mimeType = type === 'video' ? 'video/mp4' : (type === 'screenshot' ? 'image/png' : 'application/octet-stream');
        
        const requestBody = {
            name: fileName,
            parents: this.folderId ? [this.folderId] : undefined // Ensure folderId is set
        };
        
        const media = {
            mimeType,
            body: fs.createReadStream(filePath) // Ensure the file exists
        };
        
        try {
            const res = await this.drive.files.create({
                requestBody,
                media,
                fields: 'id,webViewLink,webContentLink',
                supportsAllDrives: true
            });
            const file = res.data;
            
            // Make file public
            await this.drive.permissions.create({
                fileId: file.id,
                requestBody: { role: 'reader', type: 'anyone' }
            });
            
            return file.webViewLink || file.webContentLink;
        } catch (error) {
            console.error('Failed to upload file:', error);
            throw new Error('Failed to upload file to Google Drive: ' + error.message);
        }
    }
}

module.exports = new GoogleDriveService();
