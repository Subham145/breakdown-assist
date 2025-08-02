# 🚀 API Integrations for Breakdown Assist

This document explains all the API integrations added to the Breakdown Assist platform, including GPS tracking, maps, weather, payments, and real-time communication.

## 📋 Table of Contents

- [Overview](#overview)
- [Google Maps Integration](#google-maps-integration)
- [GPS Tracking](#gps-tracking)
- [Weather API](#weather-api)
- [Payment Processing](#payment-processing)
- [SMS/Voice Communication](#smsvoice-communication)
- [Real-time Communication](#real-time-communication)
- [Setup Instructions](#setup-instructions)
- [API Endpoints](#api-endpoints)
- [Frontend Integration](#frontend-integration)

## 🎯 Overview

The Breakdown Assist platform now includes comprehensive API integrations for:

- **🗺️ Google Maps**: Interactive maps with GPS tracking
- **📍 GPS Tracking**: Real-time location services
- **🌤️ Weather Data**: Current weather conditions
- **💳 Payment Processing**: Secure payment handling
- **📱 SMS/Voice**: Communication services
- **🔌 Real-time Updates**: Live status updates

## 🗺️ Google Maps Integration

### Features
- Interactive map with custom styling
- GPS location tracking
- Route calculation and ETA
- Mechanic location markers
- Real-time location updates

### Setup
1. Get a Google Maps API key from [Google Cloud Console](https://console.cloud.google.com/)
2. Enable the following APIs:
   - Maps JavaScript API
   - Directions API
   - Places API
   - Geocoding API
3. Add your API key to `.env`:
   ```
   GOOGLE_MAPS_API_KEY=your_google_maps_api_key
   ```

### Usage
```javascript
// Initialize map
const map = new google.maps.Map(mapElement, {
  zoom: 12,
  center: { lat: 40.7128, lng: -74.0060 },
  styles: getMapStyles()
});

// Get current location
navigator.geolocation.getCurrentPosition((position) => {
  const currentPosition = {
    lat: position.coords.latitude,
    lng: position.coords.longitude
  };
  map.setCenter(currentPosition);
});
```

## 📍 GPS Tracking

### Features
- Real-time location tracking
- Speed and heading data
- Route history
- Location sharing

### API Endpoints
- `POST /api/tracking/start` - Start tracking session
- `POST /api/tracking/update` - Update location
- `POST /api/tracking/stop` - Stop tracking session

### Usage
```javascript
// Start tracking
const response = await fetch('/api/tracking/start', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userId: 'user123',
    vehicleId: 'vehicle456',
    location: { lat: 40.7128, lng: -74.0060 }
  })
});

// Update location
setInterval(async () => {
  const position = await getCurrentPosition();
  await fetch('/api/tracking/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'session123',
      location: position,
      speed: position.coords.speed,
      heading: position.coords.heading
    })
  });
}, 5000); // Update every 5 seconds
```

## 🌤️ Weather API

### Features
- Current weather conditions
- Temperature, humidity, wind speed
- Weather alerts
- Location-based weather data

### Setup
1. Get an API key from [OpenWeatherMap](https://openweathermap.org/api)
2. Add to `.env`:
   ```
   OPENWEATHER_API_KEY=your_openweather_api_key
   ```

### API Endpoints
- `GET /api/weather/current?lat={lat}&lng={lng}` - Get current weather

### Usage
```javascript
// Get weather data
const response = await fetch(`/api/weather/current?lat=${lat}&lng=${lng}`);
const weatherData = await response.json();

console.log(`Temperature: ${weatherData.data.temperature}°C`);
console.log(`Conditions: ${weatherData.data.description}`);
```

## 💳 Payment Processing

### Features
- Secure payment processing with Stripe
- Multiple payment methods
- Payment confirmation
- Refund handling

### Setup
1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Get your API keys from the Stripe Dashboard
3. Add to `.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```

### API Endpoints
- `POST /api/payments/create-intent` - Create payment intent
- `POST /api/payments/confirm` - Confirm payment

### Usage
```javascript
// Create payment intent
const response = await fetch('/api/payments/create-intent', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    amount: 5000, // $50.00
    currency: 'usd',
    serviceType: 'towing'
  })
});

const { clientSecret } = await response.json();

// Confirm payment with Stripe
const { error } = await stripe.confirmCardPayment(clientSecret, {
  payment_method: {
    card: cardElement,
    billing_details: { name: 'John Doe' }
  }
});
```

## 📱 SMS/Voice Communication

### Features
- SMS notifications
- Voice calls
- Automated messaging
- Call tracking

### Setup
1. Create a Twilio account at [twilio.com](https://twilio.com)
2. Get your Account SID and Auth Token
3. Add to `.env`:
   ```
   TWILIO_ACCOUNT_SID=AC...
   TWILIO_AUTH_TOKEN=your_auth_token
   TWILIO_PHONE_NUMBER=+1234567890
   ```

### API Endpoints
- `POST /api/communication/send-sms` - Send SMS
- `POST /api/communication/make-call` - Make voice call

### Usage
```javascript
// Send SMS
const response = await fetch('/api/communication/send-sms', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    to: '+1234567890',
    message: 'Your mechanic is on the way! ETA: 15 minutes.'
  })
});

// Make voice call
const callResponse = await fetch('/api/communication/make-call', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    to: '+1234567890',
    message: 'Hello, this is your mechanic. I am 10 minutes away.'
  })
});
```

## 🔌 Real-time Communication

### Features
- Live status updates
- Real-time messaging
- Service request notifications
- Mechanic location updates

### Setup
Socket.io is already configured in the backend. The frontend automatically connects to the server.

### Usage
```javascript
// Connect to Socket.io
const socket = io('http://localhost:5000');

// Listen for service requests
socket.on('service_request', (data) => {
  console.log('New service request:', data);
  showNotification('New service request received!', 'info');
});

// Send service request
socket.emit('service_request', {
  customerId: 'user123',
  mechanicId: 'mechanic456',
  location: { lat: 40.7128, lng: -74.0060 },
  issue: 'Flat tire'
});
```

## 🛠️ Setup Instructions

### 1. Install Dependencies
```bash
npm install axios stripe
```

### 2. Update Environment Variables
Copy the new variables to your `.env` file:
```env
# Google Maps API
GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# OpenWeatherMap API
OPENWEATHER_API_KEY=your_openweather_api_key

# Stripe Payment API
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

### 3. Add API Routes
Include the new API routes in your main server file:
```javascript
const apiRoutes = require('./api-endpoints');
app.use('/api', apiRoutes);
```

### 4. Update Frontend
The frontend integration is already included in `api-integrations.js`. Make sure it's loaded in your HTML:
```html
<script src="api-integrations.js"></script>
```

## 📡 API Endpoints

### GPS Tracking
- `POST /api/tracking/start` - Start tracking session
- `POST /api/tracking/update` - Update location
- `POST /api/tracking/stop` - Stop tracking session

### Weather
- `GET /api/weather/current` - Get current weather

### Payments
- `POST /api/payments/create-intent` - Create payment intent
- `POST /api/payments/confirm` - Confirm payment

### Communication
- `POST /api/communication/send-sms` - Send SMS
- `POST /api/communication/make-call` - Make voice call

### Mechanics
- `GET /api/mechanics/nearby` - Find nearby mechanics
- `POST /api/mechanics/update-location` - Update mechanic location

### Service Requests
- `POST /api/service-requests/create` - Create service request
- `POST /api/service-requests/:id/accept` - Accept service request
- `POST /api/service-requests/:id/decline` - Decline service request

### Routes
- `POST /api/routes/calculate` - Calculate route

## 🎨 Frontend Integration

### Map Controls
The GPS tracking section includes these interactive controls:
- **Get My Location**: Get current GPS position
- **Track Vehicle**: Start continuous tracking
- **Find Nearby Mechanics**: Search for nearby service providers

### Real-time Updates
The interface shows:
- Current location coordinates
- Weather information
- ETA and distance calculations
- Mechanic availability status

### Service Request Flow
1. User gets their location
2. System finds nearby mechanics
3. User selects a mechanic
4. Service request is sent via Socket.io
5. Mechanic receives real-time notification
6. Mechanic accepts/declines request
7. User receives status updates

## 🔧 Configuration

### API Keys Required
1. **Google Maps API Key** - For maps and directions
2. **OpenWeatherMap API Key** - For weather data
3. **Stripe API Keys** - For payment processing
4. **Twilio Credentials** - For SMS/voice communication

### Rate Limits
- Google Maps: 25,000 requests/day (free tier)
- OpenWeatherMap: 1,000 requests/day (free tier)
- Stripe: Based on your plan
- Twilio: Based on your plan

### Security Considerations
- All API keys should be stored in environment variables
- Use HTTPS in production
- Implement rate limiting
- Validate all user inputs
- Use CORS properly

## 🚀 Testing

### Test the GPS Tracking
1. Open the website
2. Navigate to the "GPS Tracking" section
3. Click "Get My Location"
4. Allow location access in your browser
5. Verify the map shows your location

### Test the Weather API
1. Get your location first
2. Check the weather information card
3. Verify temperature and conditions are displayed

### Test Real-time Communication
1. Open multiple browser tabs
2. In one tab, send a service request
3. In another tab, verify the notification appears

## 📝 Notes

- All APIs include error handling and fallbacks
- Mock data is used when APIs are not configured
- The system gracefully degrades when services are unavailable
- All sensitive data is encrypted and secure
- The platform is designed to work offline with basic functionality

## 🆘 Troubleshooting

### Common Issues
1. **Maps not loading**: Check Google Maps API key
2. **Weather not showing**: Verify OpenWeatherMap API key
3. **Payments failing**: Ensure Stripe keys are correct
4. **SMS not sending**: Check Twilio credentials

### Debug Mode
Enable debug mode in `.env`:
```env
DEBUG=true
```

This will show detailed logs for all API calls and help identify issues.

---

**🎉 Congratulations!** Your Breakdown Assist platform now has comprehensive API integrations for GPS tracking, maps, weather, payments, and real-time communication. The system is ready for production use with proper API keys and configuration. 