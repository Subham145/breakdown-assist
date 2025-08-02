// Debug script to test modal functionality
console.log('Debug script loaded');

// Test if functions are available
window.testModalFunctions = function () {
  console.log('Testing modal functions...');

  if (typeof openLogin === 'function') {
    console.log('✅ openLogin function exists');
  } else {
    console.log('❌ openLogin function not found');
  }

  if (typeof openCustomerRegister === 'function') {
    console.log('✅ openCustomerRegister function exists');
  } else {
    console.log('❌ openCustomerRegister function not found');
  }

  if (typeof openMechanicRegister === 'function') {
    console.log('✅ openMechanicRegister function exists');
  } else {
    console.log('❌ openMechanicRegister function not found');
  }

  if (typeof openServiceRequest === 'function') {
    console.log('✅ openServiceRequest function exists');
  } else {
    console.log('❌ openServiceRequest function not found');
  }

  // Test if modals exist
  const loginModal = document.getElementById('loginModal');
  const customerModal = document.getElementById('customerRegisterModal');
  const mechanicModal = document.getElementById('mechanicRegisterModal');
  const serviceModal = document.getElementById('serviceRequestModal');

  console.log('Modal elements:', {
    loginModal: !!loginModal,
    customerModal: !!customerModal,
    mechanicModal: !!mechanicModal,
    serviceModal: !!serviceModal
  });
};

// Run test when page loads
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded, running debug test...');
  setTimeout(testModalFunctions, 1000);
}); 