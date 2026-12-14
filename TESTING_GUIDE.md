# System Testing Guide

## Frontend Navigation Testing

### How to Test

1. **Open the Frontend**
   - Navigate to: `http://localhost:5173/`
   - You should see the login page

2. **Login with Test Credentials**
   - Email: `admin@ricemill.com`
   - Password: `Admin@123` (or your configured password)

3. **Test Sidebar Navigation**
   - Click each menu item to verify navigation works:
     - 📊 Dashboard
     - 🏢 Companies
     - 🏭 Mills
     - 👥 Employees
     - 🔐 Roles & Permissions
     - 📋 Audit Logs

4. **Test Sidebar Features**
   - Click the "Collapse" button (or toggle button) to close the sidebar
   - Verify icons are still visible when collapsed
   - Click the arrow to expand it again

5. **Test Active Route Highlighting**
   - Navigate to different pages
   - Verify the current page is highlighted in the sidebar

6. **Test Logout**
   - Click the red "Logout" button in the sidebar
   - Verify you're redirected to login page

## Expected Results

### After Login - You Should See:
✓ Dashboard with welcome message
✓ Sidebar with 6 menu items
✓ User name in header
✓ Company ID badge
✓ User avatar in top-right

### When Navigating - You Should See:
✓ Page changes instantly
✓ Sidebar highlighting updates
✓ Page title changes in header
✓ Appropriate empty state messages

### Empty State Pages Should Show:
- Dashboard: Overview stats (currently placeholder)
- Companies: "No Companies Yet" with create button
- Mills: "No Mills Registered" with add button
- Employees: "No Employees Added" with add button
- Roles: "No Custom Roles" with create button
- Audit: "No Audit Logs" with search/filter

## Troubleshooting

### If You See "Failed to Load Page" (ERR_CONNECTION_REFUSED)
- **Issue**: Frontend server not running
- **Solution**: 
  ```bash
  cd d:\RICE\ mill\frontend
  npm run dev
  ```

### If Login Fails with "Invalid Credentials"
- **Issue**: Backend not running or wrong credentials
- **Solution**:
  1. Verify backend is running: `npm run start:dev` in backend folder
  2. Check MySQL Docker container is running: `docker ps`
  3. Verify credentials in database

### If Sidebar Doesn't Toggle
- **Issue**: Component state not updating
- **Solution**: Refresh the page (Ctrl+F5)

### If Navigation Links Don't Work
- **Issue**: Router not properly configured
- **Solution**: Check browser console for errors (F12)

## System Requirements Met ✓

1. ✓ Login page with authentication
2. ✓ Dashboard after login
3. ✓ Sidebar navigation with 6 modules
4. ✓ Protected routes
5. ✓ User session management
6. ✓ Logout functionality
7. ✓ Responsive design
8. ✓ Professional UI/UX

## Browser Console Check

If anything isn't working:
1. Press `F12` to open Developer Tools
2. Click "Console" tab
3. Look for red errors
4. Share the error message for troubleshooting

---
**Ready to proceed with Phase 3: Feature Implementation**
