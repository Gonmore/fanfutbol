import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput,
  Alert,
  RefreshControl,
  SafeAreaView,
  Modal,
  Image
} from 'react-native';
import { Colors, Typography, Spacing } from '../constants/theme';
import apiService from '../services/apiService';

const AdminScreen = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Dashboard state
  const [dashboardData, setDashboardData] = useState(null);
  
  // Settings state
  const [appSettings, setAppSettings] = useState({
    primaryColor: '#3b82f6',
    secondaryColor: '#1e40af',
    appName: 'FanFutBol',
    logoUrl: ''
  });
  
  // Tools state
  const [toolsLoading, setToolsLoading] = useState({
    points: false,
    leagues: false,
    prices: false
  });

  // Team logos state
  const [teamLogos, setTeamLogos] = useState([]);
  const [showLogoModal, setShowLogoModal] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadDashboardData(),
        loadAppSettings(),
        loadTeamLogos()
      ]);
    } catch (error) {
      console.error('Error loading admin data:', error);
      Alert.alert('Error', 'No se pudieron cargar los datos administrativos');
    } finally {
      setLoading(false);
    }
  };

  const loadDashboardData = async () => {
    try {
      const response = await apiService.admin.getDashboardData();
      if (response.success) {
        setDashboardData(response.data);
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  };

  const loadAppSettings = async () => {
    try {
      const response = await apiService.admin.getAppSettings();
      if (response.success && response.data) {
        setAppSettings(prev => ({
          ...prev,
          ...response.data
        }));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const loadTeamLogos = async () => {
    try {
      const response = await apiService.admin.getTeamLogos();
      if (response.success) {
        setTeamLogos(response.data || []);
      }
    } catch (error) {
      console.error('Error loading team logos:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  };

  const handleSaveSettings = async () => {
    try {
      const response = await apiService.admin.updateAppSettings(appSettings);
      if (response.success) {
        Alert.alert('Éxito', 'Configuración guardada correctamente');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'No se pudo guardar la configuración');
    }
  };

  const handleToolAction = async (toolType) => {
    try {
      setToolsLoading(prev => ({ ...prev, [toolType]: true }));
      
      let response;
      switch (toolType) {
        case 'points':
          response = await apiService.admin.recalculatePoints();
          break;
        case 'leagues':
          response = await apiService.admin.recalculateLeagueStats();
          break;
        case 'prices':
          response = await apiService.admin.recalculatePlayerPrices();
          break;
        default:
          throw new Error('Herramienta no reconocida');
      }

      if (response.success) {
        Alert.alert('Éxito', 'Operación completada correctamente');
        await loadDashboardData(); // Refresh dashboard
      }
    } catch (error) {
      console.error(`Error with ${toolType}:`, error);
      Alert.alert('Error', `No se pudo ejecutar la operación: ${error.message}`);
    } finally {
      setToolsLoading(prev => ({ ...prev, [toolType]: false }));
    }
  };

  const renderDashboard = () => {
    if (!dashboardData) {
      return (
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Cargando estadísticas...</Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.tabContent}>
        <Text style={styles.sectionTitle}>Estadísticas del Sistema</Text>
        
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{dashboardData.totalUsers || 0}</Text>
            <Text style={styles.statLabel}>Usuarios Totales</Text>
          </View>
          
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{dashboardData.totalTeams || 0}</Text>
            <Text style={styles.statLabel}>Equipos Creados</Text>
          </View>
          
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{dashboardData.totalLeagues || 0}</Text>
            <Text style={styles.statLabel}>Ligas Activas</Text>
          </View>
          
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{dashboardData.totalPlayers || 0}</Text>
            <Text style={styles.statLabel}>Jugadores DB</Text>
          </View>
        </View>

        {dashboardData.recentActivity && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Actividad Reciente</Text>
            {dashboardData.recentActivity.map((activity, index) => (
              <View key={index} style={styles.activityItem}>
                <Text style={styles.activityText}>{activity.description}</Text>
                <Text style={styles.activityTime}>{activity.time}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    );
  };

  const renderSettings = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Configuración de la Aplicación</Text>
      
      <View style={styles.section}>
        <Text style={styles.fieldLabel}>Nombre de la Aplicación</Text>
        <TextInput
          style={styles.input}
          value={appSettings.appName}
          onChangeText={(text) => setAppSettings(prev => ({ ...prev, appName: text }))}
          placeholder="Nombre de la aplicación"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.fieldLabel}>Color Primario</Text>
        <View style={styles.colorInputContainer}>
          <View style={[styles.colorPreview, { backgroundColor: appSettings.primaryColor }]} />
          <TextInput
            style={[styles.input, styles.colorInput]}
            value={appSettings.primaryColor}
            onChangeText={(text) => setAppSettings(prev => ({ ...prev, primaryColor: text }))}
            placeholder="#3b82f6"
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.fieldLabel}>Color Secundario</Text>
        <View style={styles.colorInputContainer}>
          <View style={[styles.colorPreview, { backgroundColor: appSettings.secondaryColor }]} />
          <TextInput
            style={[styles.input, styles.colorInput]}
            value={appSettings.secondaryColor}
            onChangeText={(text) => setAppSettings(prev => ({ ...prev, secondaryColor: text }))}
            placeholder="#1e40af"
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.fieldLabel}>URL del Logo</Text>
        <TextInput
          style={styles.input}
          value={appSettings.logoUrl}
          onChangeText={(text) => setAppSettings(prev => ({ ...prev, logoUrl: text }))}
          placeholder="https://ejemplo.com/logo.png"
        />
        {appSettings.logoUrl && (
          <Image 
            source={{ uri: appSettings.logoUrl }}
            style={styles.logoPreview}
            resizeMode="contain"
          />
        )}
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={handleSaveSettings}>
        <Text style={styles.saveButtonText}>Guardar Configuración</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderTools = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Herramientas Administrativas</Text>
      
      <View style={styles.section}>
        <TouchableOpacity 
          style={[styles.toolButton, toolsLoading.points && styles.toolButtonDisabled]}
          onPress={() => handleToolAction('points')}
          disabled={toolsLoading.points}
        >
          <Text style={styles.toolButtonText}>
            {toolsLoading.points ? 'Recalculando...' : '🔄 Recalcular Puntos Totales'}
          </Text>
          <Text style={styles.toolButtonDesc}>
            Recalcula todos los puntos de los jugadores y equipos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.toolButton, toolsLoading.leagues && styles.toolButtonDisabled]}
          onPress={() => handleToolAction('leagues')}
          disabled={toolsLoading.leagues}
        >
          <Text style={styles.toolButtonText}>
            {toolsLoading.leagues ? 'Recalculando...' : '📊 Recalcular Estadísticas de Ligas'}
          </Text>
          <Text style={styles.toolButtonDesc}>
            Actualiza las estadísticas y clasificaciones de todas las ligas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.toolButton, toolsLoading.prices && styles.toolButtonDisabled]}
          onPress={() => handleToolAction('prices')}
          disabled={toolsLoading.prices}
        >
          <Text style={styles.toolButtonText}>
            {toolsLoading.prices ? 'Recalculando...' : '💰 Recalcular Precios de Jugadores'}
          </Text>
          <Text style={styles.toolButtonDesc}>
            Actualiza los precios de mercado basados en rendimiento
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionSubtitle}>Gestión de Logos</Text>
        <TouchableOpacity 
          style={styles.toolButton}
          onPress={() => setShowLogoModal(true)}
        >
          <Text style={styles.toolButtonText}>🏆 Gestionar Logos de Equipos</Text>
          <Text style={styles.toolButtonDesc}>
            Ver y administrar los logos de todos los equipos
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderTabButton = (tabId, title, icon) => (
    <TouchableOpacity
      style={[styles.tabButton, activeTab === tabId && styles.activeTabButton]}
      onPress={() => setActiveTab(tabId)}
    >
      <Text style={styles.tabIcon}>{icon}</Text>
      <Text style={[styles.tabText, activeTab === tabId && styles.activeTabText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Cargando panel de administración...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Panel de Administración</Text>
      </View>

      <View style={styles.tabsContainer}>
        {renderTabButton('dashboard', 'Dashboard', '📊')}
        {renderTabButton('settings', 'Configuración', '⚙️')}
        {renderTabButton('tools', 'Herramientas', '🔧')}
      </View>

      <View style={styles.content}>
        <ScrollView
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'settings' && renderSettings()}
          {activeTab === 'tools' && renderTools()}
        </ScrollView>
      </View>

      {/* Modal de logos de equipos */}
      <Modal
        visible={showLogoModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowLogoModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Logos de Equipos</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowLogoModal(false)}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            {teamLogos.map((logo) => (
              <View key={logo.id} style={styles.logoItem}>
                <Image source={{ uri: logo.logoUrl }} style={styles.logoImage} />
                <View style={styles.logoInfo}>
                  <Text style={styles.logoTeamName}>{logo.teamName}</Text>
                  <Text style={styles.logoUrl}>{logo.logoUrl}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.gray[50],
  },
  loadingText: {
    fontSize: Typography.sizes.md,
    color: Colors.gray[600],
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[200],
  },
  headerTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.gray[900],
    textAlign: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[200],
  },
  tabButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  activeTabButton: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue[600],
  },
  tabIcon: {
    fontSize: Typography.sizes.lg,
    marginBottom: Spacing.xs,
  },
  tabText: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray[600],
  },
  activeTabText: {
    color: Colors.blue[600],
    fontWeight: Typography.weights.semibold,
  },
  content: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    padding: Spacing.lg,
  },
  sectionTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.gray[900],
    marginBottom: Spacing.lg,
  },
  sectionSubtitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray[800],
    marginBottom: Spacing.md,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  statCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: Spacing.lg,
    width: '48%',
    marginBottom: Spacing.md,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statNumber: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.weights.bold,
    color: Colors.blue[600],
    marginBottom: Spacing.xs,
  },
  statLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray[600],
    textAlign: 'center',
  },
  fieldLabel: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.gray[700],
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.gray[300],
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: Typography.sizes.md,
    color: Colors.gray[900],
    backgroundColor: Colors.white,
  },
  colorInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorPreview: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.gray[300],
  },
  colorInput: {
    flex: 1,
  },
  logoPreview: {
    width: 100,
    height: 60,
    marginTop: Spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray[300],
  },
  saveButton: {
    backgroundColor: Colors.blue[600],
    borderRadius: 8,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  saveButtonText: {
    color: Colors.white,
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
  },
  toolButton: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  toolButtonDisabled: {
    opacity: 0.6,
  },
  toolButtonText: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
  },
  toolButtonDesc: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray[600],
  },
  activityItem: {
    backgroundColor: Colors.white,
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activityText: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray[800],
    flex: 1,
  },
  activityTime: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray[500],
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[200],
  },
  modalTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray[900],
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.gray[200],
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: Typography.sizes.md,
    color: Colors.gray[600],
  },
  modalContent: {
    flex: 1,
    padding: Spacing.lg,
  },
  logoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[50],
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  logoImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: Spacing.md,
  },
  logoInfo: {
    flex: 1,
  },
  logoTeamName: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray[900],
    marginBottom: 2,
  },
  logoUrl: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray[600],
  },
});

export default AdminScreen;