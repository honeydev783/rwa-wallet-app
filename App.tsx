import RNRestart from 'react-native-restart';
import { PERMISSIONS, request, check, RESULTS } from 'react-native-permissions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, Image, ActivityIndicator, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { RouteProp } from '@react-navigation/native';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { RootSiblingParent } from 'react-native-root-siblings';
import { store, AppDispatch, RootState } from './src/store/store';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useCallback, useState } from 'react';

import MintScreen from './src/screens/MintScreen';
import WalletScreen from './src/screens/walletScreen';
import MeScreen from './src/screens/MeScreen';
import MarketsScreen from './src/screens/MarketsScreen';
import CreateWalletScreen from './src/screens/wallet/createWalletScreen';
import ManageWalletScreen from './src/screens/wallet/manageWalletScreen';
import { createStackNavigator } from '@react-navigation/stack';
import { RootStackParamList } from './src/types/navigation';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import AssetsScreen from './src/screens/wallet/AssetScreen';
import MeasureNodeSpeedScreen from './src/screens/wallet/measureNodeSpeedScreen';
import ShowSeedScreen from './src/screens/wallet/ShowSeedScreen';
import VerifySeedScreen from './src/screens/wallet/VerifySeedScreen';
import WalletDetailsScreen from './src/screens/wallet/walletDetailsScreen';
import ExportPrivateKeyScreen from './src/screens/wallet/PrivateKeyScreen';
import MnemonicScreen from './src/screens/wallet/MnemonicScreen';
import TransferMainScreen from './src/screens/wallet/TransferMainScreen';
import DirectTransferScreen from './src/screens/wallet/DirectTransferScreen';
import ScannerScreen from './src/screens/wallet/ScannerScreen';
import ReceiveScreen from './src/screens/wallet/ReceiveScreen';
import SwapScreen from './src/screens/wallet/SwapScreen';
import ImportWalletScreen from './src/screens/wallet/ImportWalletScreen';

import { initializeWallets } from './src/utils/wallet/walletSlice';
import {
  fetchNodesFromApi,
  initializeNodesOnStartup,
  initializeNodesOnStartup1,
  loadActiveNode,
  loadNodes,
  updateNodeStatus,
} from './src/utils/wallet/nodeSlice';

import {
  syncNewTokens,
  loadTokensFromStorage,
  fetchTokens
} from './src/utils/wallet/tokenSlice';

import { LanguageProvider, useLanguage } from './src/contexts/LanguageProvider';
import i18n from './i18n';
import { pingNode } from './src/utils/nodeUtils';
import AppGate from './AppGate';
SplashScreen.preventAutoHideAsync().catch(() => { });

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator<RootStackParamList>();

const CustomHeader = ({ route }: { route: RouteProp<any, any> }) => (
  <View style={styles.customHeader}>
    <Text style={styles.headerText}>{route.name}</Text>
  </View>
);

function MainTabs() {
  const { language } = useLanguage();
  i18n.locale = language;

  return (
    <Tab.Navigator
      key={language}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#f9f0f9ff',
          borderTopWidth: 0,
          height: 72,
        },
        tabBarItemStyle: { height: 55 },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '300',
        },
        tabBarActiveTintColor: 'black',
        tabBarInactiveTintColor: 'black',
      }}
    >
      <Tab.Screen
        name="Wallet"
        component={WalletScreen}
        options={{
          tabBarLabel: i18n.t("title_bar_wallet"),
          tabBarIcon: ({ color }) => (
            <Image
              source={require('./assets/wallet.png')}
              style={{ width: 20, height: 20, tintColor: 'black' }}
            />
          ),
          tabBarActiveBackgroundColor: '#92dbe1d5',
          tabBarInactiveBackgroundColor: '#f9f0f9ff',
        }}
      />

      <Tab.Screen
        name="Me"
        component={MeScreen}
        options={{
          tabBarLabel: i18n.t("title_bar_my"),
          tabBarIcon: ({ color }) => (
            <Image
              source={require('./assets/profile.png')}
              style={{ width: 23, height: 23, tintColor: 'black' }}
            />
          ),
          tabBarActiveBackgroundColor: '#92dbe1d5',
          tabBarInactiveBackgroundColor: '#f9f0f9ff',
        }}
      />
    </Tab.Navigator>
  );
}

function AppNavigator() {
  const dispatch = useDispatch<AppDispatch>();
  const [uiReady, setUiReady] = useState(false);
  const activeNode = useSelector((state: RootState) => state.node.activeNode)

  useEffect(() => {
    const startup = async () => {
      try {
        await SplashScreen.preventAutoHideAsync();

        await Promise.all([
          dispatch(syncNewTokens()).unwrap(),
          dispatch(initializeNodesOnStartup()).unwrap(),
          dispatch(initializeWallets()).unwrap(),
        ]);

      } catch (e) {
        await SplashScreen.hideAsync();
        setUiReady(true);
      } finally {
        await SplashScreen.hideAsync();
        setUiReady(true);
      }
    };
    startup();

    setTimeout(() => {
      setUiReady(true);
    }, 10000)

  }, []);

  useEffect(() => {
    if (!activeNode?.url) return;

    const timer = setTimeout(() => {
      dispatch(fetchTokens());
    }, 1200);

    return () => clearTimeout(timer);
  }, [activeNode?.url]);


  useEffect(() => {

    const intervalId = setInterval(async () => {
      try {
        const currentNode = store.getState().node.activeNode;

        if (!currentNode?.url) {
          dispatch(initializeNodesOnStartup());
          return
        };
        const { speedMs, blockHeight } = await pingNode(currentNode.url);
        if (speedMs === 9999 || blockHeight === 0) {
          dispatch(initializeNodesOnStartup());
        } else {
          dispatch(
            updateNodeStatus({
              url: currentNode.url,
              speedMs,
              blockHeight,
              name: currentNode.name
            })
          );
        }
      } catch (err) {
        dispatch(initializeNodesOnStartup());
      }
    }, 60000);

    setTimeout(async () => {
      try {
        const currentNode = store.getState().node.activeNode;

        if (!currentNode?.url) {
          dispatch(initializeNodesOnStartup());
          return
        };
        const { speedMs, blockHeight } = await pingNode(currentNode.url);
        if (speedMs === 9999 || blockHeight === 0) {
          dispatch(initializeNodesOnStartup());
        } else {
          dispatch(
            updateNodeStatus({
              url: currentNode.url,
              speedMs,
              blockHeight,
              name: currentNode.name
            })
          );
        }
      } catch (err) {
        dispatch(initializeNodesOnStartup());
      }
    }, 15000)
    return () => clearInterval(intervalId);
  }, [activeNode?.url]);


  if (!uiReady) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#ffffff",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Image
          source={require('./assets/icon.png')}
          style={{ width: 200, height: 200 }}
        />

        <View
          style={{
            position: "absolute",
            bottom: 50,
            alignItems: "center",
          }}
        >
          <ActivityIndicator size="large" />
          <Text style={{ marginTop: 10, color: "#333" }}>Loading…</Text>
        </View>
      </View>
    );
  }


  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="CreateWallet" component={CreateWalletScreen} options={{
            headerShown: false,
            presentation: 'card',
          }} />
          <Stack.Screen name="ManageWallet" component={ManageWalletScreen} options={{
            headerShown: false,
            presentation: 'card',
          }} />
          <Stack.Screen name="Assets" component={AssetsScreen} options={{
            headerShown: false,
            presentation: 'transparentModal',
          }} />
          <Stack.Screen name="ManageNodes" component={MeasureNodeSpeedScreen} options={{
            headerShown: false,
            presentation: 'transparentModal',
          }} />
          <Stack.Screen name="ShowSeed" component={ShowSeedScreen} />
          <Stack.Screen name="VerifySeed" component={VerifySeedScreen} />
          <Stack.Screen name="WalletDetails" component={WalletDetailsScreen} />
          <Stack.Screen name="ExportPrivateKey" component={ExportPrivateKeyScreen} />
          <Stack.Screen name="ExportMnemomic" component={MnemonicScreen} />
          <Stack.Screen name="Transfer" component={TransferMainScreen} />
          <Stack.Screen name="DirectTransfer" component={DirectTransferScreen} />
          <Stack.Screen name="Scancode" component={ScannerScreen} />
          <Stack.Screen name="Receive" component={ReceiveScreen} />
          <Stack.Screen name="Swap" component={SwapScreen} options={{
            headerShown: false,
            presentation: 'transparentModal',
          }} />
          <Stack.Screen name="ImportWallet" component={ImportWalletScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </View>
  );
}


export default function App() {
  const [key, setKey] = useState(0);
  const [gateReady, setGateReady] = useState(false);

  const handleFirstRun = () => {
    setKey(prev => prev + 1);
  };

  const handleGateReady = () => {
    setGateReady(true);
  };
  return (
    <Provider store={store}>
      <RootSiblingParent>
        <SafeAreaProvider>
          <LanguageProvider>
            <AppGate
              onFirstRunDetected={handleFirstRun}
              onReady={handleGateReady}
            />

            {/* Only render navigator when fully allowed */}
            {gateReady && <AppNavigator key={key} />}
          </LanguageProvider>
        </SafeAreaProvider>
      </RootSiblingParent>
    </Provider>
  );
}

const styles = StyleSheet.create({
  customHeader: {
    marginTop: 50,
    backgroundColor: "rgba(52,179,190,1)",
    padding: 15,
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: "#ddd",
  },
  headerText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
  },
  splashContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0a0a0a",
  },
  splashImage: {
    width: 200,
    height: 200,
  },
});