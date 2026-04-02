import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  RefreshControl, 
  Modal,
  TouchableOpacity,
  SafeAreaView,
  Alert
} from 'react-native';
import { Colors, Typography, Spacing } from '../constants/theme';
import FantasyField from '../components/FantasyField';
import PlayerFilters from '../components/PlayerFilters';
import PlayerList from '../components/PlayerList';
import apiService from '../services/apiService';

const MyTeamScreen = () => {
  const [team, setTeam] = useState(null);
  const [selections, setSelections] = useState([]);
  const [availablePlayers, setAvailablePlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [filters, setFilters] = useState({
    position: '',
    maxPrice: '',
    minPoints: '',
    search: ''
  });

  useEffect(() => {
    loadTeamData();
  }, []);

  useEffect(() => {
    if (showPlayerModal) {
      loadAvailablePlayers();
    }
  }, [filters, showPlayerModal, selectedPosition]);

  const loadTeamData = async () => {
    try {
      setLoading(true);
      const response = await apiService.fantasy.getTeams();
      
      if (response.success && response.teams && response.teams.length > 0) {
        const userTeam = response.teams[0];
        setTeam(userTeam);
        setSelections(userTeam.selections || []);
      }
    } catch (error) {
      console.error('Error loading team:', error);
      Alert.alert('Error', 'No se pudo cargar el equipo');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailablePlayers = async () => {
    try {
      const queryFilters = {
        ...filters,
        sortBy: 'totalPoints',
        sortOrder: 'desc'
      };
      
      if (selectedPosition && selectedPosition !== 'BENCH') {
        queryFilters.position = selectedPosition;
      }
      
      const response = await apiService.players.getPlayers(queryFilters);
      
      if (response.success) {
        setAvailablePlayers(response.data || []);
      }
    } catch (error) {
      console.error('Error loading players:', error);
      Alert.alert('Error', 'No se pudieron cargar los jugadores');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTeamData();
    setRefreshing(false);
  };

  const handlePositionPress = (position, index = 0) => {
    setSelectedPosition(position);
    setSelectedIndex(index);
    setFilters(prev => ({
      ...prev,
      position: position === 'BENCH' ? '' : position
    }));
    setShowPlayerModal(true);
  };

  const handleSelectPlayer = async (player) => {
    try {
      if (!team) return;

      const response = await apiService.fantasy.addPlayerToTeam(
        team.id, 
        player.id, 
        selectedPosition === 'BENCH' ? null : selectedPosition
      );

      if (response.success) {
        Alert.alert('Éxito', `${player.name} agregado al equipo`);
        setShowPlayerModal(false);
        await loadTeamData();
      }
    } catch (error) {
      console.error('Error selecting player:', error);
      Alert.alert('Error', error.message || 'No se pudo agregar el jugador');
    }
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  const toggleFilters = () => {
    setShowFilters(!showFilters);
  };

  const getTeamStats = () => {
    if (!team) return { budget: 110, totalPoints: 0, playersCount: 0 };
    
    const totalValue = selections.reduce((sum, selection) => {
      return sum + (selection.player?.price || 0);
    }, 0);

    const totalPoints = selections.reduce((sum, selection) => {
      return sum + (selection.player?.totalPoints || 0);
    }, 0);

    return {
      budget: 110 - totalValue,
      totalPoints,
      playersCount: selections.length
    };
  };

  const stats = getTeamStats();

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Cargando tu equipo...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Mi Equipo</Text>
          {team && (
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>${stats.budget.toFixed(1)}M</Text>
                <Text style={styles.statLabel}>Presupuesto</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.totalPoints}</Text>
                <Text style={styles.statLabel}>Puntos</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.playersCount}/15</Text>
                <Text style={styles.statLabel}>Jugadores</Text>
              </View>
            </View>
          )}
        </View>

        {/* Campo de fútbol */}
        <View style={styles.fieldContainer}>
          <FantasyField 
            selections={selections}
            onPositionPress={handlePositionPress}
          />
        </View>

        {/* Botón para ver jugadores disponibles */}
        <TouchableOpacity 
          style={styles.playersButton}
          onPress={() => setShowPlayerModal(true)}
        >
          <Text style={styles.playersButtonText}>
            Ver Jugadores Disponibles
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal de jugadores */}
      <Modal
        visible={showPlayerModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPlayerModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selectedPosition ? `Seleccionar ${selectedPosition}` : 'Jugadores Disponibles'}
            </Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowPlayerModal(false)}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <PlayerFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            onToggle={toggleFilters}
            isVisible={showFilters}
          />

          <PlayerList
            players={availablePlayers}
            onSelectPlayer={handleSelectPlayer}
            selectedPosition={selectedPosition}
            loading={loading}
          />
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.xl,
  },
  header: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    marginBottom: Spacing.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  title: {
    fontSize: Typography.sizes['2xl'],
    fontWeight: Typography.weights.bold,
    color: Colors.gray[900],
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.gray[900],
    marginBottom: 2,
  },
  statLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray[600],
    textTransform: 'uppercase',
  },
  fieldContainer: {
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  playersButton: {
    backgroundColor: Colors.blue[600],
    marginHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  playersButtonText: {
    color: Colors.white,
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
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
    backgroundColor: Colors.white,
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
});

export default MyTeamScreen;