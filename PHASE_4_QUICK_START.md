# 🚀 Phase 4 - Quick Start Guide

## ⚡ Current Status

```
✅ Frontend: Running on http://localhost:5173
❌ Backend: NOT running (port 3000)
❌ MySQL: NOT running (port 3306)
```

**Blocking Issue:** Cannot implement Phase 4 until database is running.

---

## 🎯 Immediate Action: Start MySQL (Choose ONE option)

### ✅ OPTION 1: Docker Compose (RECOMMENDED - 2 minutes)

**Prerequisites:** Docker Desktop installed and running

**Steps:**

1. **Open terminal in project root:**
```bash
cd "d:\RICE mill"
```

2. **Start Docker containers:**
```bash
docker-compose up -d
```

3. **Verify MySQL is running:**
```bash
docker-compose logs mysql
```

Should see:
```
mysql_1  | [System] [MY-013169] [Server] /usr/sbin/mysql -u root ready for connections.
```

4. **Test connection:**
```bash
docker exec -it rice_mill_mysql mysql -u root -pricemiller123 -e "SELECT 1"
```

Should output:
```
+---+
| 1 |
+---+
| 1 |
+---+
```

5. **Backend should auto-connect:**
- Watch backend logs at: `D:\RICE mill\backend\dist\main.js`
- Or check: http://localhost:3000/api/health

---

### OPTION 2: Local MySQL Installation (15 minutes)

**Steps:**

1. **Download MySQL 8:**
   - https://dev.mysql.com/downloads/mysql/8.0.html
   - Choose Windows (x86, 64-bit) MSI installer

2. **Install:**
   - Run installer
   - Configuration Type: Development Machine
   - Port: 3306
   - Root password: `ricemiller123`
   - Service name: `MySQL80`

3. **Start service:**
```powershell
net start MySQL80
```

4. **Create database:**
```bash
mysql -u root -pricemiller123 -e "CREATE DATABASE rice_mill_erp;"
```

5. **Backend will auto-connect and sync TypeORM entities**

---

### OPTION 3: Docker Desktop Restart (5 minutes)

If you get "Docker daemon not responding":

**Windows:**
```
1. Open Settings
2. Go to: Apps → Apps & features → Find "Docker Desktop"
3. Click → Repair
4. Restart computer if needed
5. Run: docker-compose up -d
```

---

## ✅ Verification Checklist

After starting database:

```bash
# 1. Check MySQL is accepting connections
docker exec rice_mill_mysql mysql -u root -pricemiller123 -e "SHOW DATABASES;"

# 2. Restart backend
cd d:\RICE mill\backend
npm start
# Watch for: "[TypeORM] Database connection established"

# 3. Check backend health
curl http://localhost:3000/api/health

# 4. Try login
# Open http://localhost:5173
# Try: admin@example.com / password
```

---

## 📋 What Happens After Database Starts

1. **TypeORM Auto-Sync** (dev mode)
   - Existing entities: Company, Employee, User, Role, Permission, etc.
   - Automatically create tables if they don't exist
   - **NO data loss** (auto-sync only adds missing tables/columns)

2. **Backend Connects**
   - Listening on http://localhost:3000
   - API endpoints available

3. **Frontend Can Call Backend**
   - Login works
   - Sidebar shows all modules
   - Companies, Employees, Mills, Roles fully functional

4. **Phase 4 Ready**
   - Create new entities: PaddyLot, ProductionBatch, StockMovement, etc.
   - Implement endpoints and pages
   - Full CRUD for inventory & production

---

## 🐛 Troubleshooting

### "Port 3306 already in use"
```powershell
# Find process using port 3306
netstat -ano | findstr :3306

# Kill the process (replace XXXX with PID)
taskkill /PID XXXX /F

# Then start Docker containers again
docker-compose up -d
```

### "Cannot connect to Docker daemon"
```
1. Close Docker Desktop completely
2. Reopen Docker Desktop
3. Wait 30 seconds for daemon to start
4. Run: docker-compose up -d
```

### "MySQL authentication failed"
Check `.env` file has correct credentials:
```
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=ricemiller123
DB_DATABASE=rice_mill_erp
```

### Backend connects but login still fails
Wait 10-15 seconds - MySQL might still be initializing tables. Check:
```
docker logs rice_mill_mysql | tail -20
```

---

## 🎯 Next Steps (Once Database is Running)

1. ✅ Verify login works
2. ✅ Verify existing modules load (Companies, Employees, Mills, Roles)
3. 🚀 **Begin Phase 4 Implementation**
   - Create database entities
   - Implement API endpoints
   - Build React pages and components
   - Integrate stores
   - Test ownership separation and reconciliation

---

## ⏱️ Time Estimate

| Task | Time |
|------|------|
| Start Database | 2-15 min |
| Verify Backend Connects | 2 min |
| Create Phase 4 Entities | 2 hours |
| Implement Controllers & Services | 4 hours |
| Implement Frontend Pages | 5 hours |
| Integration Testing | 2 hours |
| **TOTAL FOR PHASE 4** | **~16 hours** |

---

## 💡 Pro Tips

1. **Keep one terminal watching backend logs:**
```bash
cd d:\RICE mill\backend
npm start
# Watch for errors/connections in real-time
```

2. **Keep one terminal watching frontend dev server:**
```bash
cd d:\RICE mill\frontend
npm run dev
# Already running on http://localhost:5173 with HMR
```

3. **Use MySQL Workbench** (optional, for visual database inspection):
   - Download: https://dev.mysql.com/downloads/workbench/
   - Connect: localhost:3306, user: root, password: ricemiller123
   - Inspect tables as Phase 4 entities are created

---

## 🎓 Learning Resources

- **TypeORM Entities:** https://typeorm.io/entities
- **NestJS Database:** https://docs.nestjs.com/techniques/database
- **React Zustand:** https://github.com/pmndrs/zustand
- **Stock Ledger Pattern:** https://en.wikipedia.org/wiki/Double-entry_bookkeeping

---

**Ready? Start database and we'll proceed with Phase 4 implementation!**
