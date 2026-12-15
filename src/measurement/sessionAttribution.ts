/**
 * lib/sessionAttribution.ts
 *
 * Session-level attribution for the complete customer journey:
 *   landing page → intent → route/destination resolved → quote generated
 *   → quote rendered → WhatsApp/phone click → booking outcome (where known)
 *
 * Every trackEvent() call in the funnel should go through trackFunnelEvent()
 * here instead, so every event in GA4 carries the same session_id and the
 * accumulated context gathered so far — enabling a single query to join
 * "which landing page → which route → which quote value → did they click
 * WhatsApp" instead of stitching together isolated events after the fact.
 *
 * Session persists in sessionStorage (tab-scoped, cleared on close) — this
 * is customer journey attribution, not long-term identity tracking.
 */

import { trackEvent } from './analytics';

const SESSION_KEY = 'ukc_session_attribution';

export type QuotePriceType = 'verified' | 'estimated' | 'on-request';

export interface SessionAttribution {
  sessionId:          string;
  landingPage:        string;
  landingTimestamp:   string;
  intent?:            string;           // 'fare' | 'itinerary' | 'vehicle' | 'general' — from bookingIntelligence
  routeUid?:           string;
  destinationUid?:     string;
  vehicle?:            string;
  quoteValue?:         number | null;
  quoteType?:          string;
  quotePriceType?:     QuotePriceType;
  hasQuoteGenerated:   boolean;
  hasQuoteRendered:    boolean;
  hasWhatsappClick:    boolean;
  hasPhoneClick:       boolean;
  bookingOutcome?:     'confirmed' | 'pending' | 'unknown';
}

export interface QuoteClickAttribution {
  vehicle: string;
  quoteValue: number | null;
  quoteType: string;
  quotePriceType: QuotePriceType;
  routeSlug: string;
}

function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Read the current session, creating one anchored to this page if none exists. */
export function getOrCreateSession(): SessionAttribution {
  if (typeof window === 'undefined') {
    // SSR guard — return an ephemeral shape, never persisted.
    return {
      sessionId: 'ssr', landingPage: '', landingTimestamp: '',
      hasQuoteGenerated: false, hasQuoteRendered: false,
      hasWhatsappClick: false, hasPhoneClick: false,
    };
  }

  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return JSON.parse(existing) as SessionAttribution;
  } catch {
    // Corrupt or inaccessible storage — fall through to create fresh.
  }

  const fresh: SessionAttribution = {
    sessionId: generateSessionId(),
    landingPage: window.location.pathname,
    landingTimestamp: new Date().toISOString(),
    hasQuoteGenerated: false,
    hasQuoteRendered: false,
    hasWhatsappClick: false,
    hasPhoneClick: false,
  };
  persistSession(fresh);
  return fresh;
}

function persistSession(session: SessionAttribution) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Storage unavailable (private browsing, quota) — attribution degrades
    // gracefully to per-event tracking without session linkage.
  }
}

function persistTripAssistantWhatsappHandoff(sessionId: string, component: string) {
  if (typeof window === 'undefined' || !sessionId || sessionId === 'ssr') return;
  void fetch('/api/chat/handoff', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversationId: sessionId,
      sourcePage: window.location.pathname,
      component,
    }),
    keepalive: true,
  }).catch(() => undefined);
}

/** Merge new attribution facts into the session. Never overwrites with undefined. */
export function updateSession(patch: Partial<SessionAttribution>): SessionAttribution {
  const current = getOrCreateSession();
  const merged: SessionAttribution = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) (merged as unknown as Record<string, unknown>)[key] = value;
  }
  persistSession(merged);
  return merged;
}

/**
 * Fire a funnel event with full session attribution attached automatically.
 * Use this instead of trackEvent() directly for anything in the customer
 * journey — landing, intent, route/destination resolution, quotes,
 * WhatsApp/phone clicks, booking outcome.
 */
export function trackFunnelEvent(event: string, params: Record<string, unknown> = {}) {
  const session = getOrCreateSession();
  trackEvent(event, {
    session_id:       session.sessionId,
    landing_page:     session.landingPage,
    page_path:        typeof window === 'undefined' ? '' : window.location.pathname,
    route_uid:        session.routeUid,
    destination_uid:  session.destinationUid,
    vehicle:          session.vehicle,
    quote_price_type: session.quotePriceType,
    ...params,
  });
}

// ── Funnel stage helpers ─────────────────────────────────────────────────────
// Each of these updates the session AND fires the corresponding event in one
// call, so callers never update state and forget to track (or vice versa).

export function recordIntentResolved(intent: string) {
  updateSession({ intent });
  trackFunnelEvent('intent_resolved', { intent });
}

export function recordRouteResolved(routeUid: string) {
  updateSession({ routeUid });
  trackFunnelEvent('route_resolved', { route_uid: routeUid });
}

export function recordDestinationResolved(destinationUid: string, count: number) {
  updateSession({ destinationUid });
  trackFunnelEvent('destination_resolved', { destination_uid: destinationUid, count });
}

export function recordQuoteGenerated(
  vehicle: string,
  quoteValue: number | null,
  quoteType: string,
  quotePriceType?: QuotePriceType,
) {
  updateSession({ vehicle, quoteValue, quoteType, quotePriceType, hasQuoteGenerated: true });
  trackFunnelEvent('quote_generated', {
    vehicle,
    quote_value: quoteValue,
    quote_type: quoteType,
    quote_price_type: quotePriceType,
  });
}

export function recordQuoteRendered(
  vehicle: string,
  quoteValue: number | null,
  quoteType: string,
  quotePriceType?: QuotePriceType,
) {
  updateSession({ quotePriceType, hasQuoteRendered: true });
  trackFunnelEvent('quote_rendered', {
    vehicle,
    quote_value: quoteValue,
    quote_type: quoteType,
    quote_price_type: quotePriceType,
  });
}

export function recordAssistantFeedback(feedback: 'up' | 'down', messageIndex: number) {
  trackFunnelEvent('chat_answer_feedback', { feedback, message_index: messageIndex });
}

/**
 * Record a WhatsApp click from a specific quote card. Historical quote cards
 * remain clickable, so use the clicked QuoteModel facts rather than whatever
 * quote happens to be latest in session state.
 */
export function recordQuoteWhatsappClick(component: string, quote: QuoteClickAttribution) {
  const session = updateSession({
    vehicle: quote.vehicle,
    quoteValue: quote.quoteValue,
    quoteType: quote.quoteType,
    quotePriceType: quote.quotePriceType,
    hasWhatsappClick: true,
  });
  persistTripAssistantWhatsappHandoff(session.sessionId, component);
  trackFunnelEvent('whatsapp_clicked', {
    component,
    vehicle: quote.vehicle,
    quote_value: quote.quoteValue,
    quote_type: quote.quoteType,
    quote_price_type: quote.quotePriceType,
    quote_route_slug: quote.routeSlug,
  });
}

export function recordWhatsappClick(component: string) {
  const session = updateSession({ hasWhatsappClick: true });
  persistTripAssistantWhatsappHandoff(session.sessionId, component);
  trackFunnelEvent('whatsapp_clicked', { component });
}

export function recordPhoneClick(component: string) {
  updateSession({ hasPhoneClick: true });
  trackFunnelEvent('phone_clicked', { component });
}

/**
 * Booking outcome is rarely known client-side (confirmation happens on
 * WhatsApp, outside this app). Call this only where a real signal exists
 * (e.g. a future booking-confirmation webhook or return visit with a
 * ?booked=1 param) — never guess or default to 'confirmed'.
 */
export function recordBookingOutcome(outcome: 'confirmed' | 'pending' | 'unknown') {
  updateSession({ bookingOutcome: outcome });
  trackFunnelEvent('booking_outcome', { outcome });
}
