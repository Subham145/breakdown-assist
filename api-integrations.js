// API Integrations for Breakdown Assist
// This file handles all external API integrations

// Global variables
let map;
let currentPosition;
let markers = [];
let directionsService;
let directionsRenderer;
let socket;

// API Configuration
const API_CONFIG = {
  GOOGLE_MAPS_API_KEY: 'YOUR_GOOGLE_MAPS_API_KEY', // Replace with your actual API key
  OPENWEATHER_API_KEY: 'YOUR_OPENWEATHER_API_KEY', // Replace with your actual API key
  STRIPE_PUBLISHABLE_KEY: 'YOUR_STRIPE_PUBLISHABLE_KEY', // Replace with your actual API key
  TWILIO_ACCOUNT_SID: 'YOUR_TWILIO_ACCOUNT_SID', // Replace with your actual API key
  TWILIO_AUTH_TOKEN: 'YOUR_TWILIO_AUTH_TOKEN', // Replace with your actual API key
  BACKEND_URL: 'http://localhost:5000'
};

// Initialize all APIs when DOM is loaded
document.addEventListener('DOMContentLoaded', function () {
  console.log('🚀 Initializing API integrations...');

  // Initialize Google Maps
  initGoogleMaps();

  // Initialize Socket.io for real-time communication
  initSocketIO();

  // Initialize Stripe for payments
  initStripe();

  // Initialize Twilio for SMS/voice
  initTwilio();

  // Set up event listeners
  setupEventListeners();

  console.log('✅ API integrations initialized');
});

// Google Maps Integration
function initGoogleMaps() {
  console.log('🗺️ Initializing Google Maps...');

  // Check if Google Maps API is loaded
  if (typeof google === 'undefined') {
    console.error('❌ Google Maps API not loaded');
    showNotification('Google Maps API not available. Please check your API key.', 'error');
    return;
  }

  try {
    // Initialize map
    const mapElement = document.getElementById('map');
    if (!mapElement) {
      console.error('❌ Map element not found');
      return;
    }

    // Default center (can be updated with user's location)
    const defaultCenter = { lat: 40.7128, lng: -74.0060 }; // New York

    map = new google.maps.Map(mapElement, {
      zoom: 12,
      center: defaultCenter,
      mapTypeId: google.maps.MapTypeId.ROADMAP,
      styles: getMapStyles(),
      mapTypeControl: false,
      fullscreenControl: false,
      streetViewControl: false
    });

    // Initialize directions service
    directionsService = new google.maps.DirectionsService();
    directionsRenderer = new google.maps.DirectionsRenderer({
      suppressMarkers: true
    });
    directionsRenderer.setMap(map);

    console.log('✅ Google Maps initialized successfully');

  } catch (error) {
    console.error('❌ Error initializing Google Maps:', error);
    showNotification('Failed to initialize Google Maps', 'error');
  }
}

// Get current location using GPS
function getCurrentLocation() {
  console.log('📍 Getting current location...');

  if (!navigator.geolocation) {
    showNotification('Geolocation is not supported by this browser.', 'error');
    return;
  }

  const locationButton = document.getElementById('getLocation');
  if (locationButton) {
    locationButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Getting Location...';
    locationButton.disabled = true;
  }

  navigator.geolocation.getCurrentPosition(
    function (position) {
      currentPosition = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      console.log('✅ Location obtained:', currentPosition);

      // Update map center
      map.setCenter(currentPosition);
      map.setZoom(15);

      // Add user marker
      addUserMarker(currentPosition);

      // Update location display
      updateLocationDisplay(currentPosition);

      // Get weather data for current location
      getWeatherData(currentPosition.lat, currentPosition.lng);

      // Find nearby mechanics
      findNearbyMechanics(currentPosition);

      if (locationButton) {
        locationButton.innerHTML = '<i class="fas fa-location-arrow"></i> Location Found';
        locationButton.disabled = false;
      }

      showNotification('Location obtained successfully!', 'success');

    },
    function (error) {
      console.error('❌ Error getting location:', error);
      let errorMessage = 'Unable to get your location.';

      switch (error.code) {
        case error.PERMISSION_DENIED:
          errorMessage = 'Location access denied. Please enable location services.';
          break;
        case error.POSITION_UNAVAILABLE:
          errorMessage = 'Location information unavailable.';
          break;
        case error.TIMEOUT:
          errorMessage = 'Location request timed out.';
          break;
      }

      showNotification(errorMessage, 'error');

      if (locationButton) {
        locationButton.innerHTML = '<i class="fas fa-location-arrow"></i> Get My Location';
        locationButton.disabled = false;
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000 // 5 minutes
    }
  );
}

// Add user marker to map
function addUserMarker(position) {
  // Remove existing user marker
  markers.forEach(marker => {
    if (marker.type === 'user') {
      marker.setMap(null);
    }
  });

  const userMarker = new google.maps.Marker({
    position: position,
    map: map,
    title: 'Your Location',
    icon: {
      url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
        <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="12" fill="#60a5fa" stroke="#ffffff" stroke-width="2"/>
          <circle cx="16" cy="16" r="4" fill="#ffffff"/>
        </svg>
      `),
      scaledSize: new google.maps.Size(32, 32),
      anchor: new google.maps.Point(16, 16)
    },
    type: 'user'
  });

  markers.push(userMarker);
}

// Find nearby mechanics
function findNearbyMechanics(userLocation) {
  console.log('🔧 Finding nearby mechanics...');

  // Simulate finding mechanics (in real app, this would call your backend API)
  const mockMechanics = [
    {
      name: 'Quick Fix Auto',
      position: { lat: userLocation.lat + 0.01, lng: userLocation.lng + 0.01 },
      rating: 4.8,
      distance: '0.5 km',
      phone: '+1-555-0123'
    },
    {
      name: 'Reliable Mechanics',
      position: { lat: userLocation.lat - 0.008, lng: userLocation.lng + 0.005 },
      rating: 4.6,
      distance: '0.8 km',
      phone: '+1-555-0456'
    },
    {
      name: 'Emergency Roadside',
      position: { lat: userLocation.lat + 0.005, lng: userLocation.lng - 0.012 },
      rating: 4.9,
      distance: '1.2 km',
      phone: '+1-555-0789'
    }
  ];

  // Add mechanic markers
  mockMechanics.forEach((mechanic, index) => {
    const marker = new google.maps.Marker({
      position: mechanic.position,
      map: map,
      title: mechanic.name,
      icon: {
        url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
          <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
            <circle cx="16" cy="16" r="12" fill="#10b981" stroke="#ffffff" stroke-width="2"/>
            <path d="M8 12h16v8H8z" fill="#ffffff"/>
            <circle cx="12" cy="16" r="1" fill="#10b981"/>
            <circle cx="20" cy="16" r="1" fill="#10b981"/>
          </svg>
        `),
        scaledSize: new google.maps.Size(32, 32),
        anchor: new google.maps.Point(16, 16)
      },
      type: 'mechanic'
    });

    // Add info window
    const infoWindow = new google.maps.InfoWindow({
      content: `
        <div style="padding: 10px; min-width: 200px;">
          <h3 style="margin: 0 0 5px 0; color: #10b981;">${mechanic.name}</h3>
          <p style="margin: 5px 0; color: #666;">
            <i class="fas fa-star" style="color: #fbbf24;"></i> ${mechanic.rating}/5.0
          </p>
          <p style="margin: 5px 0; color: #666;">
            <i class="fas fa-map-marker-alt"></i> ${mechanic.distance}
          </p>
          <p style="margin: 5px 0; color: #666;">
            <i class="fas fa-phone"></i> ${mechanic.phone}
          </p>
          <button onclick="requestService('${mechanic.name}', '${mechanic.phone}')" 
                  style="background: #10b981; color: white; border: none; padding: 8px 16px; border-radius: 5px; cursor: pointer; margin-top: 5px;">
            Request Service
          </button>
        </div>
      `
    });

    marker.addListener('click', () => {
      infoWindow.open(map, marker);
    });

    markers.push(marker);
  });

  console.log('✅ Found', mockMechanics.length, 'nearby mechanics');
}

// Get weather data
function getWeatherData(lat, lng) {
  console.log('🌤️ Getting weather data...');

  // In a real app, you would use the OpenWeatherMap API
  // For now, we'll simulate weather data
  const mockWeather = {
    temperature: Math.round(15 + Math.random() * 20), // 15-35°C
    conditions: ['Sunny', 'Cloudy', 'Rainy', 'Partly Cloudy'][Math.floor(Math.random() * 4)],
    humidity: Math.round(40 + Math.random() * 40), // 40-80%
    windSpeed: Math.round(5 + Math.random() * 15) // 5-20 km/h
  };

  updateWeatherDisplay(mockWeather);

  // Real API call would look like this:
  /*
  fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${API_CONFIG.OPENWEATHER_API_KEY}&units=metric`)
    .then(response => response.json())
    .then(data => {
      updateWeatherDisplay(data);
    })
    .catch(error => {
      console.error('Error fetching weather data:', error);
    });
  */
}

// Update location display
function updateLocationDisplay(position) {
  const currentLocationEl = document.getElementById('currentLocation');
  const latitudeEl = document.getElementById('latitude');
  const longitudeEl = document.getElementById('longitude');

  if (currentLocationEl) {
    currentLocationEl.textContent = `Location obtained at ${new Date().toLocaleTimeString()}`;
  }

  if (latitudeEl) {
    latitudeEl.textContent = `Lat: ${position.lat.toFixed(6)}`;
  }

  if (longitudeEl) {
    longitudeEl.textContent = `Lng: ${position.lng.toFixed(6)}`;
  }
}

// Update weather display
function updateWeatherDisplay(weather) {
  const weatherInfoEl = document.getElementById('weatherInfo');
  const temperatureEl = document.getElementById('temperature');
  const conditionsEl = document.getElementById('conditions');

  if (weatherInfoEl) {
    weatherInfoEl.textContent = `${weather.conditions} • ${weather.humidity}% humidity • ${weather.windSpeed} km/h wind`;
  }

  if (temperatureEl) {
    temperatureEl.textContent = `${weather.temperature}°C`;
  }

  if (conditionsEl) {
    conditionsEl.textContent = weather.conditions;
  }
}

// Calculate route and ETA
function calculateRoute(origin, destination) {
  console.log('🛣️ Calculating route...');

  const request = {
    origin: origin,
    destination: destination,
    travelMode: google.maps.TravelMode.DRIVING
  };

  directionsService.route(request, function (result, status) {
    if (status === 'OK') {
      directionsRenderer.setDirections(result);

      const route = result.routes[0].legs[0];
      updateETADisplay(route);

      console.log('✅ Route calculated successfully');
    } else {
      console.error('❌ Route calculation failed:', status);
      showNotification('Failed to calculate route', 'error');
    }
  });
}

// Update ETA display
function updateETADisplay(route) {
  const etaInfoEl = document.getElementById('etaInfo');
  const distanceEl = document.getElementById('distance');
  const etaEl = document.getElementById('eta');

  if (etaInfoEl) {
    etaInfoEl.textContent = `Route to ${route.end_address}`;
  }

  if (distanceEl) {
    distanceEl.textContent = `${route.distance.text}`;
  }

  if (etaEl) {
    etaEl.textContent = `${route.duration.text}`;
  }
}

// Socket.io Integration for Real-time Communication
function initSocketIO() {
  console.log('🔌 Initializing Socket.io...');

  try {
    socket = io(API_CONFIG.BACKEND_URL);

    socket.on('connect', () => {
      console.log('✅ Connected to server via Socket.io');
      showNotification('Connected to real-time service', 'success');
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      showNotification('Disconnected from real-time service', 'error');
    });

    socket.on('mechanic_update', (data) => {
      console.log('🔧 Mechanic update received:', data);
      updateMechanicStatus(data);
    });

    socket.on('service_request', (data) => {
      console.log('🚨 Service request received:', data);
      handleServiceRequest(data);
    });

  } catch (error) {
    console.error('❌ Error initializing Socket.io:', error);
  }
}

// Stripe Integration for Payments
function initStripe() {
  console.log('💳 Initializing Stripe...');

  try {
    if (typeof Stripe !== 'undefined') {
      const stripe = Stripe(API_CONFIG.STRIPE_PUBLISHABLE_KEY);
      window.stripe = stripe;
      console.log('✅ Stripe initialized successfully');
    } else {
      console.warn('⚠️ Stripe not loaded');
    }
  } catch (error) {
    console.error('❌ Error initializing Stripe:', error);
  }
}

// Twilio Integration for SMS/Voice
function initTwilio() {
  console.log('📞 Initializing Twilio...');

  try {
    if (typeof Twilio !== 'undefined') {
      console.log('✅ Twilio SDK loaded');
    } else {
      console.warn('⚠️ Twilio SDK not loaded');
    }
  } catch (error) {
    console.error('❌ Error initializing Twilio:', error);
  }
}

// Request service from mechanic
function requestService(mechanicName, mechanicPhone) {
  console.log('🚨 Requesting service from:', mechanicName);

  if (!currentPosition) {
    showNotification('Please get your location first', 'error');
    return;
  }

  // Send service request via Socket.io
  if (socket) {
    socket.emit('service_request', {
      mechanicName: mechanicName,
      mechanicPhone: mechanicPhone,
      customerLocation: currentPosition,
      timestamp: new Date().toISOString()
    });
  }

  // Show service request modal
  openServiceRequest();

  showNotification(`Service request sent to ${mechanicName}`, 'success');
}

// Handle incoming service request
function handleServiceRequest(data) {
  const notification = `
    <div style="padding: 15px;">
      <h3 style="margin: 0 0 10px 0; color: #ef4444;">🚨 Emergency Service Request</h3>
      <p style="margin: 5px 0;"><strong>Customer:</strong> ${data.customerName || 'Anonymous'}</p>
      <p style="margin: 5px 0;"><strong>Location:</strong> ${data.customerLocation.lat.toFixed(6)}, ${data.customerLocation.lng.toFixed(6)}</p>
      <p style="margin: 5px 0;"><strong>Issue:</strong> ${data.issue || 'Vehicle breakdown'}</p>
      <div style="margin-top: 15px;">
        <button onclick="acceptServiceRequest('${data.id}')" style="background: #10b981; color: white; border: none; padding: 8px 16px; border-radius: 5px; margin-right: 10px; cursor: pointer;">
          Accept
        </button>
        <button onclick="declineServiceRequest('${data.id}')" style="background: #ef4444; color: white; border: none; padding: 8px 16px; border-radius: 5px; cursor: pointer;">
          Decline
        </button>
      </div>
    </div>
  `;

  showNotification(notification, 'info', 10000);
}

// Accept service request
function acceptServiceRequest(requestId) {
  console.log('✅ Accepting service request:', requestId);

  if (socket) {
    socket.emit('accept_service_request', { requestId: requestId });
  }

  showNotification('Service request accepted! Heading to customer location.', 'success');

  // Calculate route to customer
  if (currentPosition) {
    // This would be the mechanic's location
    const mechanicLocation = { lat: currentPosition.lat + 0.01, lng: currentPosition.lng + 0.01 };
    calculateRoute(mechanicLocation, currentPosition);
  }
}

// Decline service request
function declineServiceRequest(requestId) {
  console.log('❌ Declining service request:', requestId);

  if (socket) {
    socket.emit('decline_service_request', { requestId: requestId });
  }

  showNotification('Service request declined.', 'info');
}

// Update mechanic status
function updateMechanicStatus(data) {
  console.log('🔧 Updating mechanic status:', data);

  // Update mechanic markers on map
  markers.forEach(marker => {
    if (marker.type === 'mechanic' && marker.mechanicId === data.mechanicId) {
      // Update marker appearance based on status
      if (data.status === 'busy') {
        marker.setIcon({
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
            <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
              <circle cx="16" cy="16" r="12" fill="#f59e0b" stroke="#ffffff" stroke-width="2"/>
              <path d="M8 12h16v8H8z" fill="#ffffff"/>
              <circle cx="12" cy="16" r="1" fill="#f59e0b"/>
              <circle cx="20" cy="16" r="1" fill="#f59e0b"/>
            </svg>
          `),
          scaledSize: new google.maps.Size(32, 32),
          anchor: new google.maps.Point(16, 16)
        });
      }
    }
  });
}

// Setup event listeners
function setupEventListeners() {
  // Get location button
  const getLocationBtn = document.getElementById('getLocation');
  if (getLocationBtn) {
    getLocationBtn.addEventListener('click', getCurrentLocation);
  }

  // Track vehicle button
  const trackVehicleBtn = document.getElementById('trackVehicle');
  if (trackVehicleBtn) {
    trackVehicleBtn.addEventListener('click', () => {
      if (currentPosition) {
        console.log('🚗 Starting vehicle tracking...');
        showNotification('Vehicle tracking started', 'success');
        // In a real app, this would start continuous GPS tracking
      } else {
        showNotification('Please get your location first', 'error');
      }
    });
  }

  // Find mechanics button
  const findMechanicsBtn = document.getElementById('findMechanics');
  if (findMechanicsBtn) {
    findMechanicsBtn.addEventListener('click', () => {
      if (currentPosition) {
        findNearbyMechanics(currentPosition);
        showNotification('Searching for nearby mechanics...', 'info');
      } else {
        showNotification('Please get your location first', 'error');
      }
    });
  }
}

// Map styles for a modern dark theme
function getMapStyles() {
  return [
    {
      "elementType": "geometry",
      "stylers": [{ "color": "#1e293b" }]
    },
    {
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#cbd5e1" }]
    },
    {
      "elementType": "labels.text.stroke",
      "stylers": [{ "color": "#0f172a" }]
    },
    {
      "featureType": "administrative",
      "elementType": "geometry.fill",
      "stylers": [{ "color": "#334155" }]
    },
    {
      "featureType": "landscape",
      "elementType": "geometry",
      "stylers": [{ "color": "#334155" }]
    },
    {
      "featureType": "poi",
      "elementType": "geometry",
      "stylers": [{ "color": "#475569" }]
    },
    {
      "featureType": "road",
      "elementType": "geometry",
      "stylers": [{ "color": "#475569" }]
    },
    {
      "featureType": "road",
      "elementType": "geometry.stroke",
      "stylers": [{ "color": "#64748b" }]
    },
    {
      "featureType": "road",
      "elementType": "labels.text.fill",
      "stylers": [{ "color": "#cbd5e1" }]
    },
    {
      "featureType": "transit",
      "elementType": "geometry",
      "stylers": [{ "color": "#475569" }]
    },
    {
      "featureType": "water",
      "elementType": "geometry",
      "stylers": [{ "color": "#0ea5e9" }]
    }
  ];
}

// Export functions for use in other scripts
window.APIIntegrations = {
  getCurrentLocation,
  findNearbyMechanics,
  requestService,
  calculateRoute,
  getWeatherData
};

console.log('🚀 API Integrations module loaded'); 