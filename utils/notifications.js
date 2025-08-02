const twilio = require('twilio');
const nodemailer = require('nodemailer');

// Initialize Twilio client (only if credentials are provided)
let twilioClient = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  try {
    twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  } catch (error) {
    console.log('Twilio initialization failed:', error.message);
    twilioClient = null;
  }
}

// Initialize Nodemailer transporter (only if credentials are provided)
let transporter = null;
if (process.env.SMTP_USER && process.env.SMTP_PASS) {
  try {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  } catch (error) {
    console.log('Nodemailer initialization failed:', error.message);
    transporter = null;
  }
}

// Send SMS
const sendSMS = async (to, message) => {
  try {
    if (!twilioClient) {
      console.log('SMS (Twilio not configured):', { to, message });
      return true; // Mock success for development
    }

    const result = await twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${to}` // Assuming Indian numbers
    });

    console.log('SMS sent successfully:', result.sid);
    return true;
  } catch (error) {
    console.error('SMS sending failed:', error);
    throw error;
  }
};

// Send Email
const sendEmail = async (to, subject, htmlContent) => {
  try {
    if (!transporter) {
      console.log('Email (SMTP not configured):', { to, subject });
      return true; // Mock success for development
    }

    const mailOptions = {
      from: process.env.SMTP_USER,
      to: to,
      subject: subject,
      html: htmlContent
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', result.messageId);
    return true;
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

// Send OTP SMS
const sendOTP = async (phone, otp) => {
  const message = `Your Breakdown Assist verification code is: ${otp}. Valid for 10 minutes. Do not share this code with anyone.`;
  return await sendSMS(phone, message);
};

// Send service request notification to mechanic
const sendServiceRequestNotification = async (mechanicPhone, serviceDetails) => {
  const message = `New service request received! Service ID: ${serviceDetails.serviceId}. Vehicle: ${serviceDetails.vehicle.brand} ${serviceDetails.vehicle.model}. Location: ${serviceDetails.location.address.city}. Please check your app for details.`;
  return await sendSMS(mechanicPhone, message);
};

// Send service accepted notification to customer
const sendServiceAcceptedNotification = async (customerPhone, mechanicName, estimatedTime) => {
  const message = `Great news! ${mechanicName} has accepted your service request. Estimated arrival time: ${estimatedTime}. Track your mechanic in the app.`;
  return await sendSMS(customerPhone, message);
};

// Send service completed notification to customer
const sendServiceCompletedNotification = async (customerPhone, serviceId, amount) => {
  const message = `Your service (${serviceId}) has been completed successfully. Total amount: ₹${amount}. Please rate your experience in the app.`;
  return await sendSMS(customerPhone, message);
};

// Send payment confirmation
const sendPaymentConfirmation = async (customerPhone, serviceId, amount, paymentMethod) => {
  const message = `Payment of ₹${amount} for service ${serviceId} has been received via ${paymentMethod}. Thank you for using Breakdown Assist!`;
  return await sendSMS(customerPhone, message);
};

// Send welcome email
const sendWelcomeEmail = async (email, name, userType) => {
  const subject = `Welcome to Breakdown Assist, ${name}!`;
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Welcome to Breakdown Assist!</h2>
      <p>Hi ${name},</p>
      <p>Thank you for joining Breakdown Assist! We're excited to have you on board.</p>
      <p>Your account has been created successfully as a <strong>${userType}</strong>.</p>
      <p>Here's what you can do:</p>
      <ul>
        <li>Request emergency roadside assistance</li>
        <li>Track mechanics in real-time</li>
        <li>Make secure payments</li>
        <li>Rate and review services</li>
      </ul>
      <p>If you have any questions, feel free to contact our support team.</p>
      <p>Best regards,<br>The Breakdown Assist Team</p>
    </div>
  `;
  
  return await sendEmail(email, subject, htmlContent);
};

// Send mechanic verification email
const sendMechanicVerificationEmail = async (email, name) => {
  const subject = 'Complete Your Mechanic Verification - Breakdown Assist';
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Complete Your Verification</h2>
      <p>Hi ${name},</p>
      <p>Thank you for registering as a mechanic with Breakdown Assist!</p>
      <p>To start receiving service requests, please complete your verification by uploading the following documents:</p>
      <ul>
        <li>Aadhar Card</li>
        <li>PAN Card</li>
        <li>Driving License</li>
        <li>Garage License (if applicable)</li>
      </ul>
      <p>Once verified, you'll be able to:</p>
      <ul>
        <li>Receive service requests</li>
        <li>Set your availability</li>
        <li>Track your earnings</li>
        <li>Manage your services</li>
      </ul>
      <p>Our team will review your documents within 24-48 hours.</p>
      <p>Best regards,<br>The Breakdown Assist Team</p>
    </div>
  `;
  
  return await sendEmail(email, subject, htmlContent);
};

// Send password reset email
const sendPasswordResetEmail = async (email, resetLink) => {
  const subject = 'Password Reset Request - Breakdown Assist';
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Password Reset Request</h2>
      <p>You have requested to reset your password for your Breakdown Assist account.</p>
      <p>Click the button below to reset your password:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetLink}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a>
      </div>
      <p>This link will expire in 1 hour for security reasons.</p>
      <p>If you didn't request this password reset, please ignore this email.</p>
      <p>Best regards,<br>The Breakdown Assist Team</p>
    </div>
  `;
  
  return await sendEmail(email, subject, htmlContent);
};

// Send service reminder
const sendServiceReminder = async (customerPhone, serviceId, mechanicName) => {
  const message = `Reminder: Your service ${serviceId} with ${mechanicName} is scheduled. Please ensure your vehicle is accessible.`;
  return await sendSMS(customerPhone, message);
};

// Send mechanic earnings notification
const sendEarningsNotification = async (mechanicPhone, amount, period) => {
  const message = `Your earnings for ${period}: ₹${amount}. Keep up the great work! Thank you for being part of Breakdown Assist.`;
  return await sendSMS(mechanicPhone, message);
};

// Send promotional SMS
const sendPromotionalSMS = async (phone, message) => {
  return await sendSMS(phone, message);
};

// Send promotional email
const sendPromotionalEmail = async (email, subject, content) => {
  return await sendEmail(email, subject, content);
};

module.exports = {
  sendSMS,
  sendEmail,
  sendOTP,
  sendServiceRequestNotification,
  sendServiceAcceptedNotification,
  sendServiceCompletedNotification,
  sendPaymentConfirmation,
  sendWelcomeEmail,
  sendMechanicVerificationEmail,
  sendPasswordResetEmail,
  sendServiceReminder,
  sendEarningsNotification,
  sendPromotionalSMS,
  sendPromotionalEmail
}; 