Here are the exact steps to get both **GOOGLE_SERVICE_ACCOUNT_KEY_PATH** and **GOOGLE_DRIVE_FOLDER_ID** for your Node.js automation/testing or file upload project.

---

# ✅ **1. GOOGLE_SERVICE_ACCOUNT_KEY_PATH**

This is the **path to your Google Service Account JSON key file**.

### **Steps to create a Service Account key:**

### **(A) Go to Google Cloud Console**

[https://console.cloud.google.com/](https://console.cloud.google.com/)

### **(B) Select or create a project**

Top-left dropdown → Choose a project.

### **(C) Enable Google Drive API**

1. Go to **APIs & Services → Library**
2. Search **“Google Drive API”**
3. Click **Enable**

### **(D) Create a Service Account**

1. Go to
   **APIs & Services → Credentials**
2. Click **+ Create Credentials**
3. Select **Service Account**
4. Enter name → Click **Create**
5. On next screen, click **Continue** (roles optional)
6. Click **Done**

### **(E) Create and download JSON key**

1. Click your Service Account in the list
2. Go to the **Keys** tab
3. Click **Add Key → Create new key → JSON**
4. A file will download, example:

   ```
   my-project-123abc-1234567890.json
   ```

### **(F) Set GOOGLE_SERVICE_ACCOUNT_KEY_PATH**

Move the JSON file into your Node.js project folder (or a secure folder).

Example:

```
/project-root/keys/google-sa.json
```

Then add this to your `.env`:

```
GOOGLE_SERVICE_ACCOUNT_KEY_PATH=./keys/google-sa.json
```

---

# ✅ **2. GOOGLE_DRIVE_FOLDER_ID**

This is the ID of the folder where your app will upload/read files.

### **Steps to get it:**

### **(A) Go to Google Drive**

[https://drive.google.com/](https://drive.google.com/)

### **(B) Create a new folder (or use existing one)**

### **(C) Right-click → Get link**

### **(D) The folder URL looks like:**

```
https://drive.google.com/drive/folders/1a2B3cD4EFghIjKlMnOpQrStUvWxYz
```

### **Folder ID = the long string after /folders/**

Example:

```
GOOGLE_DRIVE_FOLDER_ID=1a2B3cD4EFghIjKlMnOpQrStUvWxYz
```

---

# 🔐 **IMPORTANT STEP — SHARE THE FOLDER WITH THE SERVICE ACCOUNT**

Your service account will have an email like:

```
your-service-account@your-project.iam.gserviceaccount.com
```

Steps:

1. Go to Google Drive
2. Right-click your folder → **Share**
3. Add this service account email
4. Give **Editor** access

---

# 📌 Example `.env` file

```
GOOGLE_SERVICE_ACCOUNT_KEY_PATH=./keys/google-sa.json
GOOGLE_DRIVE_FOLDER_ID=1a2B3cD4EFghIjKlMnOpQrStUvWxYz
```

---

# If you want, I can also give you:

✔ Node.js code for uploading files
✔ Code for reading Google Sheets
✔ Integration with your SaaS / automation tool
✔ How to store test results in Google Drive or Sheets

Just tell me!
