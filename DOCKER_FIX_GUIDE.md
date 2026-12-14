# Docker Read-Only Filesystem Fix Guide

**Problem**: Docker containers cannot be accessed due to read-only filesystem error  
**Severity**: High (Blocks backend testing)  
**Solution Time**: 2-5 minutes

---

## Quick Fix Steps

### Step 1: Close Docker Desktop Gracefully
```powershell
# Close all PowerShell windows with backend running
# Close any Docker-related applications

# If backend is still running, stop it:
Get-Process node | Stop-Process -Force -ErrorAction SilentlyContinue

# Wait 2-3 seconds
Start-Sleep -Seconds 3
```

### Step 2: Restart Docker Desktop
**Method 1: Using GUI (Easiest)**
1. Click Windows Start Menu
2. Find "Docker Desktop" in Programs
3. Click the "X" to close it completely
4. Wait 5 seconds
5. Click Windows Start Menu again
6. Click "Docker Desktop" to restart it
7. Wait for Docker icon in system tray to show it's running (healthy)

**Method 2: Using PowerShell**
```powershell
# Stop Docker service
Stop-Service -Name "Docker Desktop Service" -Force -ErrorAction SilentlyContinue

# Wait for it to fully stop
Start-Sleep -Seconds 5

# Restart Docker service
Start-Service -Name "Docker Desktop Service" -ErrorAction SilentlyContinue

# Wait for it to start
Start-Sleep -Seconds 10

# Verify Docker is running
docker ps
```

### Step 3: Verify Docker Health
```powershell
# Check all containers
docker ps -a

# Should see this output:
# CONTAINER ID   IMAGE       STATUS
# 1432e8b60adf   mysql:8.0   Up (healthy)      rice_mill_db
# ... other containers ...
```

### Step 4: Verify MySQL Connection
```powershell
# Test port 3306
Test-NetConnection -ComputerName localhost -Port 3306

# Should show: TcpTestSucceeded : True
```

### Step 5: Start Backend Again
```powershell
# Navigate to backend
cd "d:\RICE mill\backend"

# Start dev server
npm run start:dev

# Wait for 30-45 seconds until you see:
# "Nest application successfully started"
# "Listening on port 3000"
```

---

## Verification Checklist

After completing the steps above, verify everything works:

```powershell
# 1. Check Docker Desktop is running
docker ps | Select-String rice_mill_db

# Expected: 
# CONTAINER ID   STATUS              PORTS
# 1432e8b60adf   Up (healthy)        3306/tcp

# 2. Check MySQL is responding
Test-NetConnection localhost -Port 3306

# Expected:
# TcpTestSucceeded : True

# 3. Test MySQL connection with credentials
docker exec rice_mill_db mysql -u rice_mill -ppassword -e "SELECT 1;"

# Expected:
# +---+
# | 1 |
# +---+
# | 1 |
# +---+

# 4. Check backend started successfully
# Look for in terminal:
# "Nest application successfully started"
# "Listening on port 3000"
```

---

## If Issue Persists

### Try Full System Restart
```powershell
# Restart Windows completely
# This will clear all Docker filesystem locks

Restart-Computer -Force
```

### After Restart
1. Wait for Windows to fully boot
2. Docker Desktop should auto-start
3. Wait 30 seconds for Docker to initialize
4. Run: `docker ps` to verify
5. Start backend again

### Alternative: Use Temporary Database

If Docker is still not working, use alternate MySQL instance on port 3307:

```powershell
# 1. Edit backend/.env
notepad "d:\RICE mill\backend\.env"

# 2. Change this line:
# FROM: DB_PORT=3306
# TO:   DB_PORT=3307

# 3. Save file (Ctrl+S)

# 4. Start backend
cd "d:\RICE mill\backend"
npm run start:dev

# 5. This will use singer_mysql instead of rice_mill_db
# Note: May need to verify database schema exists on this instance
```

---

## Expected Behavior Timeline

| Time | What Should Happen |
|------|---|
| T+0 | Docker Desktop closes |
| T+2 | Docker processes fully stopped |
| T+5 | Docker Desktop starts (may show splash screen) |
| T+15 | Docker Desktop is fully initialized |
| T+20 | Containers are starting |
| T+25 | MySQL container should be healthy |
| T+30 | Containers ready for backend |
| T+45 | Backend fully started and listening on port 3000 |

---

## Common Issues & Fixes

### Issue: "read-only file system" error persists after restart
**Fix**: 
- Do a full system restart
- Or check Docker Desktop system requirements

### Issue: Backend starts but can't connect to database
**Fix**:
```powershell
# Check if MySQL container is healthy (not just "Up")
docker ps | Select-String rice_mill_db

# If status shows "Up (unhealthy)" or no MySQL:
docker logs rice_mill_db
```

### Issue: Port 3306 still shows TcpTestSucceeded: False
**Fix**:
- Wait another 30 seconds for MySQL to fully initialize
- Or use port 3307 (singer_mysql) temporarily

### Issue: "Cannot connect to Docker daemon"
**Fix**:
- Docker Desktop is not running
- Click Start Menu and launch "Docker Desktop" application
- Wait 1 minute for Docker to fully start

---

## Testing Backend After Fix

Once backend is running, test it with curl:

```powershell
# Test health endpoint
curl http://localhost:3000

# Expected: Welcome page or health response

# Test login (should fail with invalid credentials)
curl -X POST http://localhost:3000/api/v1/auth/login `
  -H "Content-Type: application/json" `
  -d '{"email":"admin@ricemill.com","password":"Admin@123"}'

# Should return: JWT tokens or error message (not connection error)
```

---

## Timeline for Full Testing

After backend starts successfully:

1. **Backend Verification** (5 mins)
   - Health check
   - Database connection
   - Auth endpoints

2. **Companies CRUD** (10 mins)
   - Create company
   - List companies
   - Update company
   - Delete company

3. **Employees CRUD** (10 mins)
   - Create employee
   - List employees
   - Update employee
   - Delete employee

4. **Frontend Integration** (15 mins)
   - Start frontend: `npm run dev` (from frontend folder)
   - Test Companies page
   - Test Employees page
   - Verify forms, notifications, error handling

**Total Time**: ~45 minutes for complete testing

---

## Success Criteria

✅ Backend is running on port 3000
✅ MySQL connection established
✅ No "read-only" or "ECONNREFUSED" errors
✅ Login endpoint responds correctly
✅ Companies CRUD endpoints working
✅ Employees CRUD endpoints working
✅ Frontend can fetch data from backend
✅ Forms submit successfully
✅ Notifications display correctly

---

## Notes

- Docker Desktop must remain running for backend to work
- If you close Docker Desktop, backend will stop
- Database changes persist even after container stops
- Never delete the `ricemill_mysql_data` volume (contains your database)

---

**Guide Created**: 2026-12-11 23:00 UTC (+5:30 IST)  
**Status**: Ready to execute
