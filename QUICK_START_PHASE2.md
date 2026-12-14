# RICE Mill ERP - Phase 2 Quick Reference

## 🚀 Quick Start

### Start Everything
```bash
# Terminal 1: Frontend (React + Vite)
cd d:\RICE\ mill\frontend
npm run dev
# → http://localhost:5173/

# Terminal 2: Backend (NestJS)
cd d:\RICE\ mill\backend
npm run start:dev
# → http://localhost:8000/

# Terminal 3: MySQL (Docker)
docker ps  # Verify running
# → mysql:8.0 on port 3306
```

### Login
```
Email: admin@ricemill.com
Password: Admin@123
```

---

## 📁 Important Files

### Frontend Navigation
- `frontend/src/App.tsx` - Main routing config
- `frontend/src/components/Sidebar.tsx` - Navigation menu
- `frontend/src/components/MainLayout.tsx` - Page layout

### New Pages
- `frontend/src/pages/DashboardPage.tsx`
- `frontend/src/pages/CompaniesPage.tsx`
- `frontend/src/pages/MillsPage.tsx`
- `frontend/src/pages/EmployeesPage.tsx`
- `frontend/src/pages/RolesPage.tsx`
- `frontend/src/pages/AuditPage.tsx`

---

## 🧭 Navigation Menu

| Icon | Page | Path | Purpose |
|------|------|------|---------|
| 📊 | Dashboard | `/dashboard` | Overview & analytics |
| 🏢 | Companies | `/companies` | Organization mgmt |
| 🏭 | Mills | `/mills` | Facility management |
| 👥 | Employees | `/employees` | Staff management |
| 🔐 | Roles | `/roles` | Access control |
| 📋 | Audit | `/audit` | Activity tracking |

---

## ✨ What's New in Phase 2

### ✅ Completed
1. Navigation sidebar with 6 modules
2. All placeholder pages created
3. Routes configured and protected
4. Sidebar toggle functionality
5. User session display
6. Logout functionality
7. Responsive design
8. Empty state UIs

### 🔄 In Progress
1. Backend API integration
2. Database schema validation
3. API endpoint testing

### 📋 To Do (Phase 3)
1. Company management features
2. Mill registration system
3. Employee records
4. Role-based permissions
5. Audit log implementation
6. Dashboard analytics

---

## 🛠️ Development Commands

### Frontend
```bash
cd frontend
npm install          # Install dependencies
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run linter
```

### Backend
```bash
cd backend
npm install          # Install dependencies
npm run start:dev    # Start dev with watch
npm run build        # Build for production
npm run start:prod   # Start production
npm run test         # Run tests
npm run lint         # Run linter
```

### Docker
```bash
docker-compose up    # Start all services
docker-compose down  # Stop all services
docker ps           # List running containers
```

---

## 🔗 Important URLs

| Service | URL | Purpose |
|---------|-----|---------|
| Frontend | http://localhost:5173/ | React app |
| Backend API | http://localhost:8000/ | REST API |
| Backend Swagger | http://localhost:8000/api/docs | API docs |
| MySQL | localhost:3306 | Database |
| Redis | localhost:6379 | Cache (optional) |

---

## 📊 Database

### Connection Details
```
Host: localhost
Port: 3306
User: root
Password: rice_mill_root_password
Database: rice_mill
```

### Main Tables
- users
- companies
- mills
- employees
- roles
- permissions
- audit_logs

---

## 🧪 Testing

### Manual Testing Checklist
- [ ] Login works
- [ ] Dashboard displays
- [ ] All navigation items clickable
- [ ] Sidebar toggles
- [ ] Active route highlights
- [ ] Logout works
- [ ] Pages don't have console errors
- [ ] Responsive on mobile size
- [ ] Forms display (when implemented)

### Browser DevTools
- Press `F12` to open Developer Tools
- Check Console tab for errors
- Check Network tab for API calls
- Check Application tab for stored tokens

---

## 💾 File Structure

```
frontend/
├── src/
│   ├── pages/           # Page components
│   ├── components/      # Reusable components
│   ├── hooks/           # Custom hooks
│   ├── types/           # TypeScript types
│   ├── App.tsx          # Main router
│   └── main.tsx         # Entry point
├── public/              # Static assets
└── package.json

backend/
├── src/
│   ├── modules/         # Feature modules
│   ├── common/          # Shared utilities
│   └── main.ts          # Entry point
├── test/                # Test files
└── package.json

docker-compose.yml      # Docker services
```

---

## 🔐 Authentication

### How It Works
1. User logs in with email/password
2. Backend validates and returns JWT token
3. Token stored in localStorage
4. Protected routes check token before allowing access
5. Token sent in every API request header

### Auth Hook
```typescript
const { isAuthenticated, user, login, logout } = useAuthStore();
```

### Protected Routes
```typescript
<PrivateRoute>
  <DashboardPage />
</PrivateRoute>
```

---

## 📱 Responsive Design

### Breakpoints (Tailwind CSS)
- sm: 640px
- md: 768px
- lg: 1024px
- xl: 1280px
- 2xl: 1536px

### Mobile Layout
- Sidebar collapses on small screens
- Touch-friendly buttons
- Full-width content
- Stacked layout

---

## 🐛 Troubleshooting

### Frontend Won't Load
```bash
# Try clearing cache and reinstalling
cd frontend
rm -r node_modules .vite
npm install
npm run dev
```

### Backend Connection Failed
```bash
# Check if backend is running
netstat -an | findstr 8000

# Try restarting backend
npm run start:dev
```

### Database Connection Error
```bash
# Check Docker MySQL status
docker ps | findstr mysql

# Try restarting MySQL
docker-compose restart
```

### TypeScript Errors
```bash
# Check for type issues
npx tsc --noEmit

# Fix any issues and rebuild
```

---

## 📚 Documentation

- **README.md** - Project overview
- **PHASE_2_STATUS_REPORT.md** - Detailed status
- **PHASE_2_NAVIGATION_COMPLETE.md** - What was built
- **TESTING_GUIDE.md** - How to test
- **QUICK_REFERENCE.md** - This file!

---

## 🎯 Next Steps

1. **Verify System Running**
   - Frontend: http://localhost:5173/
   - Backend: http://localhost:8000/
   - Database: MySQL Docker

2. **Test Login Flow**
   - Open frontend
   - Login with admin credentials
   - Verify redirect to dashboard

3. **Test Navigation**
   - Click each menu item
   - Verify pages load
   - Check sidebar toggle

4. **Prepare for Phase 3**
   - Review backend API endpoints
   - Plan feature implementation
   - Set up development workflow

---

**Version**: 2.0.0 (Phase 2)  
**Last Update**: 2026-12-11 20:35 UTC  
**Status**: ✅ Ready for Next Phase
