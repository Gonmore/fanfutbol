import React from 'react';
import { 
  View, 
  Text, 
  Image, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet 
} from 'react-native';
import { Colors, Typography, Spacing } from '../constants/theme';

const PlayerList = ({ 
  players = [], 
  onSelectPlayer, 
  selectedPosition = '',
  loading = false,
  onLoadMore,
  hasMorePlayers = false
}) => {
  const getPositionColor = (position) => {
    const colors = {
      GOALKEEPER: { bg: Colors.yellow[100], text: Colors.yellow[800], border: Colors.yellow[300] },
      DEFENDER: { bg: Colors.blue[100], text: Colors.blue[800], border: Colors.blue[300] },
      MIDFIELDER: { bg: Colors.green[100], text: Colors.green[800], border: Colors.green[300] },
      FORWARD: { bg: Colors.red[100], text: Colors.red[800], border: Colors.red[300] }
    };
    return colors[position] || { bg: Colors.gray[100], text: Colors.gray[800], border: Colors.gray[300] };
  };

  const getPositionShort = (position) => {
    const shorts = {
      GOALKEEPER: 'POR',
      DEFENDER: 'DEF',
      MIDFIELDER: 'MED',
      FORWARD: 'DEL'
    };
    return shorts[position] || position;
  };

  const renderPlayer = ({ item: player }) => {
    const positionColors = getPositionColor(player.position);
    
    return (
      <TouchableOpacity
        style={styles.playerCard}
        onPress={() => onSelectPlayer(player)}
        activeOpacity={0.7}
      >
        <View style={styles.playerHeader}>
          <View style={styles.playerInfo}>
            <Image 
              source={{ 
                uri: player.team?.logo || 'https://via.placeholder.com/32x32?text=T' 
              }}
              style={styles.teamLogo}
              defaultSource={{ uri: 'https://via.placeholder.com/32x32?text=T' }}
            />
            <View style={styles.playerDetails}>
              <Text style={styles.playerName} numberOfLines={1}>
                {player.name}
              </Text>
              <Text style={styles.teamName} numberOfLines={1}>
                {player.team?.name || 'Sin equipo'}
              </Text>
            </View>
          </View>
          
          <View style={[
            styles.positionBadge,
            { 
              backgroundColor: positionColors.bg,
              borderColor: positionColors.border
            }
          ]}>
            <Text style={[styles.positionText, { color: positionColors.text }]}>
              {getPositionShort(player.position)}
            </Text>
          </View>
        </View>

        <View style={styles.playerStats}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{player.totalPoints || 0}</Text>
            <Text style={styles.statLabel}>Puntos</Text>
          </View>
          
          <View style={styles.statItem}>
            <Text style={[styles.statValue, styles.priceValue]}>
              ${player.price || 0}M
            </Text>
            <Text style={styles.statLabel}>Precio</Text>
          </View>
          
          {player.form && (
            <View style={styles.statItem}>
              <Text style={[
                styles.statValue, 
                { color: player.form >= 0 ? Colors.green[600] : Colors.red[600] }
              ]}>
                {player.form > 0 ? '+' : ''}{player.form}
              </Text>
              <Text style={styles.statLabel}>Forma</Text>
            </View>
          )}
        </View>

        <TouchableOpacity 
          style={styles.selectButton}
          onPress={() => onSelectPlayer(player)}
        >
          <Text style={styles.selectButtonText}>Seleccionar</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>
        {selectedPosition ? `${selectedPosition}S` : 'JUGADORES DISPONIBLES'}
      </Text>
      <Text style={styles.headerSubtitle}>
        {players.length} jugadores encontrados
      </Text>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>🔍</Text>
      <Text style={styles.emptyTitle}>No hay jugadores</Text>
      <Text style={styles.emptySubtitle}>
        Intenta ajustar los filtros de búsqueda
      </Text>
    </View>
  );

  const renderFooter = () => {
    if (!hasMorePlayers) return null;
    
    return (
      <TouchableOpacity style={styles.loadMoreButton} onPress={onLoadMore}>
        <Text style={styles.loadMoreText}>Cargar más jugadores</Text>
      </TouchableOpacity>
    );
  };

  if (loading && players.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Cargando jugadores...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={players}
        renderItem={renderPlayer}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  listContainer: {
    padding: Spacing.md,
  },
  header: {
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  headerTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.gray[900],
    marginBottom: Spacing.xs,
  },
  headerSubtitle: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray[600],
  },
  playerCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: Spacing.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  playerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  playerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  teamLogo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: Spacing.sm,
  },
  playerDetails: {
    flex: 1,
  },
  playerName: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray[900],
    marginBottom: 2,
  },
  teamName: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray[600],
  },
  positionBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: 12,
    borderWidth: 1,
  },
  positionText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
  },
  playerStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.gray[100],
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
  priceValue: {
    color: Colors.green[600],
  },
  statLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray[500],
    textTransform: 'uppercase',
  },
  selectButton: {
    backgroundColor: Colors.blue[600],
    borderRadius: 8,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  selectButtonText: {
    color: Colors.white,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
  },
  separator: {
    height: Spacing.sm,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl * 2,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray[900],
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray[600],
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  loadingText: {
    fontSize: Typography.sizes.md,
    color: Colors.gray[600],
  },
  loadMoreButton: {
    backgroundColor: Colors.gray[100],
    borderRadius: 8,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  loadMoreText: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray[700],
    fontWeight: Typography.weights.medium,
  },
});

export default PlayerList;