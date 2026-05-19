const Feed = require('../models/Feed');
const { client } = require('../utils/redisClient');

const CACHE_KEY = 'feeds_cache';

exports.getFeeds = async (req, res) => {
  try {
    // 1. Check Redis Cache
    const cachedFeeds = await client.get(CACHE_KEY);
    
    if (cachedFeeds) {
      console.log('Cache Hit');
      return res.status(200).json({ source: 'cache', data: JSON.parse(cachedFeeds) });
    }

    // 2. Cache Miss - Fetch from MongoDB
    console.log('Cache Miss');
    const feeds = await Feed.find().sort({ createdAt: -1 });

    // 3. Update Redis Cache (Set expiration to 1 hour for example)
    await client.setEx(CACHE_KEY, 3600, JSON.stringify(feeds));

    return res.status(200).json({ source: 'db', data: feeds });
  } catch (error) {
    console.error('Error in getFeeds:', error);
    res.status(500).json({ error: 'Failed to fetch feeds' });
  }
};

exports.createFeed = async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    // 1. Save to MongoDB
    const newFeed = new Feed({ title, content });
    await newFeed.save();

    // 2. Invalidate/Clear Cache
    await client.del(CACHE_KEY);

    // 3. Broadcast event via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.emit('new-feed', newFeed);
    }

    return res.status(201).json({ message: 'Feed created successfully', data: newFeed });
  } catch (error) {
    console.error('Error in createFeed:', error);
    res.status(500).json({ error: 'Failed to create feed' });
  }
};
