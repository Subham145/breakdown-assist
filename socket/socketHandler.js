const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');
const Service = require('../models/Service');

const socketHandler = (io) => {
  // Store connected users
  const connectedUsers = new Map();
  const connectedMechanics = new Map();

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      const { userId, userType } = decoded;

      let user = null;
      if (userType === 'customer') {
        user = await User.findById(userId);
      } else if (userType === 'mechanic') {
        user = await Mechanic.findById(userId);
      }

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = userId;
      socket.userType = userType;
      socket.user = user;
      next();
    } catch (error) {
      return next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userId} (${socket.userType})`);

    // Join user to their personal room
    socket.join(`user_${socket.userId}`);

    // Store connected user
    if (socket.userType === 'customer') {
      connectedUsers.set(socket.userId, {
        socketId: socket.id,
        user: socket.user,
        location: null
      });
    } else if (socket.userType === 'mechanic') {
      connectedMechanics.set(socket.userId, {
        socketId: socket.id,
        user: socket.user,
        location: null,
        isOnline: true,
        isAvailable: socket.user.isAvailable
      });
    }

    // Update mechanic online status
    if (socket.userType === 'mechanic') {
      socket.user.updateOnlineStatus(true);
    }

    // Handle location updates
    socket.on('update_location', async (data) => {
      try {
        const { latitude, longitude } = data;
        
        if (socket.userType === 'customer') {
          await socket.user.updateLocation(latitude, longitude);
          const userData = connectedUsers.get(socket.userId);
          if (userData) {
            userData.location = { latitude, longitude };
          }
        } else if (socket.userType === 'mechanic') {
          await socket.user.updateLocation(latitude, longitude);
          const mechanicData = connectedMechanics.get(socket.userId);
          if (mechanicData) {
            mechanicData.location = { latitude, longitude };
          }
        }

        socket.emit('location_updated', { success: true });
      } catch (error) {
        console.error('Location update error:', error);
        socket.emit('location_updated', { success: false, error: error.message });
      }
    });

    // Handle mechanic availability updates
    socket.on('update_availability', async (data) => {
      try {
        if (socket.userType !== 'mechanic') {
          return socket.emit('availability_updated', { success: false, error: 'Unauthorized' });
        }

        const { isAvailable } = data;
        await socket.user.updateAvailability(isAvailable);
        
        const mechanicData = connectedMechanics.get(socket.userId);
        if (mechanicData) {
          mechanicData.isAvailable = isAvailable;
        }

        socket.emit('availability_updated', { success: true, isAvailable });
      } catch (error) {
        console.error('Availability update error:', error);
        socket.emit('availability_updated', { success: false, error: error.message });
      }
    });

    // Handle service status updates
    socket.on('service_status_update', async (data) => {
      try {
        const { serviceId, status, additionalData } = data;
        
        const service = await Service.findOne({ serviceId });
        if (!service) {
          return socket.emit('service_update_error', { error: 'Service not found' });
        }

        // Check if user has access to this service
        if (socket.userType === 'customer' && service.customer.toString() !== socket.userId) {
          return socket.emit('service_update_error', { error: 'Access denied' });
        }
        if (socket.userType === 'mechanic' && service.mechanic.toString() !== socket.userId) {
          return socket.emit('service_update_error', { error: 'Access denied' });
        }

        await service.updateStatus(status);

        // Notify both customer and mechanic
        const customerRoom = `user_${service.customer}`;
        const mechanicRoom = `user_${service.mechanic}`;

        const updateData = {
          serviceId,
          status,
          timestamp: new Date(),
          updatedBy: socket.userType,
          additionalData
        };

        io.to(customerRoom).emit('service_updated', updateData);
        io.to(mechanicRoom).emit('service_updated', updateData);

        socket.emit('service_update_success', { serviceId, status });
      } catch (error) {
        console.error('Service status update error:', error);
        socket.emit('service_update_error', { error: error.message });
      }
    });

    // Handle new messages
    socket.on('send_message', async (data) => {
      try {
        const { serviceId, message } = data;
        
        const service = await Service.findOne({ serviceId });
        if (!service) {
          return socket.emit('message_error', { error: 'Service not found' });
        }

        // Check if user has access to this service
        if (socket.userType === 'customer' && service.customer.toString() !== socket.userId) {
          return socket.emit('message_error', { error: 'Access denied' });
        }
        if (socket.userType === 'mechanic' && service.mechanic.toString() !== socket.userId) {
          return socket.emit('message_error', { error: 'Access denied' });
        }

        await service.addMessage(socket.userType, message);

        const messageData = {
          serviceId,
          sender: socket.userType,
          message,
          timestamp: new Date(),
          senderName: socket.user.name
        };

        // Notify both customer and mechanic
        const customerRoom = `user_${service.customer}`;
        const mechanicRoom = `user_${service.mechanic}`;

        io.to(customerRoom).emit('new_message', messageData);
        io.to(mechanicRoom).emit('new_message', messageData);

        socket.emit('message_sent', { success: true });
      } catch (error) {
        console.error('Message sending error:', error);
        socket.emit('message_error', { error: error.message });
      }
    });

    // Handle mechanic tracking updates
    socket.on('update_tracking', async (data) => {
      try {
        if (socket.userType !== 'mechanic') {
          return socket.emit('tracking_error', { error: 'Unauthorized' });
        }

        const { serviceId, latitude, longitude } = data;
        
        const service = await Service.findOne({ serviceId });
        if (!service) {
          return socket.emit('tracking_error', { error: 'Service not found' });
        }

        if (service.mechanic.toString() !== socket.userId) {
          return socket.emit('tracking_error', { error: 'Access denied' });
        }

        service.tracking.mechanicLocation = {
          type: 'Point',
          coordinates: [longitude, latitude]
        };
        service.tracking.lastUpdated = new Date();

        await service.save();

        // Notify customer
        const customerRoom = `user_${service.customer}`;
        io.to(customerRoom).emit('mechanic_location_updated', {
          serviceId,
          location: { latitude, longitude },
          timestamp: new Date()
        });

        socket.emit('tracking_updated', { success: true });
      } catch (error) {
        console.error('Tracking update error:', error);
        socket.emit('tracking_error', { error: error.message });
      }
    });

    // Handle emergency alerts
    socket.on('emergency_alert', async (data) => {
      try {
        const { latitude, longitude, description, vehicleInfo } = data;
        
        if (socket.userType !== 'customer') {
          return socket.emit('emergency_error', { error: 'Unauthorized' });
        }

        // Find nearby mechanics
        const nearbyMechanics = await Mechanic.find({
          isVerified: true,
          isActive: true,
          isOnline: true,
          isAvailable: true,
          currentLocation: {
            $near: {
              $geometry: {
                type: 'Point',
                coordinates: [longitude, latitude]
              },
              $maxDistance: 20 * 1000 // 20km radius
            }
          }
        }).limit(10);

        // Notify nearby mechanics
        nearbyMechanics.forEach(mechanic => {
          const mechanicRoom = `user_${mechanic._id}`;
          io.to(mechanicRoom).emit('emergency_alert', {
            customerId: socket.userId,
            customerName: socket.user.name,
            customerPhone: socket.user.phone,
            location: { latitude, longitude },
            description,
            vehicleInfo,
            timestamp: new Date()
          });
        });

        socket.emit('emergency_sent', { 
          success: true, 
          mechanicsNotified: nearbyMechanics.length 
        });
      } catch (error) {
        console.error('Emergency alert error:', error);
        socket.emit('emergency_error', { error: error.message });
      }
    });

    // Handle mechanic response to emergency
    socket.on('emergency_response', async (data) => {
      try {
        if (socket.userType !== 'mechanic') {
          return socket.emit('response_error', { error: 'Unauthorized' });
        }

        const { customerId, response, estimatedTime } = data;
        
        const customerRoom = `user_${customerId}`;
        io.to(customerRoom).emit('emergency_response', {
          mechanicId: socket.userId,
          mechanicName: socket.user.name,
          mechanicPhone: socket.user.phone,
          response,
          estimatedTime,
          timestamp: new Date()
        });

        socket.emit('response_sent', { success: true });
      } catch (error) {
        console.error('Emergency response error:', error);
        socket.emit('response_error', { error: error.message });
      }
    });

    // Handle service requests
    socket.on('service_request', async (data) => {
      try {
        const { serviceId, mechanicId } = data;
        
        const service = await Service.findOne({ serviceId });
        if (!service) {
          return socket.emit('request_error', { error: 'Service not found' });
        }

        if (socket.userType === 'customer' && service.customer.toString() !== socket.userId) {
          return socket.emit('request_error', { error: 'Access denied' });
        }

        // Notify mechanic
        const mechanicRoom = `user_${mechanicId}`;
        io.to(mechanicRoom).emit('service_request', {
          serviceId,
          customerId: socket.userId,
          customerName: socket.user.name,
          customerPhone: socket.user.phone,
          serviceType: service.serviceType,
          description: service.description,
          location: service.location,
          vehicle: service.vehicle,
          timestamp: new Date()
        });

        socket.emit('request_sent', { success: true });
      } catch (error) {
        console.error('Service request error:', error);
        socket.emit('request_error', { error: error.message });
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.userId} (${socket.userType})`);

      // Remove from connected users
      if (socket.userType === 'customer') {
        connectedUsers.delete(socket.userId);
      } else if (socket.userType === 'mechanic') {
        connectedMechanics.delete(socket.userId);
        // Update mechanic online status
        await socket.user.updateOnlineStatus(false);
      }
    });
  });

  // Return connected users for external use
  return {
    connectedUsers,
    connectedMechanics,
    getConnectedUsers: () => connectedUsers,
    getConnectedMechanics: () => connectedMechanics
  };
};

module.exports = socketHandler; 