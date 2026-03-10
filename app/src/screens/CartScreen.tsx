import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useFocusEffect } from '@react-navigation/native';
import { ErrorBanner } from '../components/ErrorBanner';
import { CartItemView } from '../types/domain';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useCart } from '../hooks/useCart';

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'Cart'>;
};

export function CartScreen({ navigation }: Props) {
  const { cart, loading, error, cartExpired, removeItem, refreshCart, resetCart } = useCart();

  useFocusEffect(
    React.useCallback(() => {
      refreshCart();
    }, [refreshCart]),
  );

  if (loading && !cart) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" testID="loading-indicator" />
      </View>
    );
  }

  if (cartExpired) {
    return (
      <View style={styles.centered}>
        <Text style={styles.expiredText}>
          Your cart has expired due to inactivity.
        </Text>
        <TouchableOpacity
          style={styles.newCartBtn}
          onPress={() => {
            resetCart();
            navigation.navigate('ProductListing');
          }}
        >
          <Text style={styles.newCartBtnText}>Start New Cart</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText} testID="empty-cart-message">
          Your cart is empty
        </Text>
        <TouchableOpacity
          style={styles.shopBtn}
          onPress={() => navigation.navigate('ProductListing')}
        >
          <Text style={styles.shopBtnText}>Browse Products</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.outer}>
      <View style={styles.container} testID="cart-root">
      {error && <ErrorBanner message={error} />}
      <FlatList
        data={items}
        keyExtractor={(item: CartItemView) => item.productId}
        renderItem={({ item }: { item: CartItemView }) => (
          <View style={styles.itemRow} testID={`cart-item-${item.productId}`}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{item.productName}</Text>
              <Text style={styles.itemMeta}>
                {item.unitPriceFormatted} × {item.quantity} = {item.lineTotalFormatted}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => removeItem(item.productId)}
              testID={`remove-item-${item.productId}`}
            >
              <Text style={styles.removeBtnText}>Remove</Text>
            </TouchableOpacity>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListFooterComponent={() => (
          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{cart?.subtotalFormatted}</Text>
            </View>
            {(cart?.appliedDiscounts ?? []).map((d) => (
              <View key={d.discountId} style={styles.discountRow}>
                <Text style={styles.discountLabel}>{d.discountName}</Text>
                <Text style={styles.discountValue}>-{d.savingFormatted}</Text>
              </View>
            ))}
            <View style={[styles.totalRow, styles.grandTotal]}>
              <Text style={styles.grandTotalLabel}>Total</Text>
              <Text style={styles.grandTotalValue}>{cart?.totalFormatted}</Text>
            </View>
            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={() => navigation.navigate('Checkout')}
              testID="checkout-button"
            >
              <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
            </TouchableOpacity>
          </View>
        )}
      />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#fff', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#fff', width: '100%', maxWidth: 960, minWidth: 320 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyText: { fontSize: 18, color: '#888', marginBottom: 20 },
  expiredText: { fontSize: 16, color: '#c62828', textAlign: 'center', marginBottom: 20 },
  shopBtn: { backgroundColor: '#1565c0', padding: 12, borderRadius: 8 },
  shopBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  newCartBtn: { backgroundColor: '#1565c0', padding: 12, borderRadius: 8, marginTop: 8 },
  newCartBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  itemRow: { flexDirection: 'row', padding: 16, alignItems: 'center' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  itemMeta: { fontSize: 13, color: '#666', marginTop: 2 },
  removeBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  removeBtnText: { color: '#c62828', fontSize: 13, fontWeight: '600' },
  separator: { height: 1, backgroundColor: '#f0f0f0' },
  footer: { padding: 16 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  totalLabel: { fontSize: 15, color: '#555' },
  totalValue: { fontSize: 15, color: '#555' },
  discountRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  discountLabel: { fontSize: 14, color: '#2e7d32' },
  discountValue: { fontSize: 14, color: '#2e7d32' },
  grandTotal: { borderTopWidth: 1, borderTopColor: '#e0e0e0', marginTop: 8, paddingTop: 8 },
  grandTotalLabel: { fontSize: 17, fontWeight: '700', color: '#1a1a1a' },
  grandTotalValue: { fontSize: 17, fontWeight: '700', color: '#1a1a1a' },
  checkoutBtn: {
    backgroundColor: '#2e7d32',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  checkoutBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
