import React, { useEffect, useState } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'

import { useAuthStore } from '@store/authStore'
import { Colors } from '@constants/theme'

// Auth Screens
import LoginScreen from '@screens/auth/LoginScreen'
import RegisterScreen from '@screens/auth/RegisterScreen'
import SplashScreen from '@screens/SplashScreen'

// Main Screens
import HomeScreen from '@screens/HomeScreen'
import PlayersScreen from '@screens/PlayersScreen'
import MyTeamScreen from '@screens/MyTeamScreen'
import LeaguesScreen from '@screens/LeaguesScreen'
import ProfileScreen from '@screens/ProfileScreen'
import AdminScreen from '@screens/AdminScreen'

// Detail Screens
import PlayerDetailScreen from '@screens/PlayerDetailScreen'
import LeagueDetailScreen from '@screens/LeagueDetailScreen'
import FixtureDetailScreen from '@screens/FixtureDetailScreen'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()

// Tab Navigator para usuarios autenticados
function MainTabNavigator() {
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'admin'

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName

          switch (route.name) {
            case 'Home':
              iconName = focused ? 'home' : 'home-outline'
              break
            case 'Players':
              iconName = focused ? 'people' : 'people-outline'
              break
            case 'MyTeam':
              iconName = focused ? 'trophy' : 'trophy-outline'
              break
            case 'Leagues':
              iconName = focused ? 'medal' : 'medal-outline'
              break
            case 'Admin':
              iconName = focused ? 'settings' : 'settings-outline'
              break
            case 'Profile':
              iconName = focused ? 'person' : 'person-outline'
              break
            default:
              iconName = 'help-outline'
          }

          return <Ionicons name={iconName} size={size} color={color} />
        },
        tabBarActiveTintColor: Colors.blue?.[600] || Colors.primary[600],
        tabBarInactiveTintColor: Colors.gray[400],
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopColor: Colors.gray[200],
          paddingTop: 5,
          paddingBottom: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        headerStyle: {
          backgroundColor: Colors.blue?.[600] || Colors.primary[600],
        },
        headerTintColor: Colors.white,
        headerTitleStyle: {
          fontWeight: '600',
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen}
        options={{ 
          title: 'Inicio',
          headerTitle: 'FanFutBol'
        }}
      />
      <Tab.Screen 
        name="Players" 
        component={PlayersScreen}
        options={{ title: 'Jugadores' }}
      />
      <Tab.Screen 
        name="MyTeam" 
        component={MyTeamScreen}
        options={{ title: 'Mi Equipo' }}
      />
      <Tab.Screen 
        name="Leagues" 
        component={LeaguesScreen}
        options={{ title: 'Ligas' }}
      />
      
      {isAdmin && (
        <Tab.Screen 
          name="Admin" 
          component={AdminScreen}
          options={{ 
            title: 'Admin',
            headerTitle: 'Panel de Administración'
          }}
        />
      )}
      
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ title: 'Perfil' }}
      />
    </Tab.Navigator>
  )
}

// Stack Navigator principal
function AppNavigator() {
  const { isAuthenticated, initialize, isLoading } = useAuthStore()
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const initializeApp = async () => {
      try {
        await initialize()
      } catch (error) {
        console.error('Error initializing app:', error)
      } finally {
        setIsReady(true)
      }
    }

    initializeApp()
  }, [initialize])

  if (!isReady || isLoading) {
    return <SplashScreen />
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: Colors.primary[600],
          },
          headerTintColor: Colors.white,
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      >
        {isAuthenticated ? (
          // Rutas para usuarios autenticados
          <>
            <Stack.Screen 
              name="MainTabs" 
              component={MainTabNavigator}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="PlayerDetail" 
              component={PlayerDetailScreen}
              options={{ 
                title: 'Detalles del Jugador',
                presentation: 'modal'
              }}
            />
            <Stack.Screen 
              name="LeagueDetail" 
              component={LeagueDetailScreen}
              options={{ 
                title: 'Liga',
                presentation: 'modal'
              }}
            />
            <Stack.Screen 
              name="FixtureDetail" 
              component={FixtureDetailScreen}
              options={{ 
                title: 'Partido',
                presentation: 'modal'
              }}
            />
          </>
        ) : (
          // Rutas para usuarios no autenticados
          <>
            <Stack.Screen 
              name="Login" 
              component={LoginScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="Register" 
              component={RegisterScreen}
              options={{ 
                title: 'Crear Cuenta',
                headerBackTitle: 'Volver'
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}

export default AppNavigator