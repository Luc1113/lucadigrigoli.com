// Shared Spotify login (Authorization Code + PKCE, no secret) for /mixtape and /spotify-analyzer.
import { CLIENT_ID } from './spotify-config.js';

const AUTH_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const TOKEN_KEY = 'spotify_token';
const PENDING_KEY = 'spotify_pending';

// ---- pure helpers (unit tested) ----

export function redirectUriFor(loc) {
  if (loc.hostname === 'localhost') return null;
  const path = loc.pathname.replace(/\/+$/, '').replace(/\.html$/, '');
  return loc.origin + path;
}

export function buildAuthUrl({ clientId, redirectUri, scopes, challenge, state }) {
  const p = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: scopes,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
  });
  return `${AUTH_URL}?${p}`;
}

export function hasScopes(granted, required) {
  const have = new Set(granted.split(/\s+/).filter(Boolean));
  return required.split(/\s+/).filter(Boolean).every((s) => have.has(s));
}

export function isExpired(record, now) {
  return now >= record.expiresAt - 60_000;
}

// ---- browser-only ----

function b64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(len) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return b64url(bytes).slice(0, len);
}

async function sha256b64url(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return b64url(new Uint8Array(digest));
}

function currentRedirectUri() {
  const uri = redirectUriFor(window.location);
  if (!uri) {
    const fixed = window.location.href.replace('//localhost', '//127.0.0.1');
    throw new Error(`Open this page at ${fixed} — Spotify rejects localhost.`);
  }
  return uri;
}

export async function login(scopes) {
  const redirectUri = currentRedirectUri();
  const verifier = randomString(64);
  const state = randomString(16);
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ verifier, state, scopes, redirectUri }));
  window.location.href = buildAuthUrl({
    clientId: CLIENT_ID, redirectUri, scopes,
    challenge: await sha256b64url(verifier), state,
  });
}

function saveToken(data, prev) {
  const record = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || prev?.refreshToken || null,
    expiresAt: Date.now() + data.expires_in * 1000,
    scope: data.scope || prev?.scope || '',
  };
  localStorage.setItem(TOKEN_KEY, JSON.stringify(record));
  return record;
}

async function tokenRequest(params) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, ...params }),
  });
  if (!res.ok) throw new Error(`Spotify token request failed (${res.status})`);
  return res.json();
}

// Returns true if this page load was a login redirect that we handled.
export async function handleRedirect() {
  const q = new URLSearchParams(window.location.search);
  if (!q.has('code') && !q.has('error')) return false;
  const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null');
  history.replaceState(null, '', window.location.pathname);
  sessionStorage.removeItem(PENDING_KEY);
  if (q.get('error')) throw new Error(`Spotify login error: ${q.get('error')}`);
  if (!pending || pending.state !== q.get('state')) throw new Error('Login state mismatch — please try again.');
  const data = await tokenRequest({
    grant_type: 'authorization_code',
    code: q.get('code'),
    redirect_uri: pending.redirectUri,
    code_verifier: pending.verifier,
  });
  saveToken(data, null);
  return true;
}

export async function getToken(requiredScopes) {
  const record = JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null');
  if (!record || !hasScopes(record.scope, requiredScopes)) return null;
  if (!isExpired(record, Date.now())) return record.accessToken;
  if (!record.refreshToken) return null;
  try {
    const data = await tokenRequest({ grant_type: 'refresh_token', refresh_token: record.refreshToken });
    return saveToken(data, record).accessToken;
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}
