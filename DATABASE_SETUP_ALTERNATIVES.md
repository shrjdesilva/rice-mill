# Database Setup Alternatives

**Status:** Docker daemon not responding, MySQL service not installed

---

## Diagnosis

```
✅ Docker installed (version 29.7.2)
❌ Docker daemon not running
❌ MySQL service not installed
❌ Docker Desktop may not be running
```

---

## Option 1: Restart Docker Desktop (Recommended)

If Docker Desktop is installed on your system:

1. **Close Docker Desktop** if running (System Tray → Docker → Quit)
2. **Reopen Docker Desktop** from Start Menu
3. Wait for it to fully initialize (usually 30-60 seconds)
4. Run these commands:

```bash
cd "d:\RICE mill"
docker-compose up -d mysql redis
```

---

## Option 2: Install MySQL Locally (Without Docker)

If you prefer not to use Docker:

### Step 1: Download MySQL Community Server
- Go to https://dev.mysql.com/downloads/mysql/
- Download **MySQL Community Server 8.0** (Windows)
- Choose **MySQL Installer MSI**

### Step 2: Run Installer
1. Run `mysql-installer-community-8.0.x-winx64.msi`
2. Choose **Developer Default** or **Server only**
3. Install MySQL Server as Windows service (name: `MySQL80`)
4. Configure MySQL:
   - **Config Type:** Development Computer
   - **MySQL Port:** 3306
   - **MySQL root password:** Set a password (or leave default)
   - **MySQL Service Name:** MySQL80

### Step 3: Verify Installation
```bash
mysql --version
```

Should show: `mysql  Ver 8.0.x for Win64 on x86_64`

### Step 4: Start MySQL Service
```powershell
# Check status
Get-Service MySQL80

# Start if stopped
Start-Service MySQL80
```

### Step 5: Create Database and User
```bash
mysql -u root -p
```

Then run these SQL commands:
```sql
CREATE DATABASE rice_mill;
CREATE USER 'rice_mill'@'localhost' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON rice_mill.* TO 'rice_mill'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### Step 6: Test Connection
```bash
mysql -h localhost -u rice_mill -ppassword rice_mill
```

Should connect successfully.

---

## Option 3: Use Docker but Fix the Daemon

If you want to use Docker but it's not responding:

### Step 1: Check Docker Desktop
```powershell
# Check if Docker Desktop process is running
Get-Process | Where-Object {$_.Name -like "*docker*"}
```

### Step 2: Restart Docker Service
```powershell
# Stop Docker
Stop-Service Docker -ErrorAction SilentlyContinue

# Wait 5 seconds
Start-Sleep -Seconds 5

# Start Docker
Start-Service Docker -ErrorAction SilentlyContinue

# Verify
docker ps
```

### Step 3: Try Docker Compose Again
```bash
cd "d:\RICE mill"
docker-compose up -d mysql redis
```

---

## Option 4: Use Pre-built Database (If Available)

If you have a MySQL database backup:

1. Restore from backup file
2. Configure connection string in backend
3. Skip database initialization

---

## Recommended Action

**Choose ONE of these:**

### For Quick Testing (Option 1):
✅ **Easiest** - Just restart Docker Desktop  
⏱️ **Time:** 2-3 minutes  
🎯 **What to do:**
1. Find Docker Desktop in system tray
2. Right-click → Quit
3. Wait 10 seconds
4. Launch Docker Desktop again from Start Menu
5. Wait until it shows "Docker is running"
6. Run docker-compose up command

### For Permanent Setup (Option 2):
✅ **More reliable** - Install MySQL locally  
⏱️ **Time:** 10-15 minutes  
🎯 **What to do:**
1. Download MySQL installer
2. Run installer (follow steps above)
3. Create database and user
4. Start backend

### For Docker Power Users (Option 3):
✅ **Keeps Docker** - Fix daemon  
⏱️ **Time:** 5 minutes  
🎯 **What to do:**
1. Run PowerShell commands to restart Docker
2. Verify with `docker ps`
3. Run docker-compose up

---

## Configuration Summary

### If Using Option 1 or 3 (Docker):
```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=rice_mill
MYSQL_PASSWORD=password
MYSQL_DATABASE=rice_mill
```

### If Using Option 2 (Local MySQL):
```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=rice_mill
MYSQL_PASSWORD=password
MYSQL_DATABASE=rice_mill
```

Both configurations are identical - the only difference is how MySQL is installed.

---

## Verification Commands

After completing any option, verify with:

```bash
# Test MySQL connection
mysql -h localhost -u rice_mill -ppassword rice_mill -e "SELECT 1;"

# Should output:
# +---+
# | 1 |
# +---+
# | 1 |
# +---+
```

---

## Then Start Backend

Once database is ready:

```bash
cd "d:\RICE mill\backend"
npm start
```

You should see:
```
[Nest] 12345  - 12/12/2026, 10:00:00 AM     LOG [BootstrapModule] NestApplication successfully started +2ms
[Nest] 12345  - 12/12/2026, 10:00:00 AM     LOG Server running on port 3000
```

---

## Test Login

1. Open http://localhost:5173
2. Try default credentials:
   - Email: `admin@example.com`
   - Password: `password`

If login succeeds, the system is ready! ✅

---

## Troubleshooting

### "Cannot connect to daemon"
- Docker Desktop isn't running
- **Fix:** Restart Docker Desktop

### "mysql: command not found"
- MySQL isn't installed or not in PATH
- **Fix:** Install MySQL or add to PATH

### "Authentication failed for user 'rice_mill'"
- Database user doesn't exist or wrong password
- **Fix:** Create user with commands above

### "Connection refused"
- MySQL service isn't running
- **Fix:** Start MySQL service (Option 2 step 4)

---

## Summary Table

| Option | Setup Time | Difficulty | Reliability | Recommendation |
|--------|-----------|-----------|-------------|-----------------|
| 1. Restart Docker | 2 min | Easy | ✅ High | First try this |
| 2. Install MySQL | 15 min | Medium | ✅ Very High | Best long-term |
| 3. Fix Docker Daemon | 5 min | Medium | ✅ High | Alternative |
| 4. Use Backup | Varies | Easy | ✅ High | If available |

**🎯 Recommendation: Try Option 1 first (just restart Docker Desktop)**

---

**Choose your path above and let me know which one you'd like to proceed with!**
