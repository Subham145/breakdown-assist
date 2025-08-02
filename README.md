# 🚗 Breakdown Assist - Backend API

A comprehensive Node.js/Express backend for the Breakdown Assist platform, providing vehicle breakdown assistance services through a mobile app connecting customers with nearby mechanics.

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [API Documentation](#-api-documentation)
- [Database Models](#-database-models)
- [Real-time Features](#-real-time-features)
- [Security](#-security)
- [Deployment](#-deployment)

## ✨ Features

### 🔧 Core Functionality
- **User Management**: Customer and mechanic registration, authentication, and profile management
- **Location Services**: GPS tracking, nearby mechanic search, real-time location updates
- **Service Management**: Service requests, status tracking, job assignment
- **Payment Processing**: Multiple payment methods (COD, UPI, Card, Wallet)
- **Real-time Communication**: Live chat, status updates, notifications
- **Rating & Reviews**: Service rating and feedback system

### 📱 User Interfaces
- **Customer Interface**: Service requests, mechanic tracking, payment, ratings
- **Mechanic Interface**: Job management, availability control, earnings tracking
- **Admin Panel**: User management, analytics, verification, reports

### 🔒 Security Features
- JWT Authentication
- Role-based access control
- Input validation and sanitization
- Rate limiting
- CORS protection
- Helmet security headers

### 📊 Analytics & Reporting
- Service analytics
- Revenue tracking
- User statistics
- Performance metrics
- Custom reports

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Real-time**: Socket.io
- **Validation**: Express-validator, Joi
- **File Upload**: Multer, Cloudinary
- **Notifications**: Twilio (SMS), Nodemailer (Email)
- **Payment**: Razorpay integration
- **Security**: bcryptjs, helmet, rate-limiting
- **Logging**: Morgan
- **Compression**: Compression middleware

## 📁 Project Structure

```
breakdown-assist-backend/
├── models/                 # Database models
│   ├── User.js            # Customer model
│   ├── Mechanic.js        # Mechanic model
│   └── Service.js         # Service request model
├── routes/                # API routes
│   ├── auth.js            # Authentication routes
│   ├── customer.js        # Customer-specific routes
│   ├── mechanic.js        # Mechanic-specific routes
│   ├── admin.js           # Admin panel routes
│   ├── service.js         # Service management routes
│   └── payment.js         # Payment processing routes
├── middleware/            # Custom middleware
│   ├── auth.js            # Authentication middleware
│   └── errorHandler.js    # Error handling middleware
├── utils/                 # Utility functions
│   └── notifications.js   # SMS and email utilities
├── socket/                # Real-time communication
│   └── socketHandler.js   # Socket.io event handlers
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── env.example            # Environment variables template
└── README.md              # This file
```

## 🚀 Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd breakdown-assist-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment configuration**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Database setup**
   ```bash
   # Start MongoDB (if not running)
   mongod
   
   # The application will automatically create collections
   ```

5. **Start the server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file based on `env.example`:

```env
# Server Configuration
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/breakdown-assist

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Twilio Configuration (for SMS)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number

# SMTP Configuration (for Email)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_email_password

# Payment Gateway Configuration
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Google Maps API (for location services)
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication
All protected routes require a Bearer token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

### Endpoints

#### Authentication Routes
```
POST /auth/customer/register     # Customer registration
POST /auth/mechanic/register    # Mechanic registration
POST /auth/customer/login       # Customer login
POST /auth/mechanic/login      # Mechanic login
POST /auth/send-otp           # Send OTP for verification
POST /auth/verify-otp         # Verify OTP
POST /auth/forgot-password    # Forgot password
POST /auth/reset-password     # Reset password
```

#### Customer Routes
```
GET    /customer/profile              # Get customer profile
PUT    /customer/profile              # Update customer profile
PUT    /customer/location             # Update location
POST   /customer/vehicles             # Add vehicle
DELETE /customer/vehicles/:id         # Remove vehicle
GET    /customer/nearby-mechanics     # Find nearby mechanics
POST   /customer/request-service      # Request service
GET    /customer/service-history      # Get service history
GET    /customer/services/:id         # Get service details
PUT    /customer/services/:id/cancel  # Cancel service
POST   /customer/services/:id/rate    # Rate service
POST   /customer/emergency-contacts   # Add emergency contact
DELETE /customer/emergency-contacts/:id # Remove emergency contact
PUT    /customer/preferences          # Update preferences
GET    /customer/statistics           # Get customer statistics
```

#### Mechanic Routes
```
GET    /mechanic/profile              # Get mechanic profile
PUT    /mechanic/profile              # Update mechanic profile
PUT    /mechanic/location             # Update location
PUT    /mechanic/online-status        # Update online status
PUT    /mechanic/availability         # Update availability
GET    /mechanic/job-requests         # Get job requests
PUT    /mechanic/jobs/:id/accept      # Accept job
PUT    /mechanic/jobs/:id/reject      # Reject job
PUT    /mechanic/jobs/:id/start       # Start job
PUT    /mechanic/jobs/:id/complete    # Complete job
POST   /mechanic/services             # Add service
DELETE /mechanic/services/:id         # Remove service
GET    /mechanic/job-history          # Get job history
GET    /mechanic/statistics           # Get mechanic statistics
PUT    /mechanic/business-hours       # Update business hours
PUT    /mechanic/service-area         # Update service area
PUT    /mechanic/preferences          # Update preferences
```

#### Service Routes
```
GET    /service/:id                   # Get service details
POST   /service/:id/messages          # Add message
POST   /service/:id/photos            # Add photo
PUT    /service/:id/tracking          # Update tracking
GET    /service/analytics/overview    # Get service analytics
GET    /service/nearby                # Get nearby services
GET    /service/:id/timeline          # Get service timeline
GET    /service/statistics/summary    # Get service statistics
```

#### Payment Routes
```
POST   /payment/initialize            # Initialize payment
POST   /payment/process               # Process payment
GET    /payment/status/:id            # Get payment status
POST   /payment/refund                # Refund payment
GET    /payment/history               # Get payment history
GET    /payment/analytics             # Get payment analytics
```

#### Admin Routes
```
GET    /admin/dashboard               # Get dashboard statistics
GET    /admin/customers               # Get all customers
GET    /admin/mechanics               # Get all mechanics
PUT    /admin/mechanics/:id/verify    # Verify mechanic
PUT    /admin/users/:id/block         # Block/unblock user
GET    /admin/services                # Get all services
GET    /admin/analytics/services      # Get service analytics
GET    /admin/analytics/users         # Get user analytics
GET    /admin/reports                 # Get system reports
```

## 🗄️ Database Models

### User Model (Customers)
- Basic information (name, email, phone, password)
- Vehicle information (multiple vehicles)
- Location tracking
- Emergency contacts
- Preferences and settings
- Statistics (total services, ratings, etc.)

### Mechanic Model (Service Providers)
- Professional information (garage, experience, specialization)
- Location and service area
- Business hours and availability
- Verification documents
- Bank details for payments
- Statistics (jobs, earnings, ratings)

### Service Model (Service Requests)
- Customer and mechanic references
- Vehicle information
- Service type and description
- Location and tracking
- Status management
- Payment information
- Communication history
- Work details and photos

## 🔄 Real-time Features

### Socket.io Events

#### Location Updates
```javascript
// Update user location
socket.emit('update_location', { latitude, longitude });

// Receive location update confirmation
socket.on('location_updated', (data) => {});
```

#### Service Status Updates
```javascript
// Update service status
socket.emit('service_status_update', { 
  serviceId, 
  status, 
  additionalData 
});

// Receive service updates
socket.on('service_updated', (data) => {});
```

#### Messaging
```javascript
// Send message
socket.emit('send_message', { serviceId, message });

// Receive new message
socket.on('new_message', (data) => {});
```

#### Emergency Alerts
```javascript
// Send emergency alert
socket.emit('emergency_alert', { 
  latitude, 
  longitude, 
  description, 
  vehicleInfo 
});

// Receive emergency alert (mechanics)
socket.on('emergency_alert', (data) => {});
```

## 🔒 Security

### Authentication
- JWT-based authentication
- Token expiration and refresh
- Role-based access control

### Data Protection
- Password hashing with bcrypt
- Input validation and sanitization
- SQL injection prevention (MongoDB)
- XSS protection

### Rate Limiting
- API rate limiting
- OTP request limiting
- Service request limiting

### CORS Configuration
- Configurable origins
- Credentials support
- Method restrictions

## 🚀 Deployment

### Production Setup

1. **Environment Configuration**
   ```bash
   NODE_ENV=production
   PORT=5000
   MONGODB_URI=mongodb://your-production-db
   JWT_SECRET=your-production-secret
   ```

2. **PM2 Process Manager**
   ```bash
   npm install -g pm2
   pm2 start server.js --name "breakdown-assist"
   pm2 save
   pm2 startup
   ```

3. **Nginx Configuration**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       
       location / {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

### Docker Deployment

```dockerfile
FROM node:16-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
```

## 📊 Monitoring

### Health Check
```
GET /health
```

### Logging
- Morgan for HTTP request logging
- Custom error logging
- Performance monitoring

### Analytics
- Service analytics
- User behavior tracking
- Performance metrics
- Revenue analytics

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 📞 Support

For support and questions:
- Email: support@breakdownassist.com
- Documentation: [API Docs](link-to-docs)
- Issues: [GitHub Issues](link-to-issues)

---

**Breakdown Assist Backend** - Empowering vehicle breakdown assistance with real-time connectivity and comprehensive service management. 