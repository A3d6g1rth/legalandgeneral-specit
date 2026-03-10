import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { getProductById } from '../api/bffClient';
import { CartHeaderButton } from '../components/CartHeaderButton';
import { ErrorBanner } from '../components/ErrorBanner';
import { Product } from '../types/domain';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useCart } from '../hooks/useCart';

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'ProductDetail'>;
  route: RouteProp<RootStackParamList, 'ProductDetail'>;
};

export function ProductDetailScreen({ navigation, route }: Props) {
  const { productId } = route.params;
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const { addItem, cart, loading: cartLoading, error: cartError } = useCart();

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

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProductById(productId);
      setProduct(data);
      setSelectedQuantity(1);
    } catch {
      setError('Failed to load product details.');
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleAddToCart = useCallback(async () => {
    if (!product) return;
    await addItem(product.id, selectedQuantity);
    setAddedFeedback(true);
    setSelectedQuantity(1);
    setTimeout(() => setAddedFeedback(false), 2000);
  }, [product, addItem, selectedQuantity]);

  const cartItemQty = cart?.items.find((i) => i.productId === product?.id)?.quantity ?? 0;
  const effectiveAvailableStock = product ? product.stockLevel - cartItemQty : 0;

  const increment = useCallback(() => {
    if (!product) return;
    setSelectedQuantity((q) => Math.min(q + 1, effectiveAvailableStock));
  }, [product, effectiveAvailableStock]);

  const decrement = useCallback(() => {
    setSelectedQuantity((q) => Math.max(q - 1, 1));
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" testID="loading-indicator" />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.centered}>
        <Text>Product not found.</Text>
      </View>
    );
  }

  const isOutOfStock = effectiveAvailableStock <= 0;

  return (
    <ScrollView style={styles.outer} contentContainerStyle={styles.outerContent}>
      <View style={styles.container} testID="product-detail-root">
        {(error || cartError) && (
          <ErrorBanner message={error ?? cartError!} onDismiss={() => setError(null)} />
        )}
        <View style={styles.content}>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>{product.priceFormatted}</Text>
          <Text style={styles.category}>{product.category}</Text>
          <Text style={styles.description}>{product.description}</Text>
          <Text style={styles.stock}>
            {effectiveAvailableStock > 0 ? `${effectiveAvailableStock} in stock` : 'Out of stock'}
          </Text>

          {product.applicablePromotions.length > 0 && (
            <View style={styles.promotionsSection} testID="promotions-section">
              <Text style={styles.promotionsHeading}>Promotions</Text>
              {product.applicablePromotions.map((promo) => (
                <View key={promo.id} style={styles.promotionRow}>
                  <Text style={styles.promotionName}>{promo.name}</Text>
                  <Text style={styles.promotionDesc}>{promo.description}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.stepperRow}>
            <TouchableOpacity
              style={[styles.stepperBtn, isOutOfStock && styles.stepperBtnDisabled]}
              onPress={decrement}
              disabled={isOutOfStock || selectedQuantity <= 1}
              testID="quantity-decrement"
              accessibilityState={{ disabled: isOutOfStock || selectedQuantity <= 1 }}
            >
              <Text style={styles.stepperBtnText}>−</Text>
            </TouchableOpacity>
            <Text style={styles.quantityDisplay} testID="quantity-display">
              {selectedQuantity}
            </Text>
            <TouchableOpacity
              style={[styles.stepperBtn, isOutOfStock && styles.stepperBtnDisabled]}
              onPress={increment}
              disabled={isOutOfStock || selectedQuantity >= effectiveAvailableStock}
              testID="quantity-increment"
              accessibilityState={{ disabled: isOutOfStock || selectedQuantity >= effectiveAvailableStock }}
            >
              <Text style={styles.stepperBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.addBtn, isOutOfStock && styles.addBtnDisabled]}
            onPress={handleAddToCart}
            disabled={isOutOfStock || cartLoading}
            testID="add-to-cart-button"
            accessibilityState={{ disabled: isOutOfStock || cartLoading }}
          >
            <Text style={styles.addBtnText}>
              {cartLoading ? 'Adding...' : addedFeedback ? 'Added!' : 'Add to Cart'}
            </Text>
          </TouchableOpacity>

          {addedFeedback && (
            <TouchableOpacity
              style={styles.viewCartBtn}
              onPress={() => navigation.navigate('Cart')}
            >
              <Text style={styles.viewCartText}>View Cart →</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#fff' },
  outerContent: { alignItems: 'center' },
  container: { width: '100%', maxWidth: 960, minWidth: 320, backgroundColor: '#fff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 20 },
  name: { fontSize: 22, fontWeight: '700', color: '#1a1a1a', marginBottom: 8 },
  price: { fontSize: 20, color: '#2e7d32', fontWeight: '600', marginBottom: 4 },
  category: { fontSize: 13, color: '#888', textTransform: 'capitalize', marginBottom: 12 },
  description: { fontSize: 15, color: '#444', lineHeight: 22, marginBottom: 16 },
  stock: { fontSize: 14, color: '#555', marginBottom: 16 },
  promotionsSection: {
    backgroundColor: '#fff8e1',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#f9a825',
  },
  promotionsHeading: { fontSize: 13, fontWeight: '700', color: '#f57f17', marginBottom: 6 },
  promotionRow: { marginBottom: 4 },
  promotionName: { fontSize: 14, fontWeight: '600', color: '#1a1a1a' },
  promotionDesc: { fontSize: 13, color: '#555' },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepperBtn: {
    backgroundColor: '#1565c0',
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnDisabled: { backgroundColor: '#bdbdbd' },
  stepperBtnText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  quantityDisplay: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    minWidth: 48,
    textAlign: 'center',
  },
  addBtn: {
    backgroundColor: '#1565c0',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  addBtnDisabled: { backgroundColor: '#bdbdbd' },
  addBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  viewCartBtn: { marginTop: 12, alignItems: 'center' },
  viewCartText: { color: '#1565c0', fontSize: 15 },
});
