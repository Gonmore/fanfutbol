import React from 'react';
import { 
  View, 
  TouchableOpacity, 
  Image, 
  Text, 
  StyleSheet, 
  Dimensions 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing } from '../constants/theme';

const { width: screenWidth } = Dimensions.get('window');

const FantasyField = ({ selections = [], onPositionPress }) => {
  const fieldWidth = screenWidth - 32; // 16px padding on each side
  const fieldHeight = fieldWidth * 0.7; // Aspect ratio 10:7 for football field

  const formation = [
    { pos: 'GOALKEEPER', count: 2, x: [45, 55], y: 85 },
    { pos: 'DEFENDER', count: 5, x: [15, 25, 50, 75, 85], y: 65 },
    { pos: 'MIDFIELDER', count: 5, x: [15, 30, 50, 70, 85], y: 45 },
    { pos: 'FORWARD', count: 3, x: [25, 50, 75], y: 20 }
  ];

  const getPlayersForPosition = (position) => {
    return selections.filter(s => {
      const playerPos = s.player?.position;
      // Soportar ambos formatos: GOALKEEPER/Goalkeeper, FORWARD/Attacker/Forward, etc.
      if (position === 'GOALKEEPER') return playerPos === 'GOALKEEPER' || playerPos === 'Goalkeeper';
      if (position === 'DEFENDER') return playerPos === 'DEFENDER' || playerPos === 'Defender';
      if (position === 'MIDFIELDER') return playerPos === 'MIDFIELDER' || playerPos === 'Midfielder';
      if (position === 'FORWARD') return playerPos === 'FORWARD' || playerPos === 'Attacker' || playerPos === 'Forward';
      return false;
    });
  };

  const PlayerSlot = ({ position, index, player, x, y }) => {
    const isEmpty = !player;
    const slotSize = 44;
    
    // Position absolute coordinates
    const left = (fieldWidth * x / 100) - (slotSize / 2);
    const top = (fieldHeight * y / 100) - (slotSize / 2);

    return (
      <TouchableOpacity
        style={[styles.playerSlot, { left, top, width: slotSize, height: slotSize }]}
        onPress={() => onPositionPress(position, index)}
        activeOpacity={0.7}
      >
        {isEmpty ? (
          <View style={styles.emptySlot}>
            <Text style={styles.emptySlotIcon}>👤</Text>
          </View>
        ) : (
          <View style={styles.playerContainer}>
            {/* Espacio superior - 5% */}
            <View style={styles.spacer5} />
            
            {/* Logo del equipo - 60% */}
            <View style={styles.logoContainer}>
              {player.team?.logo ? (
                <Image 
                  source={{ uri: player.team.logo }}
                  style={styles.teamLogoLarge}
                  resizeMode="contain"
                />
              ) : (
                <Text style={styles.emptySlotIcon}>👤</Text>
              )}
            </View>

            {/* Espacio entre logo y datos - 5% */}
            <View style={styles.spacer5} />

            {/* Información del jugador - 25% */}
            <View style={styles.playerInfoContainer}>
              <View style={styles.playerInfoCard}>
                <Text style={styles.playerNameCard} numberOfLines={1}>
                  {player.name?.split(' ').slice(-1)[0].substring(0, 10) || ''}
                </Text>
                <Text style={styles.playerPrice} numberOfLines={1}>
                  ${player.price}M
                </Text>
              </View>
            </View>

            {/* Espacio inferior - 5% */}
            <View style={styles.spacer5} />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderFieldLines = () => (
    <View style={styles.fieldLines}>
      {/* Center line */}
      <View style={[styles.line, styles.centerLine]} />
      
      {/* Center circle */}
      <View style={styles.centerCircle} />
      
      {/* Goal areas */}
      <View style={[styles.goalArea, styles.topGoalArea]} />
      <View style={[styles.goalArea, styles.bottomGoalArea]} />
      
      {/* Penalty areas */}
      <View style={[styles.penaltyArea, styles.topPenaltyArea]} />
      <View style={[styles.penaltyArea, styles.bottomPenaltyArea]} />
    </View>
  );

  return (
    <View style={[styles.container, { width: fieldWidth, height: fieldHeight }]}>
      <LinearGradient
        colors={['#22c55e', '#16a34a', '#15803d']}
        style={styles.field}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {renderFieldLines()}
        
        {/* Render all player positions */}
        {formation.map((pos) => {
          const players = getPlayersForPosition(pos.pos);

          if (Array.isArray(pos.x)) {
            return pos.x.map((x, index) => (
              <PlayerSlot
                key={`${pos.pos}-${index}`}
                position={pos.pos}
                index={index}
                player={players[index]?.player}
                x={x}
                y={pos.y}
              />
            ));
          }

          return (
            <PlayerSlot
              key={pos.pos}
              position={pos.pos}
              index={0}
              player={players[0]?.player}
              x={pos.x}
              y={pos.y}
            />
          );
        })}
      </LinearGradient>
      
      {/* Formation label */}
      <View style={styles.benchLabel}>
        <Text style={styles.benchLabelText}>2-5-5-3 (15 JUGADORES)</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  field: {
    flex: 1,
    position: 'relative',
  },
  fieldLines: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  line: {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    position: 'absolute',
  },
  centerLine: {
    width: '100%',
    height: 2,
    top: '50%',
    marginTop: -1,
  },
  centerCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -30,
    marginLeft: -30,
  },
  goalArea: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    position: 'absolute',
    left: '50%',
    width: 80,
    height: 40,
    marginLeft: -40,
  },
  topGoalArea: {
    top: 8,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderTopWidth: 0,
  },
  bottomGoalArea: {
    bottom: 8,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderBottomWidth: 0,
  },
  penaltyArea: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    position: 'absolute',
    left: '50%',
    width: 120,
    height: 60,
    marginLeft: -60,
  },
  topPenaltyArea: {
    top: 16,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderTopWidth: 0,
  },
  bottomPenaltyArea: {
    bottom: 16,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderBottomWidth: 0,
  },
  playerSlot: {
    position: 'absolute',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptySlot: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptySlotIcon: {
    fontSize: 20,
    color: 'white',
  },
  playerContainer: {
    width: '100%',
    height: '100%',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  spacer5: {
    height: '5%',
  },
  logoContainer: {
    height: '60%',
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  teamLogoLarge: {
    width: '90%',
    height: '90%',
  },
  playerInfoContainer: {
    height: '25%',
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playerInfoCard: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 3,
    paddingHorizontal: 3,
    paddingVertical: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
    maxWidth: '100%',
  },
  playerNameCard: {
    fontSize: 7,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
  },
  playerPrice: {
    fontSize: 6,
    fontWeight: 'bold',
    color: '#16a34a',
    textAlign: 'center',
  },
  benchLabel: {
    position: 'absolute',
    right: 4,
    top: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  benchLabelText: {
    fontSize: 8,
    color: 'white',
    fontWeight: 'bold',
  },
});

export default FantasyField;