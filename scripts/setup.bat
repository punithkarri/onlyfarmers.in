@echo off
echo 🚀 Setting up OnlyFarmers.in development environment...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ first.
    pause
    exit /b 1
)

echo ✅ Node.js detected

REM Check if Docker is installed
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Docker is not installed. Docker is required for database setup.
    echo Please install Docker and run this script again.
    pause
    exit /b 1
)

echo ✅ Docker detected

REM Create environment files if they don't exist
echo 📝 Setting up environment files...

if not exist "backend\.env" (
    echo Creating backend\.env from template...
    copy "backend\env.example" "backend\.env"
    echo ⚠️  Please update backend\.env with your database credentials
)

if not exist "frontend\.env" (
    echo Creating frontend\.env...
    echo REACT_APP_API_URL=http://localhost:5000/api > "frontend\.env"
    echo REACT_APP_WS_URL=ws://localhost:5000 >> "frontend\.env"
)

REM Install dependencies
echo 📦 Installing dependencies...

REM Install root dependencies
call npm install

REM Install backend dependencies
echo Installing backend dependencies...
cd backend
call npm install
cd ..

REM Install frontend dependencies
echo Installing frontend dependencies...
cd frontend
call npm install
cd ..

echo ✅ Dependencies installed successfully

REM Start database
echo 🗄️  Starting database...
docker-compose up -d mysql

REM Wait for database to be ready
echo ⏳ Waiting for database to be ready...
timeout /t 10 /nobreak >nul

REM Run database migrations
echo 🔄 Running database migrations...
cd backend
call npm run migrate
echo ✅ Database migrations completed

REM Seed initial data
echo 🌱 Seeding initial data...
call npm run seed
echo ✅ Initial data seeded

cd ..

echo.
echo 🎉 Setup completed successfully!
echo.
echo Next steps:
echo 1. Update backend\.env with your database credentials
echo 2. Start the development servers:
echo    npm run dev
echo.
echo The application will be available at:
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:5000
echo.
echo Default super admin credentials:
echo   Email: superadmin@onlyfarmers.in
echo   Password: admin123
echo.
echo Happy coding! 🚀
pause
