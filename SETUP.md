# Setup Guide — WeJAG Startup Account & Expense Management

This guide walks you through setting up the Google Sheets database, Google Drive receipt storage, Google Apps Script backend, and Vercel frontend deployment.

---

## 1. Create the Google Sheet & Google Drive Folder

1. Go to [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet (e.g., **WeJAG Startup Ledger**).
2. Copy the **Spreadsheet ID** from the URL:
   ```text
   https://docs.google.com/spreadsheets/d/<YOUR_SHEET_ID>/edit
   ```
3. Go to [Google Drive](https://drive.google.com) and create a new folder (e.g., **WeJAG Receipts & Proofs**).
4. Open the folder and copy the **Folder ID** from the URL:
   ```text
   https://drive.google.com/drive/folders/<YOUR_DRIVE_FOLDER_ID>
   ```

---

## 2. Configure Google Apps Script & Run `setupSheets()`

1. From your Google Sheet, click **Extensions → Apps Script** (or go to [script.google.com](https://script.google.com) and create a new project).
2. Replace the default `Code.gs` contents with the entire code from `backend/Code.gs`.
3. Click **Save** (`Ctrl+S` / `Cmd+S`).
4. In the left sidebar, click **Project Settings** (gear icon) → scroll down to **Script Properties** → click **Add script property** and add these 2 required properties:
   - `SHEET_ID` — Your Google Spreadsheet ID from Step 1
   - `DRIVE_FOLDER_ID` — Your Google Drive Folder ID from Step 1
5. Switch back to the **Editor** (`</>` icon), select `setupSheets` in the function dropdown at the top, and click **Run**.
6. Approve the Google permissions prompt when asked (Spreadsheet + Drive access).
7. Verify in your Google Sheet that the 4 tabs (`Users`, `Members`, `Transactions`, `Settlements`) were created with formatted headers and default rows:
   - In the `Users` tab (`Username | Password | Role`), change the default seeded credentials (`admin / admin123`, `founder2 / view123`, `founder3 / view123`) to your team's actual usernames, passwords, and roles (`Admin` or `Viewer`).
   - In the `Members` tab (`MemberID | Name | Role`), update `Founder 1`, `Founder 2`, `Founder 3` to your actual co-founder names (keep `MemberID` as `M1`, `M2`, `M3`).

---

## 3. Deploy Google Apps Script as a Web App

1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Configure:
   - **Description:** `WeJAG Ledger API v1`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy** and copy the **Web app URL** (ends with `/exec`).

> **Note:** Whenever you edit `Code.gs` later, you must create a **New deployment** (or manage deployments → edit → **New version**) for changes to take effect.

---

## 4. Run Locally (Optional)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the dev server in **Mock Mode** (no `.env` needed; uses `admin123` and `view123` demo passcodes):
   ```bash
   npm run dev
   ```
3. To test against your live Apps Script backend locally, create a `.env` file:
   ```env
   VITE_API_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
   ```

---

## 5. Deploy the React App on Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Go to [Vercel](https://vercel.com) → **Add New → Project** and import your repository.
3. Verify build settings (auto-detected for Vite):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Under **Environment Variables**, add:
   - **Name:** `VITE_API_URL`
   - **Value:** Your Google Apps Script Web App URL (`/exec`)
5. Click **Deploy**. Your startup account & expense dashboard is now live!
