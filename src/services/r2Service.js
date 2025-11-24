const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { 
    R2_BUCKET_NAME, 
    R2_ACCOUNT_ID, 
    R2_ACCESS_KEY_ID, 
    R2_SECRET_ACCESS_KEY, 
    R2_PUBLIC_URL 
} = require('../config/env');

class R2Service {
    constructor() {
        if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
            console.warn('Warning: Cloudflare R2 credentials are missing. Uploads will fail.');
        }

        this.s3Client = new S3Client({
            region: 'auto',
            endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
            credentials: {
                accessKeyId: R2_ACCESS_KEY_ID,
                secretAccessKey: R2_SECRET_ACCESS_KEY
            }
        });
        
        this.bucketName = R2_BUCKET_NAME;
        this.publicUrl = R2_PUBLIC_URL;
    }

    async uploadFile(filePath, type = 'file') {
        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }

        const fileName = path.basename(filePath);
        const fileContent = fs.readFileSync(filePath);
        
        // Determine content type
        let contentType = 'application/octet-stream';
        if (type === 'video' || fileName.endsWith('.mp4')) {
            contentType = 'video/mp4';
        } else if (type === 'screenshot' || fileName.endsWith('.png')) {
            contentType = 'image/png';
        }

        // Create a unique key for the file to avoid collisions
        const key = `${type}s/${Date.now()}-${fileName}`;

        try {
            const command = new PutObjectCommand({
                Bucket: this.bucketName,
                Key: key,
                Body: fileContent,
                ContentType: contentType,
                // ACL: 'public-read' // R2 doesn't support ACLs the same way, usually handled by bucket settings or worker
            });

            await this.s3Client.send(command);

            // Construct public URL
            // If R2_PUBLIC_URL is set (e.g. a custom domain or worker), use it.
            // Otherwise, we might need to rely on the bucket being public or signed URLs (not implemented here for simplicity, assuming public bucket access or worker).
            if (this.publicUrl) {
                // Ensure publicUrl doesn't have trailing slash and key doesn't have leading slash double up
                const baseUrl = this.publicUrl.replace(/\/$/, '');
                return `${baseUrl}/${key}`;
            } else {
                // Fallback or just return the key if no public URL configured
                return key;
            }
        } catch (error) {
            console.error('Failed to upload to R2:', error);
            throw new Error(`Failed to upload to R2: ${error.message}`);
        }
    }
}

module.exports = new R2Service();
