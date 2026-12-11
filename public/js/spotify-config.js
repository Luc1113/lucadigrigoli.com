// Public value (PKCE needs no secret). Spotify Personal-tier app "mixtape".
export const CLIENT_ID = '0f03e6a85cd74609af0368f7047b2fb2';

// Both /mixtape and /spotify-analyzer log in with this full set, so one login covers both pages.
export const ALL_SCOPES = [
  'user-top-read', 'user-read-recently-played',
  'playlist-read-private', 'playlist-modify-private', 'playlist-modify-public',
].join(' ');
