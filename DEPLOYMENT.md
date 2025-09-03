# OnlyFarmers.in Deployment Guide

This guide provides step-by-step instructions for deploying the OnlyFarmers auction platform to Google Cloud Platform.

## Prerequisites

- Google Cloud Platform account with billing enabled
- GitHub repository with the OnlyFarmers code
- Docker installed locally (for testing)
- Google Cloud SDK installed locally

## 1. Google Cloud Setup

### 1.1 Create a New Project

```bash
# Create a new GCP project
gcloud projects create onlyfarmers-auction --name="OnlyFarmers Auction Platform"

# Set the project as default
gcloud config set project onlyfarmers-auction

# Enable required APIs
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable sqladmin.googleapis.com
gcloud services enable containerregistry.googleapis.com
```

### 1.2 Create Cloud SQL Instance

```bash
# Create a MySQL instance
gcloud sql instances create onlyfarmers-db \
  --database-version=MYSQL_8_0 \
  --tier=db-f1-micro \
  --region=asia-south1 \
  --storage-type=SSD \
  --storage-size=10GB \
  --storage-auto-increase

# Create database
gcloud sql databases create onlyfarmers_db --instance=onlyfarmers-db

# Create user
gcloud sql users create onlyfarmers \
  --instance=onlyfarmers-db \
  --password=your_secure_password_here
```

### 1.3 Create Service Account

```bash
# Create service account
gcloud iam service-accounts create onlyfarmers-deploy \
  --display-name="OnlyFarmers Deployment Service Account"

# Grant necessary permissions
gcloud projects add-iam-policy-binding onlyfarmers-auction \
  --member="serviceAccount:onlyfarmers-deploy@onlyfarmers-auction.iam.gserviceaccount.com" \
  --role="roles/run.admin"

gcloud projects add-iam-policy-binding onlyfarmers-auction \
  --member="serviceAccount:onlyfarmers-deploy@onlyfarmers-auction.iam.gserviceaccount.com" \
  --role="roles/cloudbuild.builds.builder"

gcloud projects add-iam-policy-binding onlyfarmers-auction \
  --member="serviceAccount:onlyfarmers-deploy@onlyfarmers-auction.iam.gserviceaccount.com" \
  --role="roles/storage.admin"

gcloud projects add-iam-policy-binding onlyfarmers-auction \
  --member="serviceAccount:onlyfarmers-deploy@onlyfarmers-auction.iam.gserviceaccount.com" \
  --role="roles/cloudsql.client"

# Create and download key
gcloud iam service-accounts keys create onlyfarmers-key.json \
  --iam-account=onlyfarmers-deploy@onlyfarmers-auction.iam.gserviceaccount.com
```

## 2. GitHub Secrets Configuration

Add the following secrets to your GitHub repository:

### Required Secrets

1. **GCP_PROJECT_ID**: `onlyfarmers-auction`
2. **GCP_SA_KEY**: Contents of the `onlyfarmers-key.json` file
3. **CLOUD_SQL_CONNECTION_NAME**: `onlyfarmers-auction:asia-south1:onlyfarmers-db`
4. **DB_NAME**: `onlyfarmers_db`
5. **DB_USER**: `onlyfarmers`
6. **DB_PASSWORD**: Your database password
7. **JWT_SECRET**: A secure random string for JWT signing

### How to Add Secrets

1. Go to your GitHub repository
2. Click on "Settings" tab
3. Click on "Secrets and variables" → "Actions"
4. Click "New repository secret"
5. Add each secret with the corresponding value

## 3. Environment Configuration

### 3.1 Backend Environment Variables

Create a `.env` file in the backend directory:

```env
NODE_ENV=production
PORT=5000
JWT_SECRET=your_super_secure_jwt_secret_here
JWT_EXPIRE=7d

# Database Configuration
DB_HOST=/cloudsql/onlyfarmers-auction:asia-south1:onlyfarmers-db
DB_PORT=3306
DB_NAME=onlyfarmers_db
DB_USER=onlyfarmers
DB_PASSWORD=your_secure_password_here

# Google Cloud SQL
CLOUD_SQL_CONNECTION_NAME=onlyfarmers-auction:asia-south1:onlyfarmers-db
GOOGLE_APPLICATION_CREDENTIALS=/app/onlyfarmers-key.json

# Frontend URL
FRONTEND_URL=https://onlyfarmers.in

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# File Upload
MAX_FILE_SIZE=5242880
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,image/webp
```

### 3.2 Frontend Environment Variables

Create a `.env` file in the frontend directory:

```env
REACT_APP_API_URL=https://onlyfarmers-api-xyz-uc.a.run.app/api
REACT_APP_WS_URL=wss://onlyfarmers-api-xyz-uc.a.run.app
```

## 4. Local Development Setup

### 4.1 Using Docker Compose

```bash
# Clone the repository
git clone <your-repository-url>
cd onlyfarmers-auction

# Start all services
docker-compose up -d

# Run database migrations
docker-compose exec backend npm run migrate

# Seed initial data
docker-compose exec backend npm run seed
```

### 4.2 Manual Setup

```bash
# Install dependencies
npm run install-all

# Start backend
cd backend
npm install
npm run dev

# Start frontend (in another terminal)
cd frontend
npm install
npm start
```

## 5. Database Setup

### 5.1 Run Migrations

```bash
# Local development
cd backend
npm run migrate

# Production (via Cloud Run)
gcloud run jobs create migrate-db \
  --image gcr.io/onlyfarmers-auction/onlyfarmers-backend:latest \
  --region asia-south1 \
  --command npm \
  --args run,migrate \
  --set-env-vars NODE_ENV=production \
  --set-env-vars DB_HOST=/cloudsql/onlyfarmers-auction:asia-south1:onlyfarmers-db \
  --set-env-vars DB_NAME=onlyfarmers_db \
  --set-env-vars DB_USER=onlyfarmers \
  --set-env-vars DB_PASSWORD=your_password \
  --set-env-vars CLOUD_SQL_CONNECTION_NAME=onlyfarmers-auction:asia-south1:onlyfarmers-db \
  --add-cloudsql-instances onlyfarmers-auction:asia-south1:onlyfarmers-db
```

### 5.2 Seed Initial Data

```bash
# Create super admin user
cd backend
npm run seed
```

## 6. Deployment Process

### 6.1 Automatic Deployment

The GitHub Actions workflow will automatically deploy when you push to the main branch:

1. **Backend Deployment**: Builds and deploys the Node.js API to Cloud Run
2. **Frontend Deployment**: Builds and deploys the React app to Cloud Run
3. **Database Migrations**: Runs any pending migrations
4. **Health Checks**: Verifies deployment success

### 6.2 Manual Deployment

```bash
# Build and deploy backend
cd backend
gcloud run deploy onlyfarmers-backend \
  --source . \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated

# Build and deploy frontend
cd frontend
gcloud run deploy onlyfarmers-frontend \
  --source . \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated
```

## 7. Domain Configuration

### 7.1 Custom Domain Setup

```bash
# Map custom domain to Cloud Run services
gcloud run domain-mappings create \
  --service onlyfarmers-frontend \
  --domain onlyfarmers.in \
  --region asia-south1

gcloud run domain-mappings create \
  --service onlyfarmers-backend \
  --domain api.onlyfarmers.in \
  --region asia-south1
```

### 7.2 SSL Certificate

```bash
# Create SSL certificate
gcloud compute ssl-certificates create onlyfarmers-ssl \
  --domains=onlyfarmers.in,api.onlyfarmers.in \
  --global
```

## 8. Monitoring and Logging

### 8.1 Enable Monitoring

```bash
# Enable Cloud Monitoring
gcloud services enable monitoring.googleapis.com

# Enable Cloud Logging
gcloud services enable logging.googleapis.com
```

### 8.2 Set Up Alerts

1. Go to Cloud Console → Monitoring → Alerting
2. Create alerting policies for:
   - High error rates
   - High response times
   - Low availability
   - Database connection issues

## 9. Security Configuration

### 9.1 Firewall Rules

```bash
# Allow HTTP/HTTPS traffic
gcloud compute firewall-rules create allow-http-https \
  --allow tcp:80,tcp:443 \
  --source-ranges 0.0.0.0/0 \
  --target-tags http-server,https-server
```

### 9.2 IAM Security

```bash
# Create least-privilege service accounts
gcloud iam service-accounts create onlyfarmers-app \
  --display-name="OnlyFarmers Application Service Account"

# Grant minimal required permissions
gcloud projects add-iam-policy-binding onlyfarmers-auction \
  --member="serviceAccount:onlyfarmers-app@onlyfarmers-auction.iam.gserviceaccount.com" \
  --role="roles/cloudsql.client"
```

## 10. Backup and Recovery

### 10.1 Database Backups

```bash
# Enable automatic backups
gcloud sql instances patch onlyfarmers-db \
  --backup-start-time=02:00 \
  --retained-backups-count=7 \
  --retained-transaction-log-days=7
```

### 10.2 Application Backups

```bash
# Create storage bucket for backups
gsutil mb gs://onlyfarmers-backups

# Set up automated backups
gcloud scheduler jobs create http backup-job \
  --schedule="0 3 * * *" \
  --uri="https://onlyfarmers-api-xyz-uc.a.run.app/api/admin/backup" \
  --http-method=POST
```

## 11. Performance Optimization

### 11.1 CDN Configuration

```bash
# Create Cloud CDN
gcloud compute backend-services create onlyfarmers-backend \
  --global \
  --protocol=HTTP \
  --port-name=http

# Enable CDN
gcloud compute backend-services update onlyfarmers-backend \
  --global \
  --enable-cdn
```

### 11.2 Caching

```bash
# Deploy Redis for caching
gcloud run deploy onlyfarmers-redis \
  --image redis:7-alpine \
  --platform managed \
  --region asia-south1 \
  --memory=1Gi \
  --cpu=1
```

## 12. Troubleshooting

### Common Issues

1. **Database Connection Issues**
   ```bash
   # Check Cloud SQL proxy
   gcloud sql instances describe onlyfarmers-db
   
   # Test connection
   gcloud sql connect onlyfarmers-db --user=onlyfarmers
   ```

2. **Deployment Failures**
   ```bash
   # Check logs
   gcloud run services logs read onlyfarmers-backend --region=asia-south1
   
   # Check build logs
   gcloud builds list --limit=10
   ```

3. **Environment Variable Issues**
   ```bash
   # Update environment variables
   gcloud run services update onlyfarmers-backend \
     --region=asia-south1 \
     --set-env-vars NODE_ENV=production
   ```

## 13. Maintenance

### Regular Tasks

1. **Weekly**: Review logs and performance metrics
2. **Monthly**: Update dependencies and security patches
3. **Quarterly**: Review and optimize costs
4. **Annually**: Security audit and penetration testing

### Updates

```bash
# Update application
git pull origin main

# The GitHub Actions workflow will automatically deploy updates
```

## 14. Cost Optimization

### 14.1 Resource Sizing

- Use appropriate instance sizes for Cloud Run
- Enable auto-scaling
- Use Cloud SQL with appropriate tier

### 14.2 Monitoring Costs

```bash
# Set up billing alerts
gcloud billing budgets create \
  --billing-account=YOUR_BILLING_ACCOUNT \
  --display-name="OnlyFarmers Budget" \
  --budget-amount=100USD
```

## Support

For deployment issues or questions:

1. Check the GitHub Issues page
2. Review Google Cloud documentation
3. Contact the development team

## Security Notice

- Never commit sensitive information to version control
- Use Google Secret Manager for production secrets
- Regularly rotate API keys and passwords
- Enable audit logging for all services
