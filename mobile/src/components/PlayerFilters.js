import React from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  TouchableOpacity 
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Colors, Typography, Spacing } from '../constants/theme';

const PlayerFilters = ({ filters, onFilterChange, onToggle, isVisible = true }) => {
  const updateFilter = (key, value) => {
    onFilterChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onFilterChange({
      position: '',
      maxPrice: '',
      minPoints: '',
      search: ''
    });
  };

  if (!isVisible) {
    return (
      <TouchableOpacity style={styles.toggleButton} onPress={onToggle}>
        <Text style={styles.toggleButtonText}>🔍 Filtros</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Filtros</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
            <Text style={styles.clearButtonText}>Limpiar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.closeButton} onPress={onToggle}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Primera fila: Posición y Búsqueda */}
      <View style={styles.row}>
        <View style={[styles.filterGroup, styles.halfWidth]}>
          <Text style={styles.label}>Posición</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={filters.position}
              onValueChange={(value) => updateFilter('position', value)}
              style={styles.picker}
            >
              <Picker.Item label="Todas" value="" />
              <Picker.Item label="Porteros" value="GOALKEEPER" />
              <Picker.Item label="Defensas" value="DEFENDER" />
              <Picker.Item label="Medios" value="MIDFIELDER" />
              <Picker.Item label="Delanteros" value="FORWARD" />
            </Picker>
          </View>
        </View>

        <View style={[styles.filterGroup, styles.halfWidth]}>
          <Text style={styles.label}>Jugador</Text>
          <TextInput
            style={styles.input}
            placeholder="Buscar por nombre"
            value={filters.search}
            onChangeText={(value) => updateFilter('search', value)}
            placeholderTextColor={Colors.gray[400]}
          />
        </View>
      </View>

      {/* Segunda fila: Puntos y Precio */}
      <View style={styles.row}>
        <View style={[styles.filterGroup, styles.halfWidth]}>
          <Text style={styles.label}>Puntos mín.</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: 50"
            value={filters.minPoints}
            onChangeText={(value) => updateFilter('minPoints', value)}
            keyboardType="numeric"
            placeholderTextColor={Colors.gray[400]}
          />
        </View>

        <View style={[styles.filterGroup, styles.halfWidth]}>
          <Text style={styles.label}>Precio máx.</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: 8.5"
            value={filters.maxPrice}
            onChangeText={(value) => updateFilter('maxPrice', value)}
            keyboardType="decimal-pad"
            placeholderTextColor={Colors.gray[400]}
          />
        </View>
      </View>

      {/* Indicadores de filtros activos */}
      <View style={styles.activeFilters}>
        {Object.entries(filters).map(([key, value]) => {
          if (!value) return null;
          
          const labels = {
            position: getPositionLabel(value),
            search: `"${value}"`,
            minPoints: `≥${value}pts`,
            maxPrice: `≤$${value}M`
          };

          return (
            <TouchableOpacity
              key={key}
              style={styles.filterTag}
              onPress={() => updateFilter(key, '')}
            >
              <Text style={styles.filterTagText}>{labels[key]}</Text>
              <Text style={styles.filterTagClose}>✕</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const getPositionLabel = (position) => {
  const labels = {
    GOALKEEPER: 'Porteros',
    DEFENDER: 'Defensas',
    MIDFIELDER: 'Medios',
    FORWARD: 'Delanteros'
  };
  return labels[position] || position;
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.sm,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  toggleButton: {
    backgroundColor: Colors.blue[600],
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.sm,
    alignItems: 'center',
  },
  toggleButtonText: {
    color: Colors.white,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray[900],
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    marginRight: Spacing.sm,
  },
  clearButtonText: {
    fontSize: Typography.sizes.sm,
    color: Colors.blue[600],
    fontWeight: Typography.weights.medium,
  },
  closeButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.gray[200],
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray[600],
  },
  row: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },
  filterGroup: {
    flex: 1,
  },
  halfWidth: {
    marginHorizontal: Spacing.xs,
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.gray[700],
    marginBottom: Spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.gray[300],
    borderRadius: 8,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    fontSize: Typography.sizes.sm,
    color: Colors.gray[900],
    backgroundColor: Colors.white,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: Colors.gray[300],
    borderRadius: 8,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  picker: {
    height: 44,
    width: '100%',
  },
  activeFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Spacing.xs,
  },
  filterTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.blue[50],
    borderColor: Colors.blue[200],
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    marginRight: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  filterTagText: {
    fontSize: Typography.sizes.xs,
    color: Colors.blue[700],
    marginRight: Spacing.xs,
  },
  filterTagClose: {
    fontSize: Typography.sizes.xs,
    color: Colors.blue[500],
    fontWeight: Typography.weights.bold,
  },
});

export default PlayerFilters;