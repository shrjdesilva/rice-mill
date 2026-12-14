# Quick Start: Backend Testing After Docker Restart

**Goal**: Complete backend testing in 50 minutes  
**Status**: Ready to execute (waiting for Docker restart)

---

## 🚀 5-Minute Quick Fix

### Copy-Paste These Steps

```powershell
# Step 1: Close Docker Desktop
# - Use Windows Start Menu
# - Find "Docker Desktop"
# - Click X to close it
# - Wait 5 seconds

# Step 2: Restart Docker Desktop
# - Windows Start Menu
# - Click "Docker Desktop"
# - Wait 30 seconds for startup

# Step 3: Verify in PowerShell
docker ps | Select-String rice_mill_db
# Should show: "Up (healthy)"

Test-NetConnection localhost -Port 3306
# Should show: TcpTestSucceeded : True

# Step 4: Start Backend
cd "d:\RICE mill\backend"
npm run start:dev

# Wait for:
# "Nest application successfully started"
# "Listening on port 3000"
```

---

## ✅ Verification Checklist

After backend starts, verify these in order:

### 1. Health Check (1 min)
```powershell
# Check backend is responding
curl http://localhost:3000

# Should return: 200 OK response
```

### 2. Database Connection (1 min)
```powershell
# Verify MySQL is working
docker exec rice_mill_db mysql -u rice_mill -ppassword -e "SELECT 1;"

# Should return: 
# +---+
# | 1 |
# +---+
# | 1 |
# +---+
```

### 3. Auth Endpoint (2 mins)
```powershell
# Test login endpoint
$body = @{
    email = "admin@ricemill.com"
    password = "Admin@123"
} | ConvertTo-Json

curl -X POST http://localhost:3000/api/v1/auth/login `
  -H "Content-Type: application/json" `
  -d $body

# Should return: JWT token or valid error
# NOT: Connection refused error
```

---

## 🧪 Testing Workflow (30 mins)

### Phase 1: Companies CRUD (10 mins)

```powershell
# 1. LIST companies
curl http://localhost:3000/api/v1/companies

# 2. CREATE company
$company = @{
    name = "Test Company"
    registrationNumber = "REG123"
    address = "123 Main St"
} | ConvertTo-Json

curl -X POST http://localhost:3000/api/v1/companies `
  -H "Content-Type: application/json" `
  -d $company

# Should return: Company object with ID

# 3. UPDATE company (replace ID with response)
$companyId = "1"  # From create response
$updateData = @{
    name = "Updated Company"
} | ConvertTo-Json

curl -X PUT "http://localhost:3000/api/v1/companies/$companyId" `
  -H "Content-Type: application/json" `
  -d $updateData

# 4. DELETE company
curl -X DELETE "http://localhost:3000/api/v1/companies/$companyId"
```

### Phase 2: Employees CRUD (10 mins)

```powershell
# Same pattern as Companies:
# GET http://localhost:3000/api/v1/employees
# POST http://localhost:3000/api/v1/employees (create)
# PUT http://localhost:3000/api/v1/employees/:id (update)
# DELETE http://localhost:3000/api/v1/employees/:id (delete)

# Example: List employees
curl http://localhost:3000/api/v1/employees
```

### Phase 3: Frontend Integration (10 mins)

```powershell
# Terminal 1: Keep backend running
# (from previous steps)

# Terminal 2: Start frontend
cd "d:\RICE mill\frontend"
npm run dev

# Open browser to: http://localhost:5173

# Test in browser:
# 1. Navigate to Companies page
# 2. Click "Create Company" button
# 3. Fill form and submit
# 4. Verify data appears in table
# 5. Test Edit button
# 6. Test Delete button
# 7. Verify toast notifications appear

# Repeat for Employees page
```

---

## 📊 Expected Results

### ✅ Successful Response
```json
{
  "id": 1,
  "name": "Test Company",
  "registrationNumber": "REG123",
  "address": "123 Main St",
  "createdAt": "2026-12-11T23:00:00.000Z"
}
```

### ❌ Error Response
```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

### ❌ Connection Error (This means Docker didn't start)
```
curl: (7) Failed to connect to localhost port 3000: Connection refused
```
→ **Fix**: Restart Docker again following the steps above

---

## 🎯 Success Criteria

| Task | Status | Evidence |
|------|--------|----------|
| Backend starts | ✅ | "Nest application successfully started" in terminal |
| MySQL responds | ✅ | `docker exec` returns no error |
| Companies CRUD works | ✅ | POST, PUT, DELETE return 200 OK |
| Employees CRUD works | ✅ | POST, PUT, DELETE return 200 OK |
| Frontend loads | ✅ | Browser shows Companies page |
| Forms submit | ✅ | New record appears in table |
| Error handling | ✅ | Invalid form shows error toast |

---

## ⏱️ Timing

| Task | Time | Done? |
|------|------|-------|
| Docker restart | 5 min | ⏳ |
| Verify connections | 2 min | ⏳ |
| Companies testing | 10 min | ⏳ |
| Employees testing | 10 min | ⏳ |
| Frontend testing | 10 min | ⏳ |
| Documentation | 5 min | ⏳ |
| **TOTAL** | **~45 mins** | ⏳ |

---

## 📝 Notes

- Keep terminal windows open to see any errors
- If a test fails, check the error message carefully
- Most errors will be validation errors (expected)
- Connection refused = Docker not running
- Port already in use = Kill previous process first

---

## 🆘 Troubleshooting

### "Connection refused" error
→ Docker not running. Restart it.

### Backend won't start (port 3000 in use)
```powershell
# Kill previous process
netstat -ano | findstr :3000
# Find Node.exe PID
Stop-Process -Id <PID> -Force
# Retry: npm run start:dev
```

### MySQL connection fails
→ Docker MySQL not healthy. Restart Docker.

### Frontend can't connect to backend
→ Check both are running on correct ports
→ Port 3000 for backend, 5173 for frontend

---

## ✨ What You Should See

1. **Terminal 1 (Backend)**
   ```
   [Nest] 25060 - 12/11/2026, 11:08:57 PM LOG [NestFactory] Starting Nest application...
   [Nest] 25060 - 12/11/2026, 11:08:58 PM LOG [AppModule] Nest application successfully started
   [Nest] 25060 - 12/11/2026, 11:08:58 PM LOG [NestFactory] Nest application listening on port 3000
   ```

2. **Browser (Frontend)**
   - Companies page loads
   - Table displays (empty or with data)
   - Create button is clickable
   - Forms display correctly

3. **Toast Notifications**
   - Success messages appear (green)
   - Error messages appear (red)
   - Auto-dismiss after 3 seconds

---

## 🎉 After Testing

1. Document any issues found
2. Create bug report if needed
3. Update status file
4. Plan Sprint 2 work
5. Mark Sprint 1 complete

---

## 📚 Reference Files

- [DOCKER_FIX_GUIDE.md](./DOCKER_FIX_GUIDE.md) - Detailed fix steps
- [PHASE_3_INDEX.md](./PHASE_3_INDEX.md) - Architecture overview
- [PHASE_3_BUILD_SUCCESS.md](./PHASE_3_BUILD_SUCCESS.md) - Build details

---

**Created**: 2026-12-11 23:00 UTC  
**Status**: Ready to execute  
**Next Step**: Restart Docker Desktop!
