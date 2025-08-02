// Debug script to help identify console errors
console.log('🔍 Debug Console Script Loaded');

// Monitor for 404 errors and other issues
const originalFetch = window.fetch;
window.fetch = function (...args) {
  console.log('🌐 Fetch request:', args[0]);
  return originalFetch.apply(this, args).catch(error => {
    console.error('❌ Fetch error:', error);
    return Promise.reject(error);
  });
};

// Monitor for script loading errors
window.addEventListener('error', function (e) {
  console.error('🚨 Script/Resource Error:', {
    message: e.message,
    filename: e.filename,
    lineno: e.lineno,
    colno: e.colno,
    error: e.error
  });
});

// Monitor for unhandled promise rejections
window.addEventListener('unhandledrejection', function (e) {
  console.error('💥 Unhandled Promise Rejection:', e.reason);
});

// Check if all required elements exist
document.addEventListener('DOMContentLoaded', function () {
  console.log('📋 Checking for required elements...');

  const requiredElements = [
    'loginModal',
    'customerRegisterModal',
    'mechanicRegisterModal',
    'serviceRequestModal'
  ];

  requiredElements.forEach(id => {
    const element = document.getElementById(id);
    if (element) {
      console.log(`✅ ${id} found`);
    } else {
      console.error(`❌ ${id} NOT FOUND`);
    }
  });

  // Check if all required functions exist
  const requiredFunctions = [
    'openLogin',
    'openCustomerRegister',
    'openMechanicRegister',
    'openServiceRequest',
    'closeModal'
  ];

  requiredFunctions.forEach(funcName => {
    if (typeof window[funcName] === 'function') {
      console.log(`✅ ${funcName} function exists`);
    } else {
      console.error(`❌ ${funcName} function NOT FOUND`);
    }
  });

  console.log('🔍 Debug check complete');
});

// Monitor network requests
if ('performance' in window) {
  const observer = new PerformanceObserver((list) => {
    list.getEntries().forEach((entry) => {
      if (entry.entryType === 'resource') {
        if (entry.initiatorType === 'img' || entry.initiatorType === 'script' || entry.initiatorType === 'css') {
          if (entry.duration > 1000) {
            console.warn('🐌 Slow resource load:', entry.name, `${Math.round(entry.duration)}ms`);
          }
        }
      }
    });
  });

  observer.observe({ entryTypes: ['resource'] });
}

console.log('🔍 Debug Console Script Ready'); 