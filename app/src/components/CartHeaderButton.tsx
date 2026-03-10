import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface CartHeaderButtonProps {
  onPress: () => void;
  totalUnits: number;
}

export function CartHeaderButton({ onPress, totalUnits }: CartHeaderButtonProps) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.button} testID="cart-header-button">
      <Text style={styles.icon}>Cart</Text>
      {totalUnits > 0 && (
        <View style={styles.badge} testID="cart-badge">
          <Text style={styles.badgeText} testID="cart-badge-count">
            {totalUnits}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  icon: { fontSize: 15, color: '#1565c0', fontWeight: '600' },
  badge: {
    marginLeft: 4,
    backgroundColor: '#c62828',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
