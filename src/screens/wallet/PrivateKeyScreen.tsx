import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import QRCode from 'react-native-qrcode-svg';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../types/navigation';
import { mnemonicToPrivateKey } from '../../utils/wallet/mnemonicHelper'; // implement conversion logic
import { secureStorage } from '../../utils/wallet/secureStorage';
import * as Clipboard from 'expo-clipboard';
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import
import { showToast } from '../../utils/toast';
import i18n from '../../i18n';

type ExportPrivateKeyScreenNavigationProp = StackNavigationProp<
    RootStackParamList,
    'ExportPrivateKey'
>;

type ExportPrivateKeyScreenRouteProp = RouteProp<RootStackParamList, 'ExportPrivateKey'>;

const ExportPrivateKeyScreen: React.FC = () => {
    const navigation = useNavigation<ExportPrivateKeyScreenNavigationProp>();
    const route = useRoute<ExportPrivateKeyScreenRouteProp>();
    const { address } = route.params;

    const [privateKey, setPrivateKey] = useState<string>('');
    const [masked, setMasked] = useState(true);

    useEffect(() => {
        const loadPrivateKey = async () => {
            try {
                // Example: Retrieve mnemonic from secure storage
                const mnemonic = await secureStorage.getItem(`wallet_${address.toLowerCase()}_mnemonic`);
                if (mnemonic) {
                    const pk = await mnemonicToPrivateKey(mnemonic);
                    setPrivateKey(pk);
                } else {
                    const pk = await secureStorage.getItem(`wallet_${address.toLowerCase()}_privateKey`);
                    if (pk) setPrivateKey(pk);
                }
            } catch (err) {
            }
        };
        loadPrivateKey();
    }, [address]);

    const toggleMask = () => setMasked(!masked);

    const maskedPrivateKey = privateKey
        ? privateKey.replace(/.(?=.{4})/g, '•')
        : '••••••••••••••••••••••••••••••••••••••';

    const handleCopy = async () => {
        await Clipboard.setStringAsync(privateKey);
        showToast(`${i18n.t("toast_message_private_key_copied")}`);
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <RootSiblingParent>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Ionicons name="chevron-back" size={22} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{i18n.t("title_backup_private_key")}</Text>
                </View>

                <View style={styles.content}>
                    <View style={styles.warningSection}>
                        <Image source={require("../../../assets/ic_warm.png")} style={{ width: 30, height: 30 }} />
                        <Text style={styles.warning}>
                            {i18n.t("statement_backup_private_key_1")}
                        </Text>
                    </View>

                    {/* QR Code Area */}
                    <TouchableOpacity onPress={toggleMask} activeOpacity={0.8} style={styles.qrContainer}>
                        {masked ? (
                            <View style={styles.maskedQR}>
                                <Ionicons name="eye-off" size={40} color="#888" />
                                <Text style={styles.maskedText}>Tap to Reveal</Text>
                            </View>
                        ) : (
                            <QRCode
                                value={privateKey || 'loading...'}
                                size={180}
                                backgroundColor="white"
                                color="black"
                            />
                        )}
                    </TouchableOpacity>
                    <Text style={styles.label}>{i18n.t("statement_backup_private_key_2")}</Text>
                    {/* Private Key Display */}
                    <View style={styles.privateKeyContainer}>

                        <View style={styles.keyRow}>
                            <Text style={styles.privateKeyText}>{masked ? maskedPrivateKey : privateKey}</Text>
                            <TouchableOpacity onPress={toggleMask}>
                                <Ionicons name={masked ? 'eye-off' : 'eye'} size={20} color="#e48430" />
                            </TouchableOpacity>
                        </View>

                    </View>
                    <TouchableOpacity style={styles.copyButton} onPress={handleCopy}>
                        <Text style={styles.copyText}>{i18n.t("btn_title_copy_private_key")}</Text>
                    </TouchableOpacity>
                </View>
            </RootSiblingParent>
        </SafeAreaView>
    );
};

export default ExportPrivateKeyScreen;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'rgba(52, 179, 190, 1)' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 15,
        justifyContent: 'center',
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    backButton: {
        position: 'absolute',
        left: 10,
        marginRight: 8,
    },
    headerTitle: { color: '#fff', fontSize: 16, fontWeight: '600' },
    content: { flex: 1, alignItems: 'center', paddingTop: 10, paddingHorizontal: 20, backgroundColor: '#ffffffff' },
    qrContainer: {
        backgroundColor: '#fff',
        padding: 5,
        marginBottom: 30,
    },
    maskedQR: {
        width: 180,
        height: 180,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    maskedText: { color: '#fff', marginTop: 8 },
    privateKeyContainer: {
        width: '100%',
        backgroundColor: '#d7d7dc89',
        borderRadius: 5,
        padding: 15,
    },
    label: { color: '#000', marginTop: 40, marginBottom: 15, fontSize: 12 },
    keyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    privateKeyText: { color: '#000', fontSize: 12, flex: 1, marginRight: 10 },
    warningSection: {
        backgroundColor: '#f466665a',
        marginBottom: 30,
        padding: 10,
        flexDirection: "row",
        alignItems: "center",
        marginHorizontal: 10,
    },
    warning: {
        color: '#e8471eff',
        textAlign: 'left',
        fontSize: 13,
        lineHeight: 18,
        paddingLeft: 10
    },
    copyButton: {
        marginTop: 40,
        borderRadius: 5,
        paddingVertical: 10,
        paddingHorizontal: 40,
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    copyText: {
        color: 'white',
        fontFamily: 'bold',
        fontSize: 14,
    }
});
