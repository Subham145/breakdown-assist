const express = require('express');
const app = express();

// Test basic middleware
app.use(express.json());

// Test route
app.get('/test', (req, res) => {
  res.json({ message: 'Test server working' });
});

app.listen(5001, () => {
  console.log('Test server running on port 5001');
}); 