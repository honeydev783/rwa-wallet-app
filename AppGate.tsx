import { useEffect, useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet, Text, View, Image, ActivityIndicator, Platform } from 'react-native';
import { useDispatch } from 'react-redux';
import { AppDispatch } from './src/store/store';
import { syncNewTokens } from './src/utils/wallet/tokenSlice';
import { initializeNodesOnStartup } from './src/utils/wallet/nodeSlice';
import { initializeWallets } from './src/utils/wallet/walletSlice';

export default function AppGate({
    onFirstRunDetected,
    onReady
}: {
    onFirstRunDetected: () => void;
    onReady: () => void;
}) {
    const [showLoader, setShowLoader] = useState(true);
    const dispatch = useDispatch<AppDispatch>();


    useEffect(() => {
        async function init() {
            const flag = await AsyncStorage.getItem("isFirstRun1000");

            if (!flag) {

                await AsyncStorage.setItem("isFirstRun1000", "false");
                
                await onFirstRunDetected();

                setShowLoader(false);
                onReady();
                return;
            }

            setShowLoader(false);
            onReady();
        }

        init();
    }, []);

    if (!showLoader) return null;

    return (
        <View
            style={{
                flex: 1,
                backgroundColor: "#ffffff",
                alignItems: "center",
                justifyContent: "center",
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 9999,
            }}
        >
            <Image
                source={require('./assets/icon.png')}
                style={{ width: 200, height: 200 }}
            />
            <View style={{ position: "absolute", bottom: 50, alignItems: "center" }}>
                <ActivityIndicator size="large" />
                <Text style={{ marginTop: 10 }}>Loading…</Text>
            </View>
        </View>
    );
}
