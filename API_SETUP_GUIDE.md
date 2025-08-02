# 🔧 Complete API Setup Guide

Make your Breakdown Assist app fully functional with real APIs!

## 🎯 **What We'll Set Up:**

1. **Google Maps API** - Real maps and GPS tracking
2. **OpenWeatherMap API** - Live weather data
3. **Stripe API** - Real payment processing
4. **Twilio API** - SMS and voice calls
5. **Backend Server** - Full database and API endpoints
6. **Push Notifications** - Real-time alerts

---

## 🗺️ **1. Google Maps API Setup**

### **Get Your API Key:**
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable these APIs:
   - Maps JavaScript API
   - Directions API
   - Places API
   - Geocoding API
4. Create credentials (API Key)
5. Restrict the key to your domain

### **Update Your App:**
```javascript
// In api-integrations.js, replace:
GOOGLE_MAPS_API_KEY: 'YOUR_GOOGLE_MAPS_API_KEY'

// With your real key:
GOOGLE_MAPS_API_KEY: 'AIzaSyC...'
```

---

## 🌤️ **2. OpenWeatherMap API Setup**

### **Get Your API Key:**
1. Go to [OpenWeatherMap](https://openweathermap.org/api)
2. Sign up for free account
3. Get your API key

### **Update Your App:**
```javascript
// In api-integrations.js, replace:
OPENWEATHER_API_KEY: 'YOUR_OPENWEATHER_API_KEY'

// With your real key:
OPENWEATHER_API_KEY: '1234567890abcdef...'
```

---

## 💳 **3. Stripe Payment Setup**

### **Get Your API Keys:**
1. Go to [Stripe Dashboard](https://dashboard.stripe.com/)
2. Create account
3. Get your publishable and secret keys

### **Update Your App:**
```javascript
// In api-integrations.js, replace:
STRIPE_PUBLISHABLE_KEY: 'YOUR_STRIPE_PUBLISHABLE_KEY'

// With your real key:
STRIPE_PUBLISHABLE_KEY: 'pk_test_...'
```

### **Update Backend:**
```env
# In .env file:
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
```

---

## 📱 **4. Twilio SMS/Voice Setup**

### **Get Your Credentials:**
1. Go to [Twilio Console](https://console.twilio.com/)
2. Create account
3. Get Account SID and Auth Token
4. Get a phone number

### **Update Backend:**
```env
# In .env file:
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

---

## 🗄️ **5. Database Setup**

### **MongoDB Atlas (Cloud Database):**
1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create free cluster
3. Get connection string

### **Update Backend:**
```env
# In .env file:
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/breakdown-assist
```

---

## 🔧 **6. Backend Server Setup**

### **Install Dependencies:**
```bash
npm install
```

### **Start Backend Server:**
```bash
node server.js
```

### **Test API Endpoints:**
```bash
# Test health check
curl http://localhost:5000/health

# Test user registration
curl -X POST http://localhost:5000/api/auth/customer/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'
```

---

## 📲 **7. Push Notifications Setup**

### **Firebase Cloud Messaging:**
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create project
3. Add web app
4. Get configuration

### **Update Your App:**
```javascript
// Add to index.html:
<script src="https://www.gstatic.com/firebasejs/9.0.0/firebase-app.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging.js"></script>

// Add Firebase config to api-integrations.js
```

---

## 🚀 **8. Deploy Backend to Production**

### **Option A: Heroku (Free)**
```bash
# Install Heroku CLI
npm install -g heroku

# Create Heroku app
heroku create breakdown-assist-backend

# Add environment variables
heroku config:set MONGODB_URI=your_mongodb_uri
heroku config:set JWT_SECRET=your_jwt_secret
heroku config:set GOOGLE_MAPS_API_KEY=your_google_maps_key

# Deploy
git push heroku main
```

### **Option B: Railway (Free)**
1. Go to [Railway](https://railway.app/)
2. Connect GitHub repository
3. Add environment variables
4. Deploy automatically

### **Option C: Render (Free)**
1. Go to [Render](https://render.com/)
2. Create new web service
3. Connect repository
4. Add environment variables

---

## 🔄 **9. Update Frontend to Use Production Backend**

### **Update API Configuration:**
```javascript
// In api-integrations.js, replace:
BACKEND_URL: 'http://localhost:5000'

// With your production URL:
BACKEND_URL: 'https://your-backend.herokuapp.com'
```

---

## 🧪 **10. Testing Your Full App**

### **Test All Features:**
1. **User Registration/Login**
2. **GPS Location Tracking**
3. **Weather Data**
4. **Payment Processing**
5. **SMS Notifications**
6. **Real-time Updates**

### **Test Commands:**
```bash
# Test backend
curl http://your-backend-url/health

# Test weather API
curl "http://your-backend-url/api/weather/current?lat=40.7128&lng=-74.0060"

# Test payment
curl -X POST http://your-backend-url/api/payments/create-intent \
  -H "Content-Type: application/json" \
  -d '{"amount":5000,"currency":"usd","serviceType":"towing"}'
```

---

## 📊 **11. Monitoring & Analytics**

### **Add Analytics:**
```javascript
// Google Analytics
gtag('config', 'GA_MEASUREMENT_ID');

// Error tracking
Sentry.init({ dsn: 'your-sentry-dsn' });
```

### **Add Logging:**
```javascript
// Winston logging
const winston = require('winston');
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});
```

---

## 🔒 **12. Security & Performance**

### **Security Headers:**
```javascript
// Add to server.js
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "https://maps.googleapis.com"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));
```

### **Rate Limiting:**
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

---

## 🎉 **Your App is Now Fully Functional!**

### **What You Have:**
- ✅ Real maps and GPS tracking
- ✅ Live weather data
- ✅ Secure payment processing
- ✅ SMS and voice communication
- ✅ Real-time notifications
- ✅ User authentication
- ✅ Database storage
- ✅ Production deployment

### **Next Steps:**
1. **Test all features thoroughly**
2. **Add more users and data**
3. **Monitor performance**
4. **Add more features**
5. **Scale as needed**

**🚀 Your Breakdown Assist app is now a complete, production-ready platform!** 