// Service Worker for Breakdown Assist PWA
const CACHE_NAME = 'breakdown-assist-v1.0.0';
const STATIC_CACHE = 'static-v1';
const DYNAMIC_CACHE = 'dynamic-v1';

// Files to cache immediately
const STATIC_FILES = [
  '/',
  '/index.html',
  '/styles.css',
  '/script.js',
  '/api-integrations.js',
  '/manifest.json',
  '/favicon.ico',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
  'https://maps.googleapis.com/maps/api/js?key=YOUR_GOOGLE_MAPS_API_KEY&libraries=places,geometry',
  'https://js.stripe.com/v3/',
  'https://sdk.twilio.com/js/client/releases/2.22.0/twilio.min.js',
  'https://cdn.socket.io/4.7.2/socket.io.min.js'
];

// Install event - cache static files
self.addEventListener('install', (event) => {
  console.log('🚀 Service Worker installing...');

  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('📦 Caching static files...');
        return cache.addAll(STATIC_FILES);
      })
      .then(() => {
        console.log('✅ Static files cached successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('❌ Error caching static files:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('🔄 Service Worker activating...');

  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('🗑️ Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('✅ Service Worker activated');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache or network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Handle API requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request));
    return;
  }

  // Handle static files
  if (isStaticFile(url.pathname)) {
    event.respondWith(handleStaticFile(request));
    return;
  }

  // Handle external resources
  if (isExternalResource(url.href)) {
    event.respondWith(handleExternalResource(request));
    return;
  }

  // Default: try network first, fallback to cache
  event.respondWith(
    fetch(request)
      .then((response) => {
        // Cache successful responses
        if (response.status === 200) {
          const responseClone = response.clone();
          caches.open(DYNAMIC_CACHE)
            .then((cache) => {
              cache.put(request, responseClone);
            });
        }
        return response;
      })
      .catch(() => {
        // Fallback to cache
        return caches.match(request);
      })
  );
});

// Handle API requests with network-first strategy
function handleApiRequest(request) {
  return fetch(request)
    .then((response) => {
      // Cache successful API responses
      if (response.status === 200) {
        const responseClone = response.clone();
        caches.open(DYNAMIC_CACHE)
          .then((cache) => {
            cache.put(request, responseClone);
          });
      }
      return response;
    })
    .catch(() => {
      // Return cached API response if available
      return caches.match(request)
        .then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // Return offline response for API calls
          return new Response(
            JSON.stringify({
              success: false,
              message: 'You are offline. Please check your connection.',
              offline: true
            }),
            {
              status: 503,
              statusText: 'Service Unavailable',
              headers: {
                'Content-Type': 'application/json'
              }
            }
          );
        });
    });
}

// Handle static files with cache-first strategy
function handleStaticFile(request) {
  return caches.match(request)
    .then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(request)
        .then((response) => {
          if (response.status === 200) {
            const responseClone = response.clone();
            caches.open(STATIC_CACHE)
              .then((cache) => {
                cache.put(request, responseClone);
              });
          }
          return response;
        });
    });
}

// Handle external resources
function handleExternalResource(request) {
  return fetch(request)
    .catch(() => {
      // Return offline placeholder for external resources
      if (request.url.includes('maps.googleapis.com')) {
        return new Response(
          '<div style="padding: 20px; text-align: center; color: #666;">Map unavailable offline</div>',
          {
            status: 200,
            headers: { 'Content-Type': 'text/html' }
          }
        );
      }
      return new Response('', { status: 404 });
    });
}

// Check if file is static
function isStaticFile(pathname) {
  const staticExtensions = ['.html', '.css', '.js', '.json', '.ico', '.png', '.jpg', '.jpeg', '.gif', '.svg'];
  return staticExtensions.some(ext => pathname.endsWith(ext));
}

// Check if resource is external
function isExternalResource(url) {
  return !url.startsWith(self.location.origin);
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('🔄 Background sync triggered:', event.tag);

  if (event.tag === 'service-request') {
    event.waitUntil(syncServiceRequests());
  }

  if (event.tag === 'location-update') {
    event.waitUntil(syncLocationUpdates());
  }
});

// Sync service requests when back online
function syncServiceRequests() {
  return new Promise((resolve) => {
    // Get pending requests from IndexedDB
    // Send them to the server
    console.log('📤 Syncing service requests...');
    resolve();
  });
}

// Sync location updates when back online
function syncLocationUpdates() {
  return new Promise((resolve) => {
    // Get pending location updates from IndexedDB
    // Send them to the server
    console.log('📍 Syncing location updates...');
    resolve();
  });
}

// Push notifications
self.addEventListener('push', (event) => {
  console.log('📱 Push notification received');

  const options = {
    body: event.data ? event.data.text() : 'New notification from Breakdown Assist',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'accept',
        title: 'Accept',
        icon: '/icons/accept-96x96.png'
      },
      {
        action: 'decline',
        title: 'Decline',
        icon: '/icons/decline-96x96.png'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification('Breakdown Assist', options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('👆 Notification clicked:', event.action);

  event.notification.close();

  if (event.action === 'accept') {
    // Handle accept action
    event.waitUntil(
      clients.openWindow('/?action=accept-service')
    );
  } else if (event.action === 'decline') {
    // Handle decline action
    event.waitUntil(
      clients.openWindow('/?action=decline-service')
    );
  } else {
    // Default action - open the app
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Handle app installation
self.addEventListener('beforeinstallprompt', (event) => {
  console.log('📱 App install prompt available');
  // Store the event for later use
  self.deferredPrompt = event;
});

console.log('🚀 Service Worker loaded successfully'); 