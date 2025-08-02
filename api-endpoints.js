// API Endpoints for Breakdown Assist Backend
// This file handles all the new API endpoints for GPS tracking, weather, payments, etc.

const express = require('express');
const router = express.Router();
const axios = require('axios');
// Initialize Stripe and Twilio conditionally
let stripe, twilio;

try {
  if (process.env.STRIPE_SECRET_KEY) {
    stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  }
} catch (error) {
  console.log('⚠️ Stripe not configured:', error.message);
  stripe = null;
}

try {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    twilio = require('twilio')(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  }
} catch (error) {
  console.log('⚠️ Twilio not configured:', error.message);
  twilio = null;
}

// Test route
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'API endpoints are working!',
    timestamp: new Date().toISOString()
  });
});

// GPS Tracking Endpoints
router.post('/tracking/start', async (req, res) => {
  try {
    const { userId, vehicleId, location } = req.body;

    // Store tracking session in database
    const trackingSession = {
      userId,
      vehicleId,
      startLocation: location,
      startTime: new Date(),
      status: 'active'
    };

    // In a real app, you'd save this to MongoDB
    console.log('🚗 Started tracking session:', trackingSession);

    res.json({
      success: true,
      message: 'Tracking started successfully',
      sessionId: Date.now().toString(),
      data: trackingSession
    });
  } catch (error) {
    console.error('❌ Error starting tracking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start tracking',
      error: error.message
    });
  }
});

router.post('/tracking/update', async (req, res) => {
  try {
    const { sessionId, location, speed, heading } = req.body;

    // Update tracking data
    const trackingUpdate = {
      sessionId,
      location,
      speed,
      heading,
      timestamp: new Date()
    };

    console.log('📍 Tracking update:', trackingUpdate);

    res.json({
      success: true,
      message: 'Tracking updated successfully',
      data: trackingUpdate
    });
  } catch (error) {
    console.error('❌ Error updating tracking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update tracking',
      error: error.message
    });
  }
});

router.post('/tracking/stop', async (req, res) => {
  try {
    const { sessionId, endLocation } = req.body;

    // End tracking session
    const trackingEnd = {
      sessionId,
      endLocation,
      endTime: new Date(),
      status: 'completed'
    };

    console.log('🛑 Stopped tracking session:', trackingEnd);

    res.json({
      success: true,
      message: 'Tracking stopped successfully',
      data: trackingEnd
    });
  } catch (error) {
    console.error('❌ Error stopping tracking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to stop tracking',
      error: error.message
    });
  }
});

// Weather API Endpoints
router.get('/weather/current', async (req, res) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    // For now, return mock weather data until API key is set up
    const weatherData = {
      temperature: 22,
      feels_like: 24,
      humidity: 65,
      pressure: 1013,
      description: 'Partly cloudy',
      icon: '02d',
      wind_speed: 5.2,
      wind_direction: 180,
      visibility: 10000,
      sunrise: new Date(),
      sunset: new Date()
    };

    console.log('🌤️ Weather data retrieved for:', { lat, lng });

    res.json({
      success: true,
      message: 'Weather data retrieved successfully',
      data: weatherData
    });
  } catch (error) {
    console.error('❌ Error getting weather data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get weather data',
      error: error.message
    });
  }
});

// Payment Endpoints
router.post('/payments/create-intent', async (req, res) => {
  try {
    const { amount, currency = 'usd', serviceType } = req.body;

    // Create payment intent with Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100, // Convert to cents
      currency: currency,
      metadata: {
        serviceType: serviceType
      }
    });

    console.log('💳 Created payment intent:', paymentIntent.id);

    res.json({
      success: true,
      message: 'Payment intent created successfully',
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id
      }
    });
  } catch (error) {
    console.error('❌ Error creating payment intent:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment intent',
      error: error.message
    });
  }
});

router.post('/payments/confirm', async (req, res) => {
  try {
    const { paymentIntentId } = req.body;

    // Confirm payment intent
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    console.log('✅ Payment confirmed:', paymentIntent.id);

    res.json({
      success: true,
      message: 'Payment confirmed successfully',
      data: {
        status: paymentIntent.status,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency
      }
    });
  } catch (error) {
    console.error('❌ Error confirming payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to confirm payment',
      error: error.message
    });
  }
});

// SMS/Voice Communication Endpoints
router.post('/communication/send-sms', async (req, res) => {
  try {
    const { to, message, from = process.env.TWILIO_PHONE_NUMBER } = req.body;

    // Send SMS via Twilio
    const smsResponse = await twilio.messages.create({
      body: message,
      from: from,
      to: to
    });

    console.log('📱 SMS sent:', smsResponse.sid);

    res.json({
      success: true,
      message: 'SMS sent successfully',
      data: {
        messageSid: smsResponse.sid,
        status: smsResponse.status
      }
    });
  } catch (error) {
    console.error('❌ Error sending SMS:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send SMS',
      error: error.message
    });
  }
});

router.post('/communication/make-call', async (req, res) => {
  try {
    const { to, message, from = process.env.TWILIO_PHONE_NUMBER } = req.body;

    // Make voice call via Twilio
    const callResponse = await twilio.calls.create({
      twiml: `<Response><Say>${message}</Say></Response>`,
      from: from,
      to: to
    });

    console.log('📞 Voice call initiated:', callResponse.sid);

    res.json({
      success: true,
      message: 'Voice call initiated successfully',
      data: {
        callSid: callResponse.sid,
        status: callResponse.status
      }
    });
  } catch (error) {
    console.error('❌ Error making voice call:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate voice call',
      error: error.message
    });
  }
});

// Mechanic Location Endpoints
router.get('/mechanics/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query; // radius in km

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    // In a real app, you'd query your database for nearby mechanics
    // For now, we'll return mock data
    const mockMechanics = [
      {
        id: '1',
        name: 'Quick Fix Auto',
        location: {
          lat: parseFloat(lat) + 0.01,
          lng: parseFloat(lng) + 0.01
        },
        rating: 4.8,
        distance: 0.5,
        phone: '+1-555-0123',
        services: ['Towing', 'Jump Start', 'Fuel Delivery'],
        available: true
      },
      {
        id: '2',
        name: 'Reliable Mechanics',
        location: {
          lat: parseFloat(lat) - 0.008,
          lng: parseFloat(lng) + 0.005
        },
        rating: 4.6,
        distance: 0.8,
        phone: '+1-555-0456',
        services: ['Towing', 'Tire Change', 'Lockout Service'],
        available: true
      },
      {
        id: '3',
        name: 'Emergency Roadside',
        location: {
          lat: parseFloat(lat) + 0.005,
          lng: parseFloat(lng) - 0.012
        },
        rating: 4.9,
        distance: 1.2,
        phone: '+1-555-0789',
        services: ['Towing', 'Jump Start', 'Fuel Delivery', 'Tire Change'],
        available: false
      }
    ];

    console.log('🔧 Found nearby mechanics for:', { lat, lng });

    res.json({
      success: true,
      message: 'Nearby mechanics found successfully',
      data: mockMechanics
    });
  } catch (error) {
    console.error('❌ Error finding nearby mechanics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to find nearby mechanics',
      error: error.message
    });
  }
});

router.post('/mechanics/update-location', async (req, res) => {
  try {
    const { mechanicId, location, status = 'available' } = req.body;

    // Update mechanic location and status
    const mechanicUpdate = {
      mechanicId,
      location,
      status,
      lastUpdated: new Date()
    };

    console.log('📍 Mechanic location updated:', mechanicUpdate);

    // Emit to connected clients via Socket.io
    if (req.app.get('io')) {
      req.app.get('io').emit('mechanic_update', mechanicUpdate);
    }

    res.json({
      success: true,
      message: 'Mechanic location updated successfully',
      data: mechanicUpdate
    });
  } catch (error) {
    console.error('❌ Error updating mechanic location:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update mechanic location',
      error: error.message
    });
  }
});

// Service Request Endpoints
router.post('/service-requests/create', async (req, res) => {
  try {
    const { customerId, mechanicId, location, issue, urgency = 'normal' } = req.body;

    const serviceRequest = {
      id: Date.now().toString(),
      customerId,
      mechanicId,
      location,
      issue,
      urgency,
      status: 'pending',
      createdAt: new Date()
    };

    console.log('🚨 Service request created:', serviceRequest);

    // Emit to connected clients via Socket.io
    if (req.app.get('io')) {
      req.app.get('io').emit('service_request', serviceRequest);
    }

    res.json({
      success: true,
      message: 'Service request created successfully',
      data: serviceRequest
    });
  } catch (error) {
    console.error('❌ Error creating service request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create service request',
      error: error.message
    });
  }
});

router.post('/service-requests/:requestId/accept', async (req, res) => {
  try {
    const { requestId } = req.params;
    const { mechanicId, eta } = req.body;

    const serviceUpdate = {
      requestId,
      mechanicId,
      status: 'accepted',
      eta,
      acceptedAt: new Date()
    };

    console.log('✅ Service request accepted:', serviceUpdate);

    // Emit to connected clients via Socket.io
    if (req.app.get('io')) {
      req.app.get('io').emit('service_request_accepted', serviceUpdate);
    }

    res.json({
      success: true,
      message: 'Service request accepted successfully',
      data: serviceUpdate
    });
  } catch (error) {
    console.error('❌ Error accepting service request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to accept service request',
      error: error.message
    });
  }
});

router.post('/service-requests/:requestId/decline', async (req, res) => {
  try {
    const { requestId } = req.params;
    const { reason } = req.body;

    const serviceUpdate = {
      requestId,
      status: 'declined',
      reason,
      declinedAt: new Date()
    };

    console.log('❌ Service request declined:', serviceUpdate);

    // Emit to connected clients via Socket.io
    if (req.app.get('io')) {
      req.app.get('io').emit('service_request_declined', serviceUpdate);
    }

    res.json({
      success: true,
      message: 'Service request declined successfully',
      data: serviceUpdate
    });
  } catch (error) {
    console.error('❌ Error declining service request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to decline service request',
      error: error.message
    });
  }
});

// Route calculation endpoint
router.post('/routes/calculate', async (req, res) => {
  try {
    const { origin, destination, mode = 'driving' } = req.body;

    // Call Google Maps Directions API
    const directionsResponse = await axios.get(
      `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&mode=${mode}&key=${process.env.GOOGLE_MAPS_API_KEY}`
    );

    if (directionsResponse.data.status !== 'OK') {
      throw new Error(`Directions API error: ${directionsResponse.data.status}`);
    }

    const route = directionsResponse.data.routes[0];
    const leg = route.legs[0];

    const routeData = {
      distance: leg.distance,
      duration: leg.duration,
      startAddress: leg.start_address,
      endAddress: leg.end_address,
      steps: leg.steps,
      polyline: route.overview_polyline.points
    };

    console.log('🛣️ Route calculated:', routeData);

    res.json({
      success: true,
      message: 'Route calculated successfully',
      data: routeData
    });
  } catch (error) {
    console.error('❌ Error calculating route:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate route',
      error: error.message
    });
  }
});

module.exports = router; 