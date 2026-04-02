import React from 'react'
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Colors, Typography, Spacing } from '@constants/theme'

function SplashScreen() {
  return (
    <LinearGradient
      colors={[Colors.primary[600], Colors.primary[800]]}
      style={styles.container}
    >
      <View style={styles.content}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <Text style={styles.logo}>
            Fan<Text style={styles.logoAccent}>Fut</Text>Bol
          </Text>
          <Text style={styles.subtitle}>Liga Profesional Boliviana</Text>
        </View>

        {/* Loading */}
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.white} />
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Fantasy Fútbol Boliviano
        </Text>
        <Text style={styles.version}>v1.0.0</Text>
      </View>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Spacing['3xl'],
  },
  logo: {
    fontSize: Typography.sizes['5xl'],
    fontWeight: Typography.weights.extrabold,
    color: Colors.white,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  logoAccent: {
    color: Colors.warning[300],
  },
  subtitle: {
    fontSize: Typography.sizes.lg,
    color: Colors.primary[100],
    textAlign: 'center',
    fontWeight: Typography.weights.medium,
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    fontSize: Typography.sizes.base,
    color: Colors.white,
    marginTop: Spacing.md,
    fontWeight: Typography.weights.medium,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: Spacing.xl,
  },
  footerText: {
    fontSize: Typography.sizes.sm,
    color: Colors.primary[200],
    marginBottom: Spacing.xs,
  },
  version: {
    fontSize: Typography.sizes.xs,
    color: Colors.primary[300],
  },
})

export default SplashScreen