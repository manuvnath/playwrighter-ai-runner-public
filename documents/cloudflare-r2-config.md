

## 1. **R2_BUCKET_NAME**
- Go to your Cloudflare dashboard
- Navigate to **R2** from the left sidebar
- Click on your bucket or create a new one
- The bucket name is displayed at the top

## 2. **R2_ACCOUNT_ID**
- In your Cloudflare dashboard, look at the URL when you're in the R2 section
- It will be something like: `dash.cloudflare.com/{ACCOUNT_ID}/r2`
- Or find it in the right sidebar under "Account ID" on most Cloudflare pages

## 3. **R2_ACCESS_KEY_ID & R2_SECRET_ACCESS_KEY**
- Go to **R2** in your Cloudflare dashboard
- Click on **Manage R2 API Tokens** (usually in the right sidebar or top-right)
- Click **Create API Token**
- Give it a name and set permissions:
  - **Admin Read & Write** (for full access) or
  - **Object Read & Write** (for limited access)
- Optionally, you can limit it to specific buckets
- Click **Create API Token**
- You'll see both the **Access Key ID** and **Secret Access Key** - **save these immediately** as the secret won't be shown again

## 4. **R2_PUBLIC_URL** (Optional)
This is only needed if you want public access to your files.

**Option A: Use Cloudflare's default R2.dev domain**
- Go to your bucket settings
- Under **Public Access**, click **Allow Access**
- You'll get a URL like: `https://pub-xxxxx.r2.dev`

**Option B: Use a custom domain**
- Go to your bucket settings
- Click **Connect Domain**
- Add a custom domain you own (must be on Cloudflare)
- Follow the setup instructions
- Your URL will be: `https://your-custom-domain.com`

**Important notes:**
- Store the secret access key securely - you won't be able to see it again
- Keep these credentials in a `.env` file and never commit them to version control
- Add `.env` to your `.gitignore` file