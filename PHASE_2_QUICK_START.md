# 🚀 Quick Start - Running Sprints 1-3

## ⚡ 2-Minute Setup

### Prerequisites
- Node.js 24+ installed
- MySQL 8+ (or Docker)
- npm 11+ or yarn

---

## 🏃 Quick Start

### Option 1: Run Both (Recommended)

**Terminal 1 - Backend:**
```bash
cd backend
npm run start:dev
```

Expected output:
```
✅ Application is running on port 3000
📚 API Documentation: http://localhost:3000/api/docs
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Expected output:
```
  VITE v8.4.0  ready in 456 ms
  ➜  Local:   http://localhost:5173/
  ➜  Press q to quit
```

### Access Points
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3000
- **Swagger Docs:** http://localhost:3000/api/docs

---

## 🔐 Test Login

The backend is ready to authenticate users once you:

1. **Set up database:**
   ```bash
   # Option A: Use Docker
   docker-compose up -d
   
   # Option B: Use local MySQL
   # Update backend/.env with your credentials
   # Then run backend
   ```

2. **Register user:**
   ```bash
   # Navigate to http://localhost:5173/register
   # Or use curl:
   curl -X POST http://localhost:3000/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "email": "admin@ricemill.lk",
       "password": "Admin@123",
       "first_name": "Admin",
       "last_name": "User",
       "company_id": "550e8400-e29b-41d4-a716-446655440000"
     }'
   ```

3. **Login:**
   ```
   Email: admin@ricemill.lk
   Password: Admin@123
   ```

---

## 📚 Important Files

### Backend
- **src/main.ts** - App bootstrap (main entry point)
- **src/app.module.ts** - App modules import
- **src/modules/auth/** - Authentication module
- **.env** - Configuration (create from template)

### Frontend
- **src/App.tsx** - Main routing
- **src/pages/LoginPage.tsx** - Login UI
- **src/pages/DashboardPage.tsx** - Dashboard UI
- **src/services/authService.ts** - API calls
- **src/hooks/useAuthStore.ts** - State management
- **.env** - Frontend config

---

## 🔧 Build & Deploy

### Backend Build
```bash
cd backend
npm run build

# Output: dist/ folder with 26 compiled JS files
node dist/main.js  # Run production build
```

### Frontend Build
```bash
cd frontend
npm run build

# Output: dist/ folder with optimized files
npm run preview  # Preview production build
```

---

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check port 3000 is available
# Windows:
netstat -ano | findstr :3000

# macOS/Linux:
lsof -i :3000

# Clean install
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
npm run start:dev
```

### Frontend won't start
```bash
# Check port 5173 is available
# Kill process and restart
cd frontend
npm run dev

# If still fails
rm -rf node_modules
npm install --legacy-peer-deps
npm run dev
```

### Database connection error
```bash
# Update backend/.env
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
DB_DATABASE=rice_mill_erp

# Or use Docker
docker-compose up -d
```

### CORS errors
- Ensure frontend URL is in backend CORS config
- Check VITE_API_URL in frontend/.env
- Restart backend after changing

---

## 📝 API Testing

### Using cURL

**Register:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Password123",
    "first_name": "Test",
    "last_name": "User",
    "company_id": "550e8400-e29b-41d4-a716-446655440000"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Password123"
  }'
```

**Get Current User (Protected):**
```bash
curl -X GET http://localhost:3000/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Logout:**
```bash
curl -X POST http://localhost:3000/auth/logout \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 🎯 Development Commands

### Backend
```bash
npm run build      # Compile TypeScript
npm run start      # Production server
npm run start:dev  # Development with watch
npm run lint       # Run linter
npm run format     # Format code
```

### Frontend
```bash
npm run dev        # Development server
npm run build      # Production build
npm run preview    # Preview production
npm run lint       # Run linter
```

---

## 📊 Project Structure

```
RICE mill/
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/           ← NEW
│   │   │   ├── company/
│   │   │   ├── employees/
│   │   │   ├── roles/
│   │   │   ├── permissions/
│   │   │   └── audit/
│   │   ├── common/
│   │   │   ├── filters/        ← NEW
│   │   │   ├── pipes/          ← NEW
│   │   │   └── entities/
│   │   ├── app.module.ts       ← UPDATED
│   │   └── main.ts             ← UPDATED
│   ├── dist/                   ← Compiled JS
│   ├── .env                    ← NEW
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── services/           ← NEW
│   │   │   ├── api.ts          ← NEW
│   │   │   └── authService.ts  ← NEW
│   │   ├── hooks/              ← NEW
│   │   │   └── useAuthStore.ts ← NEW
│   │   ├── pages/              ← NEW
│   │   │   ├── LoginPage.tsx   ← NEW
│   │   │   └── DashboardPage.tsx ← NEW
│   │   ├── types/              ← NEW
│   │   │   └── index.ts        ← NEW
│   │   ├── App.tsx             ← UPDATED
│   │   ├── main.tsx
│   │   └── index.css           ← UPDATED
│   ├── .env                    ← NEW
│   ├── tailwind.config.js      ← NEW
│   ├── postcss.config.js       ← NEW
│   └── package.json            ← UPDATED
│
└── PHASE_2_SPRINT_123_COMPLETE.md ← NEW
```

---

## 🎓 Learning Resources

- [NestJS Docs](https://docs.nestjs.com/)
- [React Router](https://reactrouter.com/)
- [Zustand](https://github.com/pmndrs/zustand)
- [TailwindCSS](https://tailwindcss.com/)
- [TypeORM](https://typeorm.io/)
- [Axios](https://axios-http.com/)

---

## ✅ Verification

After starting both servers:

1. **Frontend loads:**
   - Open http://localhost:5173
   - See login page

2. **Backend responds:**
   - Check http://localhost:3000/api/docs
   - See Swagger documentation

3. **API works:**
   - Try test login (see API Testing above)
   - Should get access_token back

4. **Full flow works:**
   - Login in browser
   - Redirects to dashboard
   - Shows user info and roles

---

## 🆘 Get Help

Check these files for detailed info:
- **[PHASE_2_SPRINT_123_COMPLETE.md](./PHASE_2_SPRINT_123_COMPLETE.md)** - Complete overview
- **[PHASE_2_PLAN.md](./PHASE_2_PLAN.md)** - 4-week roadmap
- **[QUICK_REFERENCE.md](./QUICK_REFERENCE.md)** - Troubleshooting
- **Backend README** - Backend setup details
- **Frontend README** - Frontend setup details

---

**Happy coding! 🚀**

Next: Connect database and test end-to-end authentication flow
