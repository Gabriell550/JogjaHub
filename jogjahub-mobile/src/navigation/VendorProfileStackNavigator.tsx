import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import VendorProfileScreen from '../features/vendor/profile/screens/VendorProfileScreen';
import EditTenantProfileScreen from '../features/vendor/profile/screens/EditTenantProfileScreen';
import VendorChatInboxScreen from '../features/vendor/profile/screens/VendorChatInboxScreen';
import VendorChatRoomScreen from '../features/vendor/profile/screens/VendorChatRoomScreen';
import DemoPayoutDestinationScreen from '../features/vendor/earnings/screens/DemoPayoutDestinationScreen';
import { withJogjaPattern } from '../components/JogjaPatternBackground';
import type { VendorProfileStackParamList } from './types';

const Stack = createNativeStackNavigator<VendorProfileStackParamList>();

const VendorProfileWithPattern = withJogjaPattern(VendorProfileScreen, 'tenant');
const EditTenantProfileWithPattern = withJogjaPattern(EditTenantProfileScreen, 'tenant');
const DemoPayoutDestinationWithPattern = withJogjaPattern(DemoPayoutDestinationScreen, 'tenant');
const VendorChatInboxWithPattern = withJogjaPattern(VendorChatInboxScreen, 'tenant');
const VendorChatRoomWithPattern = withJogjaPattern(VendorChatRoomScreen, 'tenant');

export function VendorProfileStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileHome" component={VendorProfileWithPattern} options={{ headerShown: false }} />
      <Stack.Screen name="EditBusinessProfile" component={EditTenantProfileWithPattern} options={{ headerShown: false }} />
      <Stack.Screen name="DemoPayoutDestination" component={DemoPayoutDestinationWithPattern}
        options={{ headerShown: true, title: 'Tujuan Pencairan' }} />
      <Stack.Screen name="VendorChatInbox" component={VendorChatInboxWithPattern}
        options={{ headerShown: true, title: 'Chat Pelanggan' }} />
      <Stack.Screen name="VendorChatRoom" component={VendorChatRoomWithPattern}
        options={({ route }) => ({ headerShown: true, title: route.params.customerName })} />
    </Stack.Navigator>
  );
}
