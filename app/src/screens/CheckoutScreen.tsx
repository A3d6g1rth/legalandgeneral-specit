import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ErrorBanner } from '../components/ErrorBanner';
import { OrderSummary, InsufficientItem } from '../types/domain';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useCart } from '../hooks/useCart';

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'Checkout'>;
};

export function CheckoutScreen({ navigation }: Props) {
  const { cart, loading, error, cartExpired, checkout, resetCart } = useCart();
  const [order, setOrder] = useState<OrderSummary | null>(null);
  const [failureReason, setFailureReason] = useState<string | null>(null);
  const [insufficientItems, setInsufficientItems] = useState<InsufficientItem[]>([]);

  const handleCheckout = async () => {
    const result = await checkout();
    if (!result) return;

    if (result.result === 'SUCCESS' && result.order) {
      setOrder(result.order);
    } else if (result.result === 'FAILURE') {
      setFailureReason(result.message ?? 'Checkout failed.');
      setInsufficientItems(result.insufficientItems ?? []);
    }
  };

  const handleStartNewCart = () => {
    resetCart();
    navigation.navigate('ProductListing');
  };

  if (cartExpired) {
    return (
      <View style={styles.centered}>
        <Text style={styles.expiredTitle}>Cart Expired</Text>
        <Text style={styles.expiredMsg}>
          Your cart has expired due to inactivity. Please start a new shopping session.
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleStartNewCart}>
          <Text style={styles.primaryBtnText}>Start New Cart</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Success state
  if (order) {
    return (
      <ScrollView style={styles.outer} contentContainerStyle={styles.outerContent} testID="order-summary">
        <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.successTitle}>Thank you for your order!</Text>
          <Text style={styles.orderId}>Order: {order.orderId}</Text>

          {order.items.map((item) => (
            <View key={item.productId} style={styles.orderItem}>
              <Text style={styles.orderItemName}>
                {item.productName} × {item.quantity}
              </Text>
              <Text style={styles.orderItemTotal}>{item.lineTotalFormatted}</Text>
            </View>
          ))}

          <View style={styles.divider} />

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{order.subtotalFormatted}</Text>
          </View>

          {order.appliedDiscounts.map((d) => (
            <View key={d.discountId} style={styles.summaryRow}>
              <Text style={styles.discountLabel} testID={`discount-${d.discountId}`}>
                {d.discountName}
              </Text>
              <Text style={styles.discountValue}>-{d.savingFormatted}</Text>
            </View>
          ))}

          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Paid</Text>
            <Text style={styles.totalValue} testID="order-total">
              {order.totalFormatted}
            </Text>
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={handleStartNewCart}>
            <Text style={styles.primaryBtnText}>Continue Shopping</Text>
          </TouchableOpacity>
        </View>
        </View>
      </ScrollView>
    );
  }

  // Failure state
  if (failureReason) {
    return (
      <ScrollView style={styles.outer} contentContainerStyle={styles.outerContent}>
        <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.failureTitle}>Checkout Failed</Text>
          <Text style={styles.failureMsg}>{failureReason}</Text>

          {insufficientItems.map((item) => (
            <View key={item.productId} style={styles.insufficientItem}>
              <Text style={styles.insufficientName}>{item.productName}</Text>
              <Text style={styles.insufficientDetail} testID={`insufficient-${item.productId}`}>
                You requested {item.requestedQuantity}, only {item.availableQuantity} available.
              </Text>
            </View>
          ))}

          <TouchableOpacity style={styles.primaryBtn} onPress={handleStartNewCart}>
            <Text style={styles.primaryBtnText}>Start New Cart</Text>
          </TouchableOpacity>
        </View>
        </View>
      </ScrollView>
    );
  }

  // Pre-checkout confirmation
  return (
    <ScrollView style={styles.outer} contentContainerStyle={styles.outerContent}>
      <View style={styles.container}>
      <View style={styles.content}>
        {error && <ErrorBanner message={error} />}

        <Text style={styles.sectionTitle}>Order Summary</Text>

        {(cart?.items ?? []).map((item) => (
          <View key={item.productId} style={styles.orderItem}>
            <Text style={styles.orderItemName}>
              {item.productName} × {item.quantity}
            </Text>
            <Text style={styles.orderItemTotal}>{item.lineTotalFormatted}</Text>
          </View>
        ))}

        <View style={styles.divider} />

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total</Text>
          <Text style={styles.summaryValue}>{cart?.totalFormatted ?? '£0.00'}</Text>
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, loading && styles.disabledBtn]}
          onPress={handleCheckout}
          disabled={loading}
          testID="confirm-checkout-button"
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>Confirm Checkout</Text>
          )}
        </TouchableOpacity>
      </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#fff' },
  outerContent: { alignItems: 'center' },
  container: { width: '100%', maxWidth: 960, minWidth: 320, backgroundColor: '#fff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  content: { padding: 20 },
  successTitle: { fontSize: 24, fontWeight: '700', color: '#2e7d32', marginBottom: 4 },
  orderId: { fontSize: 12, color: '#888', marginBottom: 20 },
  failureTitle: { fontSize: 22, fontWeight: '700', color: '#c62828', marginBottom: 8 },
  failureMsg: { fontSize: 15, color: '#555', marginBottom: 16 },
  expiredTitle: { fontSize: 22, fontWeight: '700', color: '#c62828', marginBottom: 8 },
  expiredMsg: { fontSize: 15, color: '#555', textAlign: 'center', marginBottom: 20 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a1a', marginBottom: 16 },
  orderItem: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  orderItemName: { fontSize: 14, color: '#333', flex: 1 },
  orderItemTotal: { fontSize: 14, color: '#333' },
  divider: { height: 1, backgroundColor: '#e0e0e0', marginVertical: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  summaryLabel: { fontSize: 15, color: '#555' },
  summaryValue: { fontSize: 15, color: '#555' },
  discountLabel: { fontSize: 14, color: '#2e7d32' },
  discountValue: { fontSize: 14, color: '#2e7d32' },
  totalRow: { marginTop: 8 },
  totalLabel: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
  totalValue: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
  insufficientItem: { backgroundColor: '#ffebee', padding: 12, borderRadius: 6, marginBottom: 8 },
  insufficientName: { fontSize: 14, fontWeight: '600', color: '#c62828' },
  insufficientDetail: { fontSize: 13, color: '#555', marginTop: 2 },
  primaryBtn: {
    backgroundColor: '#1565c0',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  disabledBtn: { backgroundColor: '#bdbdbd' },
});
