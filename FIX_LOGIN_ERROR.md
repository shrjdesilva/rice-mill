# 🔧 How to Fix the Login Error

## 🔴 Current Issue
**Login Failed** because **MySQL database is not running**.

The backend server tried to connect to MySQL on `localhost:3306` but got `ECONNREFUSED` error.

---

## ✅ Solution: Start MySQL with Docker Compose

### Step 1: Stop the Backend (if running)
```bash
# Press Ctrl+C in the backend terminal, or:
Stop-Process -Name "node" -Force -ErrorAction SilentlyContinue
```

### Step 2: Start MySQL & Redis with Docker
```bash
cd "d:\RICE mill"
docker-compose up -d mysql redis
# This starts:
# - MySQL on localhost:3306
# - Redis on localhost:6379
```

### Step 3: Wait for MySQL to Be Ready
```bash
# Wait 10-15 seconds for MySQL to initialize
# Or check status:
docker-compose ps

# Should show:
# rice_mill_db    mysql:8.0    Up (healthy)
# rice_mill_cache redis:7      Up (healthy)
```

### Step 4: Start the Backend
```bash
cd "d:\RICE mill\backend"
npm start

# Should show:
# [Nest] ##### - 12/12/2026, 9:44:21 AM     LOG [NestFactory] Starting Nest application...
# ...
# [Nest] ##### - 12/12/2026, 9:44:50 AM     LOG Application listening on port 3000 ✅
```

### Step 5: Verify Backend is Running
```bash
# In another terminal:
curl http://localhost:3000/health

# Should return:
# {"status":"ok"}
```

### Step 6: Test Login
1. Go to http://localhost:5173
2. Use credentials:
   - **Email:** `admin@example.com`
   - **Password:** `password`
3. Click Login
4. Should see dashboard if credentials exist in database

---

## 📋 Complete Commands (Copy & Paste)

### Full Setup (all at once):
```bash
# Terminal 1: Start MySQL & Redis
cd "d:\RICE mill"
docker-compose up -d mysql redis
Start-Sleep -Seconds 15

# Terminal 2: Start Backend
cd "d:\RICE mill\backend"
npm start

# Terminal 3: Frontend (already running)
# http://localhost:5173

# Then test login
```

---

## 🐳 Docker Commands Reference

### Start services:
```bash
docker-compose up -d mysql redis
```

### Stop services:
```bash
docker-compose down
```

### View logs:
```bash
docker-compose logs -f mysql
docker-compose logs -f backend
```

### Reset database (WARNING: deletes data):
```bash
docker-compose down -v  # -v removes volumes
docker-compose up -d mysql redis
```

---

## 🔍 Troubleshooting

### "docker: command not found"
- **Solution:** Install Docker Desktop from https://www.docker.com/products/docker-desktop/

### "Port 3306 already in use"
- **Solution:** 
  ```bash
  # Find process using port 3306
  netstat -ano | findstr ":3306"
  # Stop it:
  Stop-Process -Id <PID> -Force
  ```

### "MySQL keeps restarting"
- **Solution:** Check Docker logs:
  ```bash
  docker-compose logs mysql
  ```

### Backend still can't connect
- **Solution:** 
  1. Verify MySQL is healthy: `docker-compose ps`
  2. Try connecting directly: `mysql -h 127.0.0.1 -u rice_mill -p password`
  3. Check .env file has correct credentials

### "Invalid credentials" after login starts
- **Solution:** Database exists but no user data
  1. Check if seed data exists in backend
  2. Run migrations if available
  3. Create test user manually

---

## 📊 Expected Result After Fix

### ✅ What Should Happen:
```
1. MySQL starts and initializes database
2. Redis starts and runs
3. Backend connects to MySQL successfully
4. Backend listens on http://localhost:3000
5. Frontend makes API calls to backend
6. Login works with valid credentials
7. Dashboard loads successfully
8. Can access Mills & Roles pages
```

### ✅ You'll See:
1. Backend logs showing successful connection
2. Login page accepts credentials
3. Toast notification: "Login successful"
4. Redirect to dashboard
5. Can see sidebar with Mills & Roles options

---

## 🎯 Next Steps After Login Works

### 1. Test New Mills Module:
```
1. Click "Mills" in sidebar
2. Click "+ New Mill" button
3. Fill form:
   - Name: "Main Mill"
   - Location: "Factory District"
   - Capacity: 1000
   - Manager: "John Doe"
   - Status: Active
4. Click "Save Mill"
5. Should see success toast and mill in table
```

### 2. Test New Roles Module:
```
1. Click "Roles" in sidebar
2. Click "+ New Role" button
3. Fill form:
   - Name: "Manager"
   - Description: "Mill Manager Role"
   - Type: Custom
   - Permissions: Select some permissions
4. Click "Save Role"
5. Should see success toast and role in table
```

### 3. Test Other CRUD Operations:
```
- Edit: Click pencil icon
- Delete: Click trash icon (requires confirmation)
- Pagination: Add multiple items and navigate pages
```

---

## 📝 Configuration Files

### Backend Environment (.env)
```
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=rice_mill
DB_PASSWORD=password
DB_NAME=rice_mill_erp
DB_SYNCHRONIZE=true
JWT_SECRET=your-secret-key
```

### Database Credentials
- **Host:** localhost
- **Port:** 3306
- **User:** rice_mill
- **Password:** password
- **Database:** rice_mill_erp

---

## ⚠️ Important Notes

### Database Will Be Created Automatically
- When backend starts with `DB_SYNCHRONIZE=true`
- All tables are created from NestJS entities
- No manual SQL needed

### Default Users (if seeded)
- Check backend/src/seeds for user data
- May need to run seed script
- Or create test user manually

### Data Persistence
- With Docker volumes, data survives container restarts
- Delete volumes with `docker-compose down -v` to reset

---

## 🆘 Still Having Issues?

### Quick Checklist:
- [ ] Docker Desktop is installed and running
- [ ] No other process is using port 3306
- [ ] MySQL container is healthy: `docker-compose ps`
- [ ] Backend can connect: Check logs for no ECONNREFUSED
- [ ] Frontend is on http://localhost:5173
- [ ] Try clearing browser cache/cookies
- [ ] Try logging out and logging back in

### Get More Help:
1. Check backend logs: `docker-compose logs -f backend`
2. Check MySQL logs: `docker-compose logs -f mysql`
3. Verify credentials in .env match docker-compose.yml
4. Ensure ports 3000, 3306, 6379 are not in use

---

## 🎉 Success!

Once login works:
1. ✅ Frontend is fully functional
2. ✅ Backend is connected to database
3. ✅ Mills module is ready for testing
4. ✅ Roles module is ready for testing
5. ✅ Phase 3 Sprint 2 is complete and integrated!

**Expected Time:** 5-10 minutes to get everything running

**Next Phase:** Manual testing and bug fixes (if any)
