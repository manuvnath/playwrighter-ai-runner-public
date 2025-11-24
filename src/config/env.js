require('dotenv').config();

const requiredEnvVars = [
    'NOTION_API_KEY',
    'NOTION_DATABASE_ID',
    'GEMINI_API_KEY'
];

const checkEnvVars = () => {
    const missing = requiredEnvVars.filter(key => !process.env[key]);
    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
};

// Only check in non-test environments or when explicitly requested
if (process.env.NODE_ENV !== 'test') {
    try {
        checkEnvVars();
    } catch (error) {
        console.warn(`Warning: ${error.message}. Ensure .env file is set up correctly.`);
    }
}

module.exports = {
    NOTION_API_KEY: process.env.NOTION_API_KEY,
    NOTION_DATABASE_ID: process.env.NOTION_DATABASE_ID,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    // Optional: override model name (use a model you have quota for)
    GEMINI_MODEL: process.env.GEMINI_MODEL,
    GOOGLE_SERVICE_ACCOUNT_KEY_PATH: process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH,
    GOOGLE_DRIVE_FOLDER_ID: process.env.GOOGLE_DRIVE_FOLDER_ID,
    // Optional: number of retry attempts for rate-limited requests
    AI_MAX_RETRIES: process.env.AI_MAX_RETRIES ? parseInt(process.env.AI_MAX_RETRIES, 10) : 3,
    MAX_PLAYWRIGHT_ACTION_ATTEMPTS: process.env.MAX_PLAYWRIGHT_ACTION_ATTEMPTS ? parseInt(process.env.MAX_PLAYWRIGHT_ACTION_ATTEMPTS, 10) : 3,
    // Delay (ms) after the final action to ensure video is flushed/saved
    VIDEO_POST_DELAY_MS: process.env.VIDEO_POST_DELAY_MS ? parseInt(process.env.VIDEO_POST_DELAY_MS, 10) : 1500,
    
    // Cloudflare R2 Configuration
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_PUBLIC_URL: process.env.R2_PUBLIC_URL
};
