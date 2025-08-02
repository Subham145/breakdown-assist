// All initialization will be moved to DOMContentLoaded

// Test if functions are available globally
console.log('Script loading...');
console.log('openLogin function available:', typeof openLogin);
console.log('openCustomerRegister function available:', typeof openCustomerRegister);
console.log('openServiceRequest function available:', typeof openServiceRequest);

// Navbar background change on scroll - optimized with requestAnimationFrame
let ticking = false;
window.addEventListener('scroll', () => {
  if (!ticking) {
    requestAnimationFrame(() => {
      const navbar = document.querySelector('.navbar');
      if (window.scrollY > 100) {
        navbar.style.background = 'rgba(15, 23, 42, 0.98)';
        navbar.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.3)';
      } else {
        navbar.style.background = 'rgba(15, 23, 42, 0.95)';
        navbar.style.boxShadow = 'none';
      }
      ticking = false;
    });
    ticking = true;
  }
});

// Scroll animations
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, observerOptions);

// Observe elements for animation
document.addEventListener('DOMContentLoaded', () => {
  const animateElements = document.querySelectorAll('.feature-card, .about-content, .contact-content, .stats');
  animateElements.forEach(el => {
    el.classList.add('fade-in');
    observer.observe(el);
  });
});

// Form handling will be moved to DOMContentLoaded

// Newsletter form handling
const newsletterForm = document.querySelector('.newsletter-form');
if (newsletterForm) {
  newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = newsletterForm.querySelector('input[type="email"]').value;

    if (!email || !isValidEmail(email)) {
      showNotification('Please enter a valid email address', 'error');
      return;
    }

    showNotification('Thank you for subscribing to our newsletter!', 'success');
    newsletterForm.reset();
  });
}

// Email validation
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Notification system
function showNotification(message, type = 'info') {
  // Remove existing notifications
  const existingNotification = document.querySelector('.notification');
  if (existingNotification) {
    existingNotification.remove();
  }

  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-message">${message}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;

  // Add styles
  notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        z-index: 10000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
        max-width: 400px;
    `;

  // Add to page
  document.body.appendChild(notification);

  // Animate in
  setTimeout(() => {
    notification.style.transform = 'translateX(0)';
  }, 100);

  // Close button functionality
  const closeBtn = notification.querySelector('.notification-close');
  closeBtn.addEventListener('click', () => {
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => notification.remove(), 300);
  });

  // Auto remove after 5 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.style.transform = 'translateX(100%)';
      setTimeout(() => notification.remove(), 300);
    }
  }, 5000);
}

// Button click animations
document.querySelectorAll('.btn').forEach(button => {
  button.addEventListener('click', function (e) {
    // Create ripple effect
    const ripple = document.createElement('span');
    const rect = this.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            transform: scale(0);
            animation: ripple 0.6s linear;
            pointer-events: none;
        `;

    this.style.position = 'relative';
    this.style.overflow = 'hidden';
    this.appendChild(ripple);

    setTimeout(() => ripple.remove(), 600);
  });
});

// Add ripple animation to CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Removed parallax effect for better performance
// window.addEventListener('scroll', () => {
//   const scrolled = window.pageYOffset;
//   const hero = document.querySelector('.hero');
//   if (hero) {
//     const rate = scrolled * -0.5;
//     hero.style.transform = `translateY(${rate}px)`;
//   }
// });

// Counter animation for stats
function animateCounters() {
  const counters = document.querySelectorAll('.stat h3');
  counters.forEach(counter => {
    const target = parseInt(counter.textContent);
    const increment = target / 100;
    let current = 0;

    const updateCounter = () => {
      if (current < target) {
        current += increment;
        counter.textContent = Math.ceil(current) + (counter.textContent.includes('+') ? '+' : '') + (counter.textContent.includes('%') ? '%' : '');
        requestAnimationFrame(updateCounter);
      } else {
        counter.textContent = target + (counter.textContent.includes('+') ? '+' : '') + (counter.textContent.includes('%') ? '%' : '');
      }
    };

    updateCounter();
  });
}

// Trigger counter animation when stats section is visible
const statsSection = document.querySelector('.stats');
if (statsSection) {
  const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounters();
        statsObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  statsObserver.observe(statsSection);
}

// Floating cards hover effect
document.querySelectorAll('.floating-card').forEach(card => {
  card.addEventListener('mouseenter', () => {
    card.style.transform = 'scale(1.05) translateY(-10px)';
    card.style.boxShadow = '0 20px 40px rgba(0, 0, 0, 0.4)';
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
    card.style.boxShadow = '';
  });
});

// Feature cards hover effect
document.querySelectorAll('.feature-card').forEach(card => {
  card.addEventListener('mouseenter', () => {
    card.style.transform = 'translateY(-10px) scale(1.02)';
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
});

// Image lazy loading
function lazyLoadImages() {
  const images = document.querySelectorAll('img[src]');
  const imageObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        img.style.opacity = '0';
        img.style.transition = 'opacity 0.5s ease';

        img.onload = () => {
          img.style.opacity = '1';
        };

        observer.unobserve(img);
      }
    });
  });

  images.forEach(img => {
    imageObserver.observe(img);
  });
}

// Initialize lazy loading
document.addEventListener('DOMContentLoaded', lazyLoadImages);

// Loading animation
window.addEventListener('load', () => {
  document.body.classList.add('loaded');
  // Remove loading class to enable pointer events
  document.body.classList.remove('loading');
});

// Add loading class to body
document.body.classList.add('loading');

// Fallback to remove loading class after 3 seconds
setTimeout(() => {
  document.body.classList.remove('loading');
}, 3000);

// Typing effect for hero title
function typeWriter(element, text, speed = 100) {
  let i = 0;
  element.innerHTML = '';

  function type() {
    if (i < text.length) {
      element.innerHTML += text.charAt(i);
      i++;
      setTimeout(type, speed);
    }
  }

  type();
}

// Initialize typing effect when page loads
document.addEventListener('DOMContentLoaded', () => {
  const heroTitle = document.querySelector('.hero-title');
  if (heroTitle) {
    const originalText = heroTitle.textContent;
    setTimeout(() => {
      typeWriter(heroTitle, originalText, 50);
    }, 1000);
  }
});

// Scroll to top functionality
const scrollToTopBtn = document.createElement('button');
scrollToTopBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
scrollToTopBtn.className = 'scroll-to-top';
scrollToTopBtn.style.cssText = `
    position: fixed;
    bottom: 30px;
    right: 30px;
    width: 50px;
    height: 50px;
    background: #60a5fa;
    color: white;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    opacity: 0;
    visibility: hidden;
    transition: all 0.3s ease;
    z-index: 1000;
    box-shadow: 0 4px 12px rgba(96, 165, 250, 0.3);
`;

document.body.appendChild(scrollToTopBtn);

// Show/hide scroll to top button - optimized with requestAnimationFrame
let scrollTopTicking = false;
window.addEventListener('scroll', () => {
  if (!scrollTopTicking) {
    requestAnimationFrame(() => {
      if (window.pageYOffset > 300) {
        scrollToTopBtn.style.opacity = '1';
        scrollToTopBtn.style.visibility = 'visible';
      } else {
        scrollToTopBtn.style.opacity = '0';
        scrollToTopBtn.style.visibility = 'hidden';
      }
      scrollTopTicking = false;
    });
    scrollTopTicking = true;
  }
});

// Scroll to top functionality
scrollToTopBtn.addEventListener('click', () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
});

// Add hover effect to scroll to top button
scrollToTopBtn.addEventListener('mouseenter', () => {
  scrollToTopBtn.style.transform = 'scale(1.1)';
  scrollToTopBtn.style.background = '#3b82f6';
});

scrollToTopBtn.addEventListener('mouseleave', () => {
  scrollToTopBtn.style.transform = 'scale(1)';
  scrollToTopBtn.style.background = '#60a5fa';
});

// Image preloading for better performance
function preloadImages() {
  const imageUrls = [
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2072&q=80',
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2071&q=80',
    'https://images.unsplash.com/photo-1551650975-87deedd944c3?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1974&q=80'
  ];

  imageUrls.forEach(url => {
    const img = new Image();
    img.src = url;
  });
}

// Initialize image preloading
document.addEventListener('DOMContentLoaded', preloadImages);

// Modal functionality - will be initialized after DOM loads

// Open modal functions
function openLogin() {
  console.log('openLogin function called');
  try {
    const modal = document.getElementById('loginModal');
    if (modal) {
      modal.style.display = 'block';
      modal.style.zIndex = '9999';
      document.body.style.overflow = 'hidden';
      console.log('Login modal opened successfully');
      console.log('Modal display:', modal.style.display);
      console.log('Modal z-index:', modal.style.zIndex);
    } else {
      console.error('Login modal element not found');
    }
  } catch (error) {
    console.error('Error opening login modal:', error);
  }
}

function openCustomerRegister() {
  console.log('openCustomerRegister function called');
  try {
    const modal = document.getElementById('customerRegisterModal');
    if (modal) {
      modal.style.display = 'block';
      modal.style.zIndex = '9999';
      document.body.style.overflow = 'hidden';
      console.log('Customer register modal opened successfully');
      console.log('Modal display:', modal.style.display);
      console.log('Modal z-index:', modal.style.zIndex);
    } else {
      console.error('Customer register modal element not found');
    }
  } catch (error) {
    console.error('Error opening customer register modal:', error);
  }
}

function openMechanicRegister() {
  console.log('openMechanicRegister function called');
  try {
    const modal = document.getElementById('mechanicRegisterModal');
    if (modal) {
      modal.style.display = 'block';
      document.body.style.overflow = 'hidden';
      console.log('Mechanic register modal opened successfully');
    } else {
      console.error('Mechanic register modal element not found');
    }
  } catch (error) {
    console.error('Error opening mechanic register modal:', error);
  }
}

function openServiceRequest() {
  console.log('openServiceRequest function called');
  try {
    const modal = document.getElementById('serviceRequestModal');
    if (modal) {
      modal.style.display = 'block';
      modal.style.zIndex = '9999';
      document.body.style.overflow = 'hidden';
      console.log('Service request modal opened successfully');
      console.log('Modal display:', modal.style.display);
      console.log('Modal z-index:', modal.style.zIndex);
    } else {
      console.error('Service request modal element not found');
    }
  } catch (error) {
    console.error('Error opening service request modal:', error);
  }
}

function openRegister() {
  // Default to customer registration
  openCustomerRegister();
}

// Close modal function
function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
  }
}

// Modal event listeners will be initialized after DOM loads

// Form submissions
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded, initializing all components...');

  // Test if functions are accessible
  console.log('openLogin function exists:', typeof openLogin);
  console.log('openCustomerRegister function exists:', typeof openCustomerRegister);
  console.log('openServiceRequest function exists:', typeof openServiceRequest);

  // Mobile Navigation Toggle
  const hamburger = document.querySelector('.hamburger');
  const navMenu = document.querySelector('.nav-menu');

  if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      navMenu.classList.toggle('active');
    });
  }

  // Close mobile menu when clicking on a link
  document.querySelectorAll('.nav-link').forEach(n => n.addEventListener('click', () => {
    if (hamburger && navMenu) {
      hamburger.classList.remove('active');
      navMenu.classList.remove('active');
    }
  }));

  // Smooth scrolling for navigation links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });
  });

  // Contact form handling
  const contactForm = document.querySelector('.contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      // Get form data
      const formData = new FormData(contactForm);
      const name = contactForm.querySelector('input[type="text"]').value;
      const email = contactForm.querySelector('input[type="email"]').value;
      const message = contactForm.querySelector('textarea').value;

      // Simple validation
      if (!name || !email || !message) {
        showNotification('Please fill in all fields', 'error');
        return;
      }

      if (!isValidEmail(email)) {
        showNotification('Please enter a valid email address', 'error');
        return;
      }

      // Simulate form submission
      showNotification('Message sent successfully! We\'ll get back to you soon.', 'success');
      contactForm.reset();
    });
  }

  // Initialize modal event listeners
  const modals = document.querySelectorAll('.modal');
  const closeButtons = document.querySelectorAll('.close');

  // Close modal when clicking on close button
  closeButtons.forEach(button => {
    button.addEventListener('click', () => {
      const modal = button.closest('.modal');
      if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
      }
    });
  });

  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    modals.forEach(modal => {
      if (e.target === modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
      }
    });
  });

  // Close modal with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      modals.forEach(modal => {
        if (modal.style.display === 'block') {
          modal.style.display = 'none';
          document.body.style.overflow = 'auto';
        }
      });
    }
  });

  // Login form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      const userType = document.getElementById('userType').value;

      if (!email || !password) {
        showNotification('Please fill in all fields', 'error');
        return;
      }

      // Simulate login
      showNotification(`Logging in as ${userType}...`, 'success');
      setTimeout(() => {
        closeModal('loginModal');
        showNotification('Login successful!', 'success');
      }, 1500);
    });
  }

  // Customer registration form
  const customerRegisterForm = document.getElementById('customerRegisterForm');
  if (customerRegisterForm) {
    customerRegisterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(customerRegisterForm);
      const requiredFields = ['customerName', 'customerEmail', 'customerPhone', 'customerPassword', 'vehicleType', 'vehicleBrand', 'vehicleModel', 'registrationNumber'];

      let isValid = true;
      requiredFields.forEach(field => {
        const value = document.getElementById(field).value;
        if (!value) {
          isValid = false;
        }
      });

      if (!isValid) {
        showNotification('Please fill in all required fields', 'error');
        return;
      }

      // Simulate registration
      showNotification('Registering customer account...', 'success');
      setTimeout(() => {
        closeModal('customerRegisterModal');
        showNotification('Registration successful! Welcome to Breakdown Assist!', 'success');
      }, 1500);
    });
  }

  // Mechanic registration form
  const mechanicRegisterForm = document.getElementById('mechanicRegisterForm');
  if (mechanicRegisterForm) {
    mechanicRegisterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(mechanicRegisterForm);
      const requiredFields = ['mechanicName', 'mechanicEmail', 'mechanicPhone', 'mechanicPassword', 'garageName', 'experience'];

      let isValid = true;
      requiredFields.forEach(field => {
        const value = document.getElementById(field).value;
        if (!value) {
          isValid = false;
        }
      });

      if (!isValid) {
        showNotification('Please fill in all required fields', 'error');
        return;
      }

      // Simulate registration
      showNotification('Registering mechanic account...', 'success');
      setTimeout(() => {
        closeModal('mechanicRegisterModal');
        showNotification('Registration successful! Welcome to Breakdown Assist!', 'success');
      }, 1500);
    });
  }

  // Service request form
  const serviceRequestForm = document.getElementById('serviceRequestForm');
  if (serviceRequestForm) {
    serviceRequestForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const serviceType = document.getElementById('serviceType').value;
      const description = document.getElementById('serviceDescription').value;
      const location = document.getElementById('serviceLocation').value;
      const paymentMethod = document.getElementById('paymentMethod').value;

      if (!serviceType || !description || !location) {
        showNotification('Please fill in all required fields', 'error');
        return;
      }

      // Simulate service request
      showNotification('Processing service request...', 'success');
      setTimeout(() => {
        closeModal('serviceRequestModal');
        showNotification('Service request submitted successfully! A mechanic will contact you shortly.', 'success');
      }, 1500);
    });
  }
});

// Add click handlers for login button in navigation
document.addEventListener('DOMContentLoaded', () => {
  const loginBtn = document.querySelector('.login-btn');
  if (loginBtn) {
    loginBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openLogin();
    });
  }
}); 