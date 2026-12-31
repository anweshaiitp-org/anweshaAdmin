# Anwesha Admin Portal

Admin dashboard for **Anwesha 2027**, built with **Next.js 16**, **TypeScript**, **Tailwind CSS**, and **NextAuth.js**.

The frontend communicates only with its own API routes. Those routes securely forward requests to the backend, keeping backend endpoints hidden from the browser.

---

# Prerequisites

Install:

* Node.js 20+
* npm

---

# Clone the Repository

```bash
git clone https://github.com/anweshaiitp-org/anwesha-admin.git

cd anwesha-admin
```

---

# Install Dependencies

```bash
npm install
```

---

# Environment Variables

Create a file named

```text
.env
```

Add the following variables:

```env
# Backend API Gateway URL
BACKEND_URL=https://your-backend.example.com/prod

# NextAuth Secret
NEXTAUTH_SECRET=your-super-secret-key

# Frontend URL
NEXTAUTH_URL=http://localhost:3000

# Contact messages: the spreadsheet, and the script inside it (set up as described in docs/contact-sheet.gs)
CONTACT_SHEET_URL=https://docs.google.com/spreadsheets/d/your-sheet/edit
CONTACT_SHEET_SCRIPT_URL=https://script.google.com/macros/s/your-script/exec
CONTACT_SHEET_KEY=a-long-random-text
```

> **BACKEND_URL** should point to your deployed backend API Gateway.

---

# Start the Development Server

```bash
npm run dev
```

The application will be available at

```
http://localhost:3000
```

---

# Authentication

Authentication is handled using **NextAuth Credentials Provider**.

Login requests follow this flow:

```
Browser
      │
      ▼
NextAuth on the server (auth.ts)
      │
      ▼
Anwesha Backend API
      │
      ▼
JWT Token
      │
      ▼
NextAuth Session
```

The backend URL is never exposed to the browser.

---

# Project Structure

```
app/
├── admin/
├── api/
│   ├── admin/
│   └── auth/
├── login/

components/
├── ui/      shared building blocks and styles
├── shell/   menu, top bar, page access
└── ...      one folder per section

hooks/       useUrlState, useKeptState: pages come back as they were left

lib/         calls to the API, access rules (access.ts)

context/

types/

auth.ts

proxy.ts
```

---

# Available Scripts

Run development server

```bash
npm run dev
```

Create production build

```bash
npm run build
```

Start production server

```bash
npm start
```

Run linter

```bash
npm run lint
```

---

# Login

Sign in with a staff account from the backend. New staff get theirs by invitation (People, Invite).

---

# Tech Stack

* Next.js 16
* React 19
* TypeScript
* Tailwind CSS
* NextAuth.js
* React Hot Toast
* React Icons
