# PayrollOS

**By [CRAMS Creative](https://www.cramscreative.com)**

A payroll management app — employees, payslips, attendance, tax compliance, and reports.

---

## How to Install (Step by Step)

You need 3 things installed on your computer first:

### Step 1: Install Node.js (the engine that runs the app)

1. Go to **https://nodejs.org**
2. Click the big green button that says **"LTS"** (the stable version)
3. Run the file you downloaded — click "Next" through the installer
4. **Restart your computer** (important!)

### Step 2: Install PostgreSQL (the database that stores your data)

1. Go to **https://www.postgresql.org/download/**
2. Download for your system (Windows/Mac/Linux)
3. Run the installer — **remember the password you set** (type: `postgres` to keep it simple)
4. When it asks for a port, leave it as **5432** (the default)
5. **Restart your computer** after installing

### Step 3: Install Redis (optional — only needed for background jobs)

If you skip this, the app still works — just background tasks won't run.

**Easiest way** (Docker):
1. Install **Docker Desktop** from https://docker.com/products/docker-desktop
2. Open Docker Desktop
3. Open a terminal and type:
   ```bash
   docker run -d --name redis -p 6379:6379 redis:7
   ```

### Step 4: Set up the app

1. **Open a terminal**:
   - **Windows**: Press `Windows + R`, type `cmd`, press Enter
   - **Mac**: Open "Terminal" from Applications > Utilities
   - **Linux**: Press `Ctrl + Alt + T`

2. **Navigate to the PayrollOS folder** (where you unzipped the download):
   ```bash
   cd "path/to/PayrollOS"
   ```
   > **Tip**: On Windows, you can type `cd ` (with a space), then drag the PayrollOS folder into the terminal window.

3. **Run the setup**:
   ```bash
   node setup
   ```

4. **Wait** — you'll see checkmarks appearing as each step completes. This takes 1-2 minutes.

5. **Start the app**:
   ```bash
   cd apps/web && pnpm start
   ```

6. **Open your browser** and go to: **http://localhost:3000**

7. **Log in**:
   - Email: `admin@demo.com`
   - Password: `Admin123!`

**You're done!** The app is running on your computer.

---

## Troubleshooting

### "node is not recognized" or "command not found: node"
→ You didn't install Node.js, or you didn't restart your computer. Install from https://nodejs.org and restart.

### "pnpm is not recognized"
→ The setup script tries to install pnpm automatically. If it fails, run:
```bash
npm install -g pnpm
```

### "Cannot connect to PostgreSQL" or "connection refused"
→ PostgreSQL isn't running. Try this:
   - **Windows**: Search for "pgAdmin" in the Start menu and open it. If it opens, PostgreSQL is running.
   - **Mac**: Open "Terminal" and type `brew services start postgresql@16`
   - **Docker** (easiest): Install Docker Desktop, then run:
     ```bash
     docker run -d --name pg -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:16
     ```

### "Permission denied" or "EACCES"
→ You need administrator rights. On Mac/Linux, type `sudo node setup` and enter your password.

### Still stuck?
→ Contact us at **www.cramscreative.com** with a screenshot of the error.

---

## What's Included

- **Demo employees** with salary data
- **Demo payroll runs** with payslips
- **Demo attendance** records
- **Demo compliance** configurations

All demo data is pre-loaded so you can explore the app immediately.

---

## How to Update

1. Re-download the latest version from your purchase link
2. Replace the old files with the new ones
3. Run `node setup` again
4. Run `cd apps/web && pnpm start`

Your data is saved in PostgreSQL and won't be lost during updates.

---

## Commands Reference

| What you want to do | Type this |
|---------------------|-----------|
| Start the app | `cd apps/web && pnpm start` |
| Start in dev mode (auto-reload) | `pnpm dev` |
| Reset demo data | `pnpm db:reset` |
| Browse the database | `pnpm db:studio` |

---

## License

Extended Commercial License. See `LICENSE` for terms.

---

PayrollOS is a product of [CRAMS Creative](https://www.cramscreative.com).
