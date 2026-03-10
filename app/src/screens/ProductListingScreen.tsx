import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { getProducts } from '../api/bffClient';
import { CartHeaderButton } from '../components/CartHeaderButton';
import { ErrorBanner } from '../components/ErrorBanner';
import { Product } from '../types/domain';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useCart } from '../hooks/useCart';

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'ProductListing'>;
};

export function ProductListingScreen({ navigation }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { cart } = useCart();

  const totalUnits = cart?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <CartHeaderButton
          onPress={() => navigation.navigate('Cart')}
          totalUnits={totalUnits}
        />
      ),
    });
  }, [navigation, totalUnits]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProducts();
      setProducts(data);
    } catch {
      setError('Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" testID="loading-indicator" />
      </View>
    );
  }

  return (
    <View style={styles.outer}>
      <View style={styles.container} testID="product-listing-root">
        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const cartItemQty = cart?.items.find(i => i.productId === item.id)?.quantity ?? 0;
            const effectiveInStock = (item.stockLevel - cartItemQty) > 0;
            return (
              <TouchableOpacity
                style={styles.productRow}
                onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
                testID={`product-item-${item.id}`}
              >
                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{item.name}</Text>
                  <Text style={styles.productPrice}>{item.priceFormatted}</Text>
                  {item.applicablePromotions.length > 0 && (
                    <Text
                      style={styles.promotionBadge}
                      testID={`promotion-badge-${item.id}`}
                    >
                      {item.applicablePromotions[0].name}
                    </Text>
                  )}
                </View>
                <Text
                  style={[styles.stockBadge, effectiveInStock ? styles.inStock : styles.outOfStock]}
                  testID={`stock-badge-${item.id}`}
                >
                  {effectiveInStock ? 'In Stock' : 'Out of Stock'}
                </Text>
              </TouchableOpacity>
            );
          }}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#fff', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#fff', width: '100%', maxWidth: 960, minWidth: 320 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    justifyContent: 'space-between',
  },
  productInfo: { flex: 1 },
  productName: { fontSize: 16, fontWeight: '600', color: '#1a1a1a' },
  productPrice: { fontSize: 14, color: '#444', marginTop: 2 },
  promotionBadge: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
    color: '#f57f17',
    backgroundColor: '#fff8e1',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  stockBadge: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  inStock: { backgroundColor: '#e8f5e9', color: '#2e7d32' },
  outOfStock: { backgroundColor: '#ffebee', color: '#c62828' },
  separator: { height: 1, backgroundColor: '#f0f0f0' },
});
