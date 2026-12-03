import React, { useEffect } from 'react';
import {
  NavigationContainer,
} from '@react-navigation/native';
import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { View } from 'react-native';
import { CapybaraLoader } from '../components/CapybaraLoader/CapybaraLoader';
import { RootState, AppDispatch } from '../store';
import { bootstrapAuth } from '../features/auth/store/bootstrapAuth';
import { AuthStack } from './AuthStack';
import { CustomerStackNavigator } from './CustomerStackNavigator';
import { VendorTabNavigator } from './VendorTabNavigator';
import { AdminTabNavigator } from './AdminTabNavigator';
import Toast, { BaseToast, ErrorToast, ToastConfig } from 'react-native-toast-message';
import { colors } from '../constants/theme';
import { withJogjaPattern } from '../components/JogjaPatternBackground';

import PendingApprovalScreen from '../features/vendor/onboarding/screens/PendingApprovalScreen';
import RegisterVendorScreen from '../features/auth/screens/RegisterVendorScreen';

const PendingApprovalWithPattern = withJogjaPattern(PendingApprovalScreen, 'tenant');
const RegisterVendorResubmitWithPattern = withJogjaPattern(RegisterVendorScreen, 'tenant');

const Stack = createNativeStackNavigator();

const toastConfig: ToastConfig = {
  success: (props) => (
    <BaseToast
      {...props}
      style={{ borderLeftColor: colors.primary, backgroundColor: '#fff' }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{ fontSize: 15, fontWeight: '600', color: colors.onSurface }}
      text2Style={{ fontSize: 13, color: colors.onSurfaceVariant }}
    />
  ),
  error: (props) => (
    <ErrorToast
      {...props}
      style={{ borderLeftColor: colors.error, backgroundColor: '#fff' }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{ fontSize: 15, fontWeight: '600', color: colors.onSurface }}
      text2Style={{ fontSize: 13, color: colors.onSurfaceVariant }}
    />
  ),
};

// Wrapper ini bikin <Toast /> cuma nyerap sentuhan di area notifikasinya sendiri —
// area kosong di sekitarnya tembus ke komponen di belakangnya (mis. tombol Sign Up),
// biar Toast tidak diam-diam menutupi seluruh layar dan bikin tombol tidak bisa dipencet.
function ToastOverlay() {
  return (
    <View
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      pointerEvents="box-none"
    >
      <Toast config={toastConfig} />
    </View>
  );
}

export function RootNavigator() {
  const dispatch = useDispatch<AppDispatch>();

  const isHydrated = useSelector(
    (state: RootState) => state.auth?.isHydrated ?? false,
  );

  const user = useSelector(
    (state: RootState) => state.auth?.user
  );

  const tenantStatus = useSelector(
    (state: RootState) => state.auth?.tenantStatus
  );

  const businessName = useSelector(
    (state: RootState) => state.auth?.businessName
  );

  // Bootstrap satu kali saat app dibuka: cek token + sesi tersimpan di
  // AsyncStorage, kalau ada → restore, kalau tidak → siapkan AuthStack.
  useEffect(() => {
    dispatch(bootstrapAuth());
  }, [dispatch]);

  // Selama sesi belum selesai di-hydrate, tampilkan splash sederhana SEBELUM
  // merender NavigationContainer — supaya tidak flash ke layar Login lalu
  // pindah lagi ke tab yang benar.
  if (!isHydrated) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface,
        }}
      >
        <CapybaraLoader size="lg" label="Menyiapkan JogjaHub..." />
      </View>
    );
  }

  const normalizedRole =
    user?.role === 'tenant'
      ? 'vendor'
      : user?.role;

  console.log('=== ROOT NAVIGATOR CHECK ===');
  console.log('user:', user);
  console.log('role:', user?.role);
  console.log('normalizedRole:', normalizedRole);
  console.log('tenantStatus:', tenantStatus);
  console.log('businessName:', businessName);

  /*
   * KEY INI PENTING
   *
   * Ketika user logout:
   *
   * user = null
   *
   * key berubah dari:
   * authenticated
   *
   * menjadi:
   * unauthenticated
   *
   * sehingga NavigationContainer dibuat ulang
   * dan AuthStack dimulai dari Login.
   */
  const navigationKey = user
    ? 'authenticated'
    : 'unauthenticated';

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer key={navigationKey}>

        {/* =========================
            BELUM LOGIN
        ========================== */}

        {!user && (
          <>
            {console.log('→ ROUTE: AuthStack')}

            <AuthStack key="auth-stack" />
          </>
        )}

        {/* =========================
            VENDOR PENDING / REJECTED
        ========================== */}

        {user &&
          normalizedRole === 'vendor' &&
          (tenantStatus === 'pending' ||
            tenantStatus === 'rejected') && (

            <>
              {console.log('→ ROUTE: PendingApproval')}

              <Stack.Navigator
                key="pending-stack"
                screenOptions={{
                  headerShown: false,
                }}
              >
                <Stack.Screen
                  name="PendingApproval"
                  component={PendingApprovalWithPattern}
                  initialParams={{
                    businessName:
                      businessName ?? undefined,

                    rejected:
                      tenantStatus === 'rejected',
                  }}
                />
                {/* Pengajuan ulang tenant rejected memakai form registrasi awal
                    (RegisterVendorScreen mode 'resubmit'), bukan form berbeda. */}
                <Stack.Screen
                  name="RegisterVendor"
                  component={RegisterVendorResubmitWithPattern}
                  initialParams={{ mode: 'resubmit' }}
                />
              </Stack.Navigator>
            </>
          )}

        {/* =========================
            CUSTOMER
        ========================== */}

        {user &&
          user.role === 'customer' && (

            <>
              {console.log('→ ROUTE: Customer')}

              <CustomerStackNavigator />
            </>
          )}

        {/* =========================
            VENDOR APPROVED
        ========================== */}

        {user &&
          normalizedRole === 'vendor' &&
          tenantStatus === 'approved' && (

            <>
              {console.log('→ ROUTE: Vendor')}

              <VendorTabNavigator />
            </>
          )}

        {/* =========================
            ADMIN
        ========================== */}

        {user &&
          user.role === 'admin' && (

            <>
              {console.log('→ ROUTE: Admin')}

              <AdminTabNavigator />
            </>
          )}

      </NavigationContainer>

      <ToastOverlay />
    </View>
  );
}
