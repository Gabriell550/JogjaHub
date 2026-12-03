import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import VendorDashboardScreen from '../features/vendor/dashboard/screens/VendorDashboardScreen';
import RecentActivityScreen from '../features/vendor/dashboard/screens/RecentActivityScreen';
import VendorStatisticsScreen from '../features/vendor/statistics/screens/VendorStatisticsScreen';
import DemoEarningsScreen from '../features/vendor/earnings/screens/DemoEarningsScreen';
import { withJogjaPattern } from '../components/JogjaPatternBackground';
import { VendorDashboardStackParamList } from './types';

const Stack = createNativeStackNavigator<VendorDashboardStackParamList>();

const VendorDashboardWithPattern = withJogjaPattern(VendorDashboardScreen, 'tenant');
const RecentActivityWithPattern = withJogjaPattern(RecentActivityScreen, 'tenant');
const VendorStatisticsWithPattern = withJogjaPattern(VendorStatisticsScreen, 'tenant');
const DemoEarningsWithPattern = withJogjaPattern(DemoEarningsScreen, 'tenant');

export function VendorDashboardStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardHome" component={VendorDashboardWithPattern} />
      <Stack.Screen
        name="RecentActivity"
        component={RecentActivityWithPattern}
        options={{ headerShown: true, title: 'Recent Activity' }}
      />
      <Stack.Screen name="Statistics" component={VendorStatisticsWithPattern} />
      <Stack.Screen name="DemoEarnings" component={DemoEarningsWithPattern} options={{ headerShown: true, title: 'Pendapatan' }} />
    </Stack.Navigator>
  );
}
