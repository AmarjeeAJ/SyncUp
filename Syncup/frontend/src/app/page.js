'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { socket } from '../lib/socket';

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://syncup-u8fw.onrender.com';

export default function HomePage() {
  const [feeds, setFeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {

    const fetchFeeds = async () => {
      try {
        const res = await fetch(`${API_URL}/feed`);

        if (!res.ok) {
          throw new Error('Failed to fetch feeds');
        }

        const data = await res.json();
        setFeeds(data.data || []);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFeeds();

    socket.connect();

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('new-feed', (newFeed) => {
      setFeeds((prevFeeds) => {
        const exists = prevFeeds.find(
          (feed) => feed._id === newFeed._id
        );

        if (exists) return prevFeeds;

        return [newFeed, ...prevFeeds];
      });
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('new-feed');
      socket.disconnect();
    };

  }, []);

  return (
    <main>

      <div className="header">
        <h1>Realtime Coaching Feed</h1>

        <div>
          {isConnected ? '🟢 Live' : '🔴 Disconnected'}
        </div>

        <Link href="/admin">
          Add Feed
        </Link>
      </div>

      {loading && <p>Loading feeds...</p>}

      {error && (
        <p style={{ color: 'red' }}>
          {error}
        </p>
      )}

      {!loading && feeds.length === 0 && (
        <p>No feeds available.</p>
      )}

      {feeds.map((feed) => (
        <div
          key={feed._id}
          className="card"
        >
          <h2>{feed.title}</h2>

          <p>{feed.content}</p>

          <small>
            {new Date(feed.createdAt).toLocaleString()}
          </small>
        </div>
      ))}

    </main>
  );
}