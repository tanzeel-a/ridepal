import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adapty } from 'react-native-adapty';
import type { AdaptyPaywall, AdaptyPaywallProduct, AdaptyProfile } from 'react-native-adapty';
import { Colors, FontSize, BorderRadius, MonoFont } from '@/constants/theme';

interface PaywallModalProps {
  visible: boolean;
  ridesUsed: number;
  isIndia: boolean;
  onSuccess: (profile: AdaptyProfile) => void;
  onClose: () => void;
}

interface Plan {
  product: AdaptyPaywallProduct;
  label: string;
  highlight?: boolean;
}

export default function PaywallModal({
  visible,
  ridesUsed,
  isIndia,
  onSuccess,
  onClose,
}: PaywallModalProps) {
  const [paywall, setPaywall] = useState<AdaptyPaywall | null>(null);
  const [products, setProducts] = useState<AdaptyPaywallProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(1);

  useEffect(() => {
    if (visible) {
      loadPaywall();
    }
  }, [visible]);

  const loadPaywall = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const pw = await adapty.getPaywall(
        process.env.EXPO_PUBLIC_ADAPTY_PLACEMENT_ID ?? 'ridepal_premium'
      );
      setPaywall(pw);
      const prods = await adapty.getPaywallProducts(pw);
      setProducts(prods);
    } catch (err) {
      setError('Could not load plans. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurchase = async (product: AdaptyPaywallProduct) => {
    try {
      setIsPurchasing(true);
      setError(null);
      const result = await adapty.makePurchase(product);
      switch (result.type) {
        case 'success':
          onSuccess(result.profile);
          break;
        case 'user_cancelled':
          break;
        case 'pending':
          setError('Purchase pending approval');
          break;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Purchase failed');
    } finally {
      setIsPurchasing(false);
    }
  };

  const getPlanLabel = (index: number): string => {
    if (isIndia) {
      const labels = ['50 rides / month', 'Unlimited / month', 'Annual (best value)'];
      return labels[index] ?? '';
    }
    const labels = ['50 rides / month', 'Unlimited / month', 'Annual (best value)'];
    return labels[index] ?? '';
  };

  const getExpectedPrice = (index: number): string => {
    if (isIndia) {
      const prices = ['₹100', '₹200', '₹1,000'];
      return prices[index] ?? '';
    }
    const prices = ['$1.99', '$4.99', '$19.99'];
    return prices[index] ?? '';
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>UPGRADE_PLAN</Text>
              <Text style={styles.subtitle}>
                {ridesUsed >= 10
                  ? `Free rides used: ${ridesUsed}/10`
                  : `${10 - ridesUsed} free rides remaining`}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} disabled={isPurchasing}>
              <Ionicons name="close" size={22} color={Colors.muted} />
            </TouchableOpacity>
          </View>

          {/* Free rides used info */}
          <View style={styles.bannerRow}>
            <Ionicons name="flash" size={14} color={Colors.warning} />
            <Text style={styles.bannerText}>
              {'You\'ve used all 10 free fare-splits. Upgrade to continue matching!'}
            </Text>
          </View>

          {isLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.loadingText}>Loading plans...</Text>
            </View>
          ) : error && products.length === 0 ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={loadPaywall}>
                <Text style={styles.retryText}>retry()</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Plans */}
              <View style={styles.plansContainer}>
                {(products.length > 0 ? products : Array(3).fill(null)).map((product, i) => {
                  const isSelected = selectedIndex === i;
                  const isHighlighted = i === 1;
                  return (
                    <TouchableOpacity
                      key={product?.vendorProductId ?? i}
                      style={[
                        styles.planCard,
                        isSelected && styles.planCardSelected,
                        isHighlighted && styles.planCardHighlighted,
                      ]}
                      onPress={() => setSelectedIndex(i)}
                      disabled={isPurchasing}
                      activeOpacity={0.85}
                    >
                      {isHighlighted && (
                        <View style={styles.popularBadge}>
                          <Text style={styles.popularText}>POPULAR</Text>
                        </View>
                      )}
                      <View style={styles.planRow}>
                        <View style={styles.radioOuter}>
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                        <View style={styles.planInfo}>
                          <Text style={styles.planName}>
                            {product?.localizedTitle ?? `Plan ${i + 1}`}
                          </Text>
                          <Text style={styles.planPeriod}>{getPlanLabel(i)}</Text>
                        </View>
                        <View style={styles.priceBox}>
                          <Text style={styles.price}>
                            {product?.price?.localizedString ?? getExpectedPrice(i)}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Locale Note */}
              <View style={styles.localeNote}>
                <Ionicons name="location-outline" size={12} color={Colors.muted} />
                <Text style={styles.localeText}>
                  {isIndia ? 'Prices shown in INR for India' : 'Prices auto-converted to local currency'}
                </Text>
              </View>

              {/* CTA */}
              <TouchableOpacity
                style={[styles.ctaBtn, isPurchasing && styles.ctaBtnDisabled]}
                onPress={() => {
                  const product = products[selectedIndex];
                  if (product) handlePurchase(product);
                }}
                disabled={isPurchasing || products.length === 0}
                activeOpacity={0.85}
              >
                {isPurchasing ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={styles.ctaText}>GET_PREMIUM →</Text>
                )}
              </TouchableOpacity>

              {error && (
                <Text style={styles.purchaseError}>{error}</Text>
              )}

              <TouchableOpacity style={styles.restoreBtn} disabled={isPurchasing}>
                <Text style={styles.restoreText}>restore_purchases()</Text>
              </TouchableOpacity>

              <View style={styles.legalRow}>
                <Text style={styles.legalText}>
                  Subscription auto-renews unless cancelled 24h before renewal.
                </Text>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    paddingBottom: 12,
  },
  title: {
    fontFamily: MonoFont,
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.heading,
    letterSpacing: 1,
  },
  subtitle: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
    marginTop: 2,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.warningLight,
    marginHorizontal: 20,
    borderRadius: BorderRadius.sm,
    padding: 10,
    marginBottom: 16,
  },
  bannerText: {
    flex: 1,
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.warning,
    fontWeight: '600',
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  errorBox: {
    padding: 32,
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.error,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.sm,
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  retryText: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '700',
  },
  plansContainer: {
    paddingHorizontal: 20,
    gap: 10,
  },
  planCard: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 16,
    backgroundColor: Colors.background,
    position: 'relative',
    overflow: 'hidden',
  },
  planCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  planCardHighlighted: {
    borderColor: Colors.accent,
  },
  popularBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: Colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderBottomLeftRadius: 10,
    borderTopRightRadius: 14,
  },
  popularText: {
    fontFamily: MonoFont,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 1,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    fontFamily: MonoFont,
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.heading,
  },
  planPeriod: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
    marginTop: 2,
  },
  priceBox: {
    alignItems: 'flex-end',
  },
  price: {
    fontFamily: MonoFont,
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.primary,
  },
  localeNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    marginHorizontal: 20,
  },
  localeText: {
    fontFamily: MonoFont,
    fontSize: 10,
    color: Colors.muted,
  },
  ctaBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaBtnDisabled: {
    opacity: 0.7,
  },
  ctaText: {
    fontFamily: MonoFont,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 1,
  },
  purchaseError: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.error,
    textAlign: 'center',
    marginTop: 8,
    marginHorizontal: 20,
  },
  restoreBtn: {
    alignSelf: 'center',
    marginTop: 12,
    padding: 8,
  },
  restoreText: {
    fontFamily: MonoFont,
    fontSize: FontSize.xs,
    color: Colors.muted,
    textDecorationLine: 'underline',
  },
  legalRow: {
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 8,
  },
  legalText: {
    fontFamily: MonoFont,
    fontSize: 10,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 14,
  },
});
