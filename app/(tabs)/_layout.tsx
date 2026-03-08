import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProtectedLayout } from '@fastshot/auth';
import { Colors, MonoFont } from '@/constants/theme';

function TabBarIcon({ name, color, focused, label }: { name: string; color: string; focused: boolean; label: string }) {
  return (
    <View style={[styles.iconWrapper, focused && styles.iconWrapperActive]}>
      <Ionicons name={name as any} size={20} color={color} />
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <ProtectedLayout>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: Colors.primary,
          tabBarInactiveTintColor: Colors.secondaryText,
          tabBarStyle: {
            backgroundColor: Colors.surface,
            borderTopWidth: 1,
            borderTopColor: Colors.border,
            paddingBottom: insets.bottom || 8,
            paddingTop: 6,
            height: 58 + (insets.bottom || 8),
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.06,
            shadowRadius: 8,
            elevation: 8,
          },
          tabBarLabelStyle: {
            fontFamily: MonoFont,
            fontSize: 9,
            fontWeight: '600',
            letterSpacing: 0.5,
            marginTop: 0,
          },
          tabBarShowLabel: true,
        }}
      >
        <Tabs.Screen
          name="home"
          options={{
            title: 'RADAR',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name={focused ? 'radio' : 'radio-outline'} color={color} focused={focused} label="RADAR" />
            ),
          }}
        />
        <Tabs.Screen
          name="rides"
          options={{
            title: 'RIDES',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name={focused ? 'car' : 'car-outline'} color={color} focused={focused} label="RIDES" />
            ),
          }}
        />
        <Tabs.Screen
          name="planner"
          options={{
            title: 'AI',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name={focused ? 'sparkles' : 'sparkles-outline'} color={color} focused={focused} label="AI" />
            ),
          }}
        />
        <Tabs.Screen
          name="offer"
          options={{
            title: 'OFFER',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name={focused ? 'add-circle' : 'add-circle-outline'} color={color} focused={focused} label="OFFER" />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'PROFILE',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name={focused ? 'person' : 'person-outline'} color={color} focused={focused} label="PROFILE" />
            ),
          }}
        />
      </Tabs>
    </ProtectedLayout>
  );
}

const styles = StyleSheet.create({
  iconWrapper: {
    width: 36,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  iconWrapperActive: {
    backgroundColor: Colors.primaryLight,
  },
});
