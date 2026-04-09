# TestVault — Local Setup Guide

This guide will help you set up and run the TestVault SaaS platform on your local machine.

---

## 📋 Prerequisites

Before starting, ensure you have the following installed:
- **Node.js** (v18 or higher recommended)
- **npm** (v9 or higher)
- **Git**
- **MongoDB Atlas** (Online cluster) or a local MongoDB instance.

---

## 🚀 1. Backend Setup

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the `backend` root and add your configuration (the `MONGODB_URI` has already been updated for you):
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb+srv://... (your atlas link)
   JWT_ACCESS_SECRET=your_secret_here
   JWT_ACCESS_EXPIRATION=1d
   ```

4. **Seed the Database (Optional but recommended):**
   If you want to start with demo data (Admin user, organization, test runs), run:
   ```bash
   node seed.js
   ```
   *The default login will be: `admin@acme.com` / `password123`*

5. **Start the backend server:**
   ```bash
   npm start
   ```
   *The API will be running at `http://localhost:5000/api`*

---

## 🎨 2. Frontend Setup

1. **Navigate to the frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the Angular development server:**
   ```bash
   npm start
   ```
   *The dashboard will be available at `http://localhost:4200`*

---

## 🛠️ Troubleshooting

- **Login Failed (401):** Ensure your backend is running and connected to the correct MongoDB cluster. Make sure you use the email/password from the `seed.js` script.
- **Node Errors:** If you encounter `UnauthorizedAccess` in PowerShell, use `npx` (e.g., `npx ng serve`) or change your script execution policy.
- **MongoDB Connection:** Check if your IP address is whitelisted in the MongoDB Atlas "Network Access" settings.

---

## 📱 Features to Explore
- **Theme Toggle:** Look for the Sun/Moon icon in the top right header.
- **Responsive Layout:** Resize your browser to see the sidebar transform into a mobile drawer.
- **Glassmorphism:** Enjoy the "Aurora Cyber" premium aesthetic in both Dark and Light modes.
