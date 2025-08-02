# 🚂 Railway Deployment Guide

## **Why Railway?**
- ✅ **Free tier available**
- ✅ **No credit card required**
- ✅ **Automatic deployments**
- ✅ **Easy environment variables**
- ✅ **Better than Heroku**

## **Step 1: Prepare Your Code**

### **1.1 Create a Procfile**
```bash
echo "web: node server.js" > Procfile
```

### **1.2 Update package.json**
Make sure your package.json has:
```json
{
  "name": "breakdown-assist",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "engines": {
    "node": "18.x"
  }
}
```

### **1.3 Create .railwayignore**
```bash
echo "node_modules/" > .railwayignore
echo ".env" >> .railwayignore
echo "*.log" >> .railwayignore
```

## **Step 2: Deploy to Railway**

### **2.1 Go to Railway**
1. Visit: https://railway.app/
2. Click "Deploy from GitHub"
3. Connect your GitHub account
4. Select your repository

### **2.2 Set Environment Variables**
In Railway dashboard, add these variables:
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=your_mongodb_uri
JWT_SECRET=your_jwt_secret
GOOGLE_MAPS_API_KEY=your_google_maps_key
OPENWEATHER_API_KEY=your_openweather_key
STRIPE_SECRET_KEY=your_stripe_secret
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_number
```

### **2.3 Deploy**
Railway will automatically deploy your app!

## **Step 3: Get Your URL**
Railway will give you a URL like:
```
https://breakdown-assist-production.up.railway.app
```

## **Step 4: Update Frontend**
Update your frontend to use the Railway URL:
```javascript
// In api-integrations.js
BACKEND_URL: 'https://breakdown-assist-production.up.railway.app'
```

## **Step 5: Redeploy Frontend**
```bash
surge . breakdown-assist.surge.sh
```

---

## **Alternative: Render (Also Free)**

### **Step 1: Go to Render**
1. Visit: https://render.com/
2. Click "New Web Service"
3. Connect GitHub
4. Select your repository

### **Step 2: Configure**
- **Name**: breakdown-assist-backend
- **Environment**: Node
- **Build Command**: `npm install`
- **Start Command**: `node server.js`

### **Step 3: Add Environment Variables**
Same as Railway above.

### **Step 4: Deploy**
Render will deploy automatically!

---

## **Alternative: Cyclic (Also Free)**

### **Step 1: Go to Cyclic**
1. Visit: https://www.cyclic.sh/
2. Click "Link Your Own"
3. Connect GitHub
4. Select your repository

### **Step 2: Deploy**
Cyclic will automatically detect Node.js and deploy!

---

## **🎯 Quick Start (Choose One)**

### **Railway (Recommended)**
```bash
# 1. Create Procfile
echo "web: node server.js" > Procfile

# 2. Go to https://railway.app/
# 3. Deploy from GitHub
# 4. Add environment variables
# 5. Get your URL
```

### **Render**
```bash
# 1. Go to https://render.com/
# 2. New Web Service
# 3. Connect GitHub
# 4. Deploy
```

### **Cyclic**
```bash
# 1. Go to https://www.cyclic.sh/
# 2. Link Your Own
# 3. Connect GitHub
# 4. Deploy
```

**All of these are easier than Heroku and don't require credit cards!** 🚀 