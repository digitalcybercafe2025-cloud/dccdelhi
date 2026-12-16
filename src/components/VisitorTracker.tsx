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

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export const VisitorTracker: React.FC = () => {
  const location = useLocation();
  const pathRef = useRef(location.pathname);
  pathRef.current = location.pathname;

  // Send page-visit ping on public route mount / navigation (only 1 non-heartbeat alert per 24h in same browser)
  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    const visitorId = getOrCreateVisitorId();
    const sessionId = visitorId; // Same browser tabs share 1 live count

    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    let isWithin24h = false;
    try {
      const lastPing = Number(localStorage.getItem('dcc_last_visit_ping') || '0');
      isWithin24h = lastPing > 0 && Date.now() - lastPing < TWENTY_FOUR_HOURS_MS;
    } catch {
      isWithin24h = false;
    }

    const sendVisitPing = () => {
      api
        .post(
          '/stats/heartbeat',
          {
            sessionId,
            visitorId,
            pageUrl: location.pathname,
            isHeartbeatOnly: isWithin24h,
          },
          { timeout: 25000 }
        )
        .then(() => {
          if (!isWithin24h) {
            try {
              localStorage.setItem('dcc_last_visit_ping', String(Date.now()));
            } catch {}
          }
        })
        .catch(() => {
          // Retry once after 8s in case Render free-tier was waking up from cold start
          if (!cancelled && !retryTimer) {
            retryTimer = setTimeout(() => {
              if (!cancelled) {
                api
                  .post('/stats/heartbeat', {
                    sessionId,
                    visitorId,
                    pageUrl: location.pathname,
                    isHeartbeatOnly: isWithin24h,
                  })
                  .then(() => {
                    if (!isWithin24h) {
                      try {
                        localStorage.setItem('dcc_last_visit_ping', String(Date.now()));
                      } catch {}
                    }
                  })
                  .catch(() => null);
              }
            }, 8000);
          }
        });
    };

    sendVisitPing();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [location.pathname]);

  // Send lightweight live heartbeat every 35 seconds
  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    const visitorId = getOrCreateVisitorId();
    const sessionId = visitorId;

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
