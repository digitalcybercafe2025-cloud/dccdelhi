import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/axios';

const getOrCreateVisitorId = (): string => {
  try {
    let id = localStorage.getItem('dcc_visitor_id');
    if (!id) {
      id = `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem('dcc_visitor_id', id);
    }
    return id;
  } catch {
    return `vis_${Math.random().toString(36).slice(2, 10)}`;
  }
};

const getOrCreateSessionId = (): string => {
  try {
    let sid = sessionStorage.getItem('dcc_session_id');
    if (!sid) {
      sid = `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem('dcc_session_id', sid);
    }
    return sid;
  } catch {
    return `ses_${Math.random().toString(36).slice(2, 10)}`;
  }
};

export const VisitorTracker: React.FC = () => {
  const location = useLocation();
  const pathRef = useRef(location.pathname);
  pathRef.current = location.pathname;

  // Send page-visit ping on public route mount / navigation
  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    const visitorId = getOrCreateVisitorId();
    const sessionId = getOrCreateSessionId();

    api
      .post('/stats/heartbeat', {
        sessionId,
        visitorId,
        pageUrl: location.pathname,
        isHeartbeatOnly: false,
      })
      .catch(() => null);
  }, [location.pathname]);

  // Send lightweight live heartbeat every 35 seconds
  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    const visitorId = getOrCreateVisitorId();
    const sessionId = getOrCreateSessionId();

    const timer = setInterval(() => {
      if (pathRef.current.startsWith('/admin')) return;
      api
        .post('/stats/heartbeat', {
          sessionId,
          visitorId,
          pageUrl: pathRef.current,
          isHeartbeatOnly: true,
        })
        .catch(() => null);
    }, 35000);

    return () => clearInterval(timer);
  }, [location.pathname]);

  return null;
};
