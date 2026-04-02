const apiUrl =
  process.env.EXPO_PUBLIC_API_URL ||
  process.env.API_URL ||
  'http://localhost:3001/api'

export const appConfig = {
  apiUrl,
  tokenKey: process.env.EXPO_PUBLIC_TOKEN_STORAGE_KEY || 'fanfutbol_token',
  leagueName: process.env.EXPO_PUBLIC_LEAGUE_NAME || 'Liga Profesional Boliviana',
  currentSeason: process.env.EXPO_PUBLIC_CURRENT_SEASON || '2024',
}

export default appConfig