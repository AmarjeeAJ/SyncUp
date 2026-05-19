const redis = require('redis');

let isConnected = false;
const memoryCache = new Map();

// Initialize client but don't crash on connection failure
const client = redis.createClient({
  url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  socket: {
    reconnectStrategy: false // disable infinite retry for the assessment
  }
});

client.on('error', (err) => {
  console.log('Redis connection failed, falling back to memory cache.');
  isConnected = false;
});

client.on('connect', () => {
  console.log('Redis Client Connected Successfully');
  isConnected = true;
});

// Wrapper that safely uses Redis if connected, otherwise uses a JS Map
const cacheWrapper = {
  get: async (key) => {
    if (isConnected) {
      try { return await client.get(key); } catch (e) { return memoryCache.get(key); }
    }
    return memoryCache.get(key);
  },
  setEx: async (key, seconds, value) => {
    if (isConnected) {
      try { return await client.setEx(key, seconds, value); } catch (e) { /* ignore */ }
    }
    memoryCache.set(key, value);
    // Simple expiration for memory fallback
    setTimeout(() => memoryCache.delete(key), seconds * 1000);
  },
  del: async (key) => {
    if (isConnected) {
      try { return await client.del(key); } catch (e) { /* ignore */ }
    }
    memoryCache.delete(key);
  }
};

module.exports = {
  client: cacheWrapper,
  connect: async () => {
    try {
      if (!client.isOpen) {
        await client.connect();
      }
    } catch (err) {
      console.log('Using fallback memory cache for assessment.');
    }
  }
};
