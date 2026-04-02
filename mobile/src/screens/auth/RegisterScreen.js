// Pantallas placeholder para la aplicación móvil
import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Colors, Typography, Spacing } from '@constants/theme'

const createPlaceholderScreen = (screenName) => {
  return function PlaceholderScreen() {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{screenName}</Text>
        <Text style={styles.subtitle}>Pantalla en desarrollo</Text>
      </View>
    )
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.gray[50],
    paddingHorizontal: Spacing.lg,
  },
  title: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.weights.bold,
    color: Colors.gray[900],
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Typography.sizes.base,
    color: Colors.gray[600],
    textAlign: 'center',
  },
})

export const RegisterScreen = createPlaceholderScreen('Registro')
export const HomeScreen = createPlaceholderScreen('Inicio')
export const PlayersScreen = createPlaceholderScreen('Jugadores')
export const MyTeamScreen = createPlaceholderScreen('Mi Equipo')
export const LeaguesScreen = createPlaceholderScreen('Ligas')
export const ProfileScreen = createPlaceholderScreen('Perfil')
export const PlayerDetailScreen = createPlaceholderScreen('Detalles del Jugador')
export const LeagueDetailScreen = createPlaceholderScreen('Liga')
export const FixtureDetailScreen = createPlaceholderScreen('Partido')