import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  StatusBar,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { setOnboardingSeen } from '@/constants/storage';
import { Colors, BorderRadius, FontSize, Spacing, Shadows } from '@/constants/theme';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    icon: 'car-sport-outline',
    iconBg: Colors.primaryLight,
    iconColor: Colors.primary,
    title: 'Share rides with people\nheading your way',
    subtitle: 'Join a community of commuters saving money, time, and the planet together.',
    accent: Colors.primary,
  },
  {
    icon: 'leaf-outline',
    iconBg: Colors.successLight,
    iconColor: Colors.success,
    title: 'Drive green,\nlive cleaner',
    subtitle: 'Every shared ride reduces CO₂ emissions. Track your eco impact with every trip.',
    accent: Colors.success,
  },
  {
    icon: 'people-outline',
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
    title: 'Meet your\ncommunity',
    subtitle: 'Verified drivers and riders. Ratings, reviews, and real connections on every ride.',
    accent: '#D97706',
  },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completed, setCompleted] = useState(false);

  const goNext = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (currentIndex < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: width * (currentIndex + 1), animated: true });
      setCurrentIndex(currentIndex + 1);
    } else {
      handleStart();
    }
  };

  const handleStart = async () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    await setOnboardingSeen();
    // Use declarative Redirect instead of router.replace() to prevent
    // 'state.stale' navigation error when the navigator state is not fully resolved.
    setCompleted(true);
  };

  // Declarative redirect after onboarding is complete
  if (completed) {
    return <Redirect href="/(tabs)/home" />;
  }

  const handleScroll = (e: any) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    setCurrentIndex(idx);
  };

  const slide = SLIDES[currentIndex];

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="dark-content" />

      {/* Skip */}
      <TouchableOpacity style={styles.skipBtn} onPress={handleStart}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      {/* Slides */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        style={styles.slides}
      >
        {SLIDES.map((s, i) => (
          <View key={i} style={[styles.slide, { width }]}>
            {/* Illustration Area */}
            <View style={styles.illustrationArea}>
              {/* Background shape */}
              <View style={[styles.bgCircle, { backgroundColor: s.iconBg }]} />
              <View style={[styles.bgCircleSmall, { backgroundColor: s.iconBg, opacity: 0.5 }]} />

              {/* Main icon */}
              <View style={[styles.iconContainer, { backgroundColor: s.iconBg }]}>
                <Ionicons name={s.icon as any} size={72} color={s.iconColor} />
              </View>

              {/* Floating bubbles */}
              <View style={[styles.bubble, styles.bubble1, { backgroundColor: s.iconBg }]}>
                <Ionicons name="checkmark-circle" size={16} color={s.iconColor} />
                <Text style={[styles.bubbleText, { color: s.iconColor }]}>Verified</Text>
              </View>
              <View style={[styles.bubble, styles.bubble2, { backgroundColor: s.iconBg }]}>
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text style={styles.bubbleTextStar}>4.9</Text>
              </View>
            </View>

            {/* Text */}
            <View style={styles.textArea}>
              <Text style={styles.slideTitle}>{s.title}</Text>
              <Text style={styles.slideSubtitle}>{s.subtitle}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Indicators */}
      <View style={styles.indicators}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === currentIndex && styles.dotActive,
              i === currentIndex && { backgroundColor: slide.accent, width: 24 },
            ]}
          />
        ))}
      </View>

      {/* CTA */}
      <View style={styles.cta}>
        <TouchableOpacity
          style={[styles.nextBtn, { backgroundColor: slide.accent }]}
          onPress={goNext}
          activeOpacity={0.85}
        >
          <Text style={styles.nextText}>
            {currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          </Text>
          <Ionicons
            name={currentIndex === SLIDES.length - 1 ? 'arrow-forward' : 'arrow-forward'}
            size={20}
            color={Colors.white}
          />
        </TouchableOpacity>

        {currentIndex === SLIDES.length - 1 && (
          <Text style={styles.terms}>
            By continuing, you agree to our{' '}
            <Text style={styles.termsLink}>Terms of Service</Text>
            {' '}and{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  skipBtn: {
    position: 'absolute',
    top: 56,
    right: Spacing.xl,
    zIndex: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  skipText: {
    fontSize: FontSize.md,
    color: Colors.body,
    fontWeight: '500',
  },
  slides: {
    flex: 1,
  },
  slide: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
  },
  illustrationArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  bgCircle: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    opacity: 0.4,
  },
  bgCircleSmall: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.elevated,
  },
  bubble: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    ...Shadows.card,
  },
  bubble1: {
    bottom: '20%',
    left: '5%',
  },
  bubble2: {
    top: '20%',
    right: '5%',
    backgroundColor: Colors.white,
  },
  bubbleText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  bubbleTextStar: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.heading,
  },
  textArea: {
    paddingBottom: Spacing.xxxl,
  },
  slideTitle: {
    fontSize: FontSize.xxxl,
    fontWeight: '800',
    color: Colors.heading,
    lineHeight: 42,
    marginBottom: Spacing.md,
  },
  slideSubtitle: {
    fontSize: FontSize.md,
    color: Colors.body,
    lineHeight: 24,
  },
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingBottom: Spacing.lg,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  dotActive: {
    height: 8,
    borderRadius: 4,
  },
  cta: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
    ...Shadows.button,
  },
  nextText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.white,
  },
  terms: {
    fontSize: FontSize.xs,
    color: Colors.body,
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: Colors.primary,
    fontWeight: '600',
  },
});
