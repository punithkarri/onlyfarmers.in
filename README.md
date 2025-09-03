# OnlyFarmers.in - Live Auction Platform

A production-ready live auction website for agricultural produce and livestock, developed by Yugayatra Retail OPC Private Limited.

## 🚀 Features

### Core Modules
- **Farmer Module**: Create and manage live auctions for agricultural produce and livestock
- **Buyer Module**: Participate in auctions with real-time bidding and escrow payments
- **Admin Module (Farmer Mitra)**: Approve profiles, monitor auctions, manage payment stages
- **Super Admin Module**: Full system access with analytics dashboard

### Key Features
- Real-time bidding with WebSocket integration
- JWT-based authentication system
- Mobile-responsive PWA design
- Transport booking system
- Payment workflow management (Bidding → Harvesting → Loading → Billing → In Transit → Delivery)
- Escrow payment simulation
- Automated deployment with GitHub Actions

## 🛠 Tech Stack

### Frontend
- React.js 18
- Tailwind CSS
- shadcn/ui components
- PWA capabilities
- WebSocket for real-time updates

### Backend
- Node.js
- Express.js
- JWT authentication
- WebSocket (Socket.io)
- MySQL/PostgreSQL (Google Cloud SQL)

### Deployment
- Google Cloud Run / App Engine
- GitHub Actions CI/CD
- Google Cloud SQL

## 📁 Project Structure

```
onlyfarmers-auction/
├── frontend/                 # React.js frontend
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── services/       # API services
│   │   ├── utils/          # Utility functions
│   │   └── types/          # TypeScript type definitions
│   ├── public/             # Static assets
│   └── package.json
├── backend/                 # Node.js backend
│   ├── src/
│   │   ├── controllers/    # Route controllers
│   │   ├── models/         # Database models
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Custom middleware
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utility functions
│   │   └── config/         # Configuration files
│   ├── migrations/         # Database migrations
│   └── package.json
├── .github/
│   └── workflows/          # GitHub Actions
├── docker-compose.yml      # Local development
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- MySQL/PostgreSQL database
- Google Cloud account (for deployment)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd onlyfarmers-auction
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Environment Setup**
   
   Create `.env` files in both frontend and backend directories:
   
   **Backend (.env)**
   ```env
   NODE_ENV=development
   PORT=5000
   JWT_SECRET=your_jwt_secret_key
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=onlyfarmers_db
   DB_USER=your_db_user
   DB_PASSWORD=your_db_password
   CLOUD_SQL_CONNECTION_NAME=your_cloud_sql_connection
   GOOGLE_APPLICATION_CREDENTIALS=path_to_service_account.json
   ```

   **Frontend (.env)**
   ```env
   REACT_APP_API_URL=http://localhost:5000/api
   REACT_APP_WS_URL=ws://localhost:5000
   ```

4. **Database Setup**
   ```bash
   cd backend
   npm run migrate
   npm run seed
   ```

5. **Start Development Servers**
   ```bash
   npm run dev
   ```

   This will start:
   - Backend server on http://localhost:5000
   - Frontend development server on http://localhost:3000

## 🔧 Development

### Backend Development
```bash
cd backend
npm run dev
```

### Frontend Development
```bash
cd frontend
npm start
```

### Database Migrations
```bash
cd backend
npm run migrate
npm run migrate:rollback
```

## 🚀 Deployment

### Google Cloud Deployment

1. **Setup Google Cloud Project**
   - Create a new Google Cloud project
   - Enable Cloud Run, Cloud SQL, and Cloud Build APIs
   - Create a Cloud SQL instance

2. **Configure GitHub Actions**
   - Add secrets to your GitHub repository:
     - `GCP_PROJECT_ID`
     - `GCP_SA_KEY` (Service Account JSON)
     - `CLOUD_SQL_CONNECTION_NAME`

3. **Deploy**
   - Push to main branch triggers automatic deployment
   - Monitor deployment in GitHub Actions tab

### Manual Deployment
```bash
# Build frontend
npm run build

# Deploy to Google Cloud Run
gcloud run deploy onlyfarmers-backend --source=backend
gcloud run deploy onlyfarmers-frontend --source=frontend
```

## 📱 User Roles

### 1. Farmer
- Register and login
- Create live auctions for produce/livestock
- Track auction progress
- Book transport services

### 2. Buyer
- Register and create profile (requires admin approval)
- Deposit security money to escrow
- Participate in real-time bidding
- Book transport services

### 3. Admin (Farmer Mitra)
- Approve buyer profiles
- Monitor all auctions
- Manage payment stages
- Approve transport bookings

### 4. Super Admin
- Full system access
- User and admin management
- Financial oversight
- Analytics dashboard

## 🔐 Security Features

- JWT-based authentication
- Role-based access control
- Input validation and sanitization
- CORS configuration
- Rate limiting
- Secure password hashing

## 📊 Payment Workflow

1. **Bidding**: Buyers place bids in real-time
2. **Harvesting**: Farmer prepares the produce/livestock
3. **Loading**: Goods are loaded for transport
4. **Billing**: Final invoice is generated
5. **In Transit**: Goods are being transported
6. **Delivery**: Goods are delivered to buyer

## 🚛 Transport Booking

- Available transport options: Truck, Mini-truck, Tractor, Tempo
- Booking requests sent to admin for approval
- Real-time tracking during delivery stages
- Integration with payment workflow

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support and queries, contact:
- Email: support@onlyfarmers.in
- Company: Yugayatra Retail OPC Private Limited

## 🔗 Links

- Production URL: https://onlyfarmers.in
- Documentation: [Link to detailed docs]
- API Documentation: [Link to API docs]
