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
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    
    // Fetch initial feeds
    const fetchFeeds = async () => {
      try {
        const res = await fetch(`${API_URL}/feed`);
        if (!res.ok) throw new Error('Failed to fetch feeds');
        const data = await res.json();
        setFeeds(data.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFeeds();

    // Socket Connection and Listeners
    socket.connect();
    
    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);
    const onNewFeed = (newFeed) => {
      setFeeds((prevFeeds) => {
        if (prevFeeds.find(f => f._id === newFeed._id)) return prevFeeds;
        return [newFeed, ...prevFeeds];
      });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('new-feed', onNewFeed);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('new-feed', onNewFeed);
      socket.disconnect();
    };
  }, []);

  if (!isClient) return null;

  return (
    <main>
      <div className="header">
        <div>
          <h1 className="title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--accent-color)' }}>
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
            </svg>
            Coaching Feed
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', fontSize: '0.9rem' }}>Realtime insights from your coaches.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div className="status-indicator">
            <div className={`status-dot ${isConnected ? 'connected' : ''}`}></div>
            {isConnected ? 'Live' : 'Reconnecting...'}
          </div>
          <Link href="/admin" className="button">Add Feed</Link>
        </div>
      </div>

      {loading && (
        <>
          <div className="loading-skeleton"></div>
          <div className="loading-skeleton"></div>
          <div className="loading-skeleton"></div>
        </>
      )}

      {error && (
        <div className="card" style={{ borderLeft: '4px solid #ef4444' }}>
          <h3>Error loading feeds</h3>
          <p>{error}</p>
          <button className="button" onClick={() => window.location.reload()}>Retry</button>
        </div>
      )}

      {!loading && !error && feeds.length === 0 && (
        <div className="empty-state">
          <h3>No feeds yet</h3>
          <p>Be the first to share a coaching insight!</p>
        </div>
      )}

      {!loading && feeds.map((feed) => {
        const date = new Date(feed.createdAt);
        const diffInSeconds = Math.floor((new Date() - date) / 1000);
        let timeString = date.toLocaleString();
        if (diffInSeconds < 60) timeString = 'Just now';
        else if (diffInSeconds < 3600) timeString = `${Math.floor(diffInSeconds / 60)} mins ago`;
        else if (diffInSeconds < 86400) timeString = `${Math.floor(diffInSeconds / 3600)} hours ago`;

        const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(feed.title)}&background=random&color=fff&size=48&bold=true`;

        return (
          <div key={feed._id} className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <img src={avatarUrl} alt="Avatar" style={{ borderRadius: '50%', flexShrink: 0, boxShadow: '0 0 10px rgba(0,0,0,0.3)' }} />
            <div style={{ flex: 1 }}>
              <h3 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {feed.title}
                <span style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--text-secondary)' }}>
                  {timeString}
                </span>
              </h3>
              <p style={{ marginTop: '0.5rem', lineHeight: '1.7', color: '#cbd5e1' }}>{feed.content}</p>
            </div>
          </div>
        );
      })}
    </main>
  );
}