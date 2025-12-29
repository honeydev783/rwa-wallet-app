import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../types/navigation';
import { secureStorage } from '../../utils/wallet/secureStorage';
import * as Clipboard from 'expo-clipboard';
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import
import { showToast } from '../../utils/toast';
import i18n from '../../i18n';

type MnemonicScreenNavigationProp = StackNavigationProp<
    RootStackParamList,
    'ExportMnemomic'
>;

type MnemonicScreenRouteProp = RouteProp<RootStackParamList, 'ExportMnemomic'>;
let rows: string[][] = [];
const MnemonicScreen: React.FC = () => {
    const navigation = useNavigation<MnemonicScreenNavigationProp>();
    const route = useRoute<MnemonicScreenRouteProp>();
    const { address } = route.params;

    const [mnemonic, setMnemonic] = useState<string>('');
    const [masked, setMasked] = useState(true);
    const [mnemonicList, setMnemonicList] = useState(['']);
    const [rows, setRows] = useState<string[][]>([]);

    useEffect(() => {
        const loadPrivateKey = async () => {
            try {
                const mnemonic = await secureStorage.getItem(`wallet_${address.toLowerCase()}_mnemonic`);
                if (!mnemonic) return;
                setMnemonic(mnemonic);
                const array = mnemonic.split(' ');
                const grouped: string[][] = [];

                // Split 12 words into 4 rows of 3
                for (let i = 0; i < array.length; i += 3) {
                    grouped.push(array.slice(i, i + 3));
                }

                setRows(grouped);
            } catch (err) {
            }
        };
        loadPrivateKey();
    }, [address]);

    const toggleMask = () => setMasked(!masked);

    const handleCopy = async () => {
        await Clipboard.setStringAsync(mnemonic);
        showToast(`${i18n.t("toast_mnemonic_copied")}`);
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <RootSiblingParent>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Ionicons name="chevron-back" size={22} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{i18n.t("title_backup_mnemonic")}</Text>
                </View>

                <View style={styles.content}>
                    <Text style={styles.warning}>
                        {i18n.t("statement_backup_mnemonic_1")}
                    </Text>
                    {/* <View style={styles.phraseContainer}>
                        {rows.map((row, rowIndex) => (
                            <View key={rowIndex} style={styles.row}>
                                {row.map((word, colIndex) => (
                                    <View key={colIndex} style={styles.wordBox}>
                                        <Text style={styles.wordText}>{word}</Text>
                                    </View>
                                ))}
                            </View>
                        ))}

                    </View> */}
                    <View style={styles.phraseContainer}>
                        {rows.map((row, i) => (
                            <View key={i} style={styles.row}>
                                {row.map((word, j) => (
                                    <View key={j} style={styles.wordBox}>
                                        <Text style={[styles.word, masked && styles.maskedText]}>{word}</Text>
                                    </View>
                                ))}
                            </View>
                        ))}

                        {/* Mask overlay + Center icon */}

                        <View style={[styles.overlay, { opacity: masked ? 1 : 0 }]}>
                            <TouchableOpacity onPress={() => setMasked(false)} activeOpacity={0.8}>
                                <Image
                                    source={require('../../../assets/ic_look.png')}
                                    style={styles.eyeIcon}
                                />
                            </TouchableOpacity>
                        </View>

                        {/* Tap again to hide phrases */}
                        {!masked && (
                            <TouchableOpacity
                                style={styles.transparentOverlay}
                                activeOpacity={1}
                                onPress={() => setMasked(true)}
                            />
                        )}
                    </View>

                    <Text style={styles.labelBold}>{i18n.t("statement_backup_mnemonic_2")}</Text>
                    <Text style={styles.labelBold}>{i18n.t("statement_backup_mnemonic_3")}</Text>
                    <Text style={styles.labelBold}>{i18n.t("statement_backup_mnemonic_4")}</Text>
                    <Text style={styles.labelBold}>{i18n.t("statement_backup_mnemonic_5")}</Text>
                    <Text style={styles.labelBold}>{i18n.t("statement_backup_mnemonic_6")}</Text>

                    <TouchableOpacity style={styles.copyButton} onPress={handleCopy}>
                        <Text style={styles.copyText}>{i18n.t("btn_title_copy_mnemonic")}</Text>
                    </TouchableOpacity>
                </View>



            </RootSiblingParent>
        </SafeAreaView>
    );
};

export default MnemonicScreen;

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
    content: { flex: 1, alignItems: 'center', paddingTop: 10, paddingHorizontal: 20, backgroundColor: 'white' },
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
    // maskedText: { color: '#fff', marginTop: 8 },
    mnemonicContainer: {
        width: '100%',
        backgroundColor: '#d7d7dc89',
        borderRadius: 5,
        padding: 15,
    },
    label: {
        color: '#000',
        marginTop: 40,
        marginBottom: 15,
        fontSize: 12
    },
    labelBold: {
        color: 'red',
        fontFamily: 'bold',
        fontSize: 14,
        textAlign: 'left',
        paddingHorizontal: 15,
        paddingBottom: 5,
        width: '100%'
    },
    keyRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    privateKeyText: {
        color: '#000',
        fontSize: 12,
        flex: 1,
        marginRight: 10
    },
    warning: {
        backgroundColor: 'white',
        color: 'black',
        textAlign: 'left',
        fontSize: 13,
        marginBottom: 10,
        padding: 10,
        lineHeight: 18,
    },
    rememberSection: {
        textAlign: 'left',
    },
    copyButton: {
        marginTop: 40,
        borderRadius: 5,
        paddingVertical: 10,
        paddingHorizontal: 40,
        backgroundColor: 'rgba(52, 179, 190, 1)',
        width: '100%',
    },
    copyText: {
        color: 'white',
        fontFamily: 'bold',
        fontSize: 14,
        textAlign: 'center',
    },
    phraseContainer: {
        width: '100%',
        backgroundColor: '#c1bebed2',
        paddingTop: 10,
        paddingHorizontal: 10,
        marginBottom: 10,
        borderRadius: 8,
        overflow: 'hidden',
    },

    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },

    wordBox: {
        flex: 1,
        marginHorizontal: 4,
        backgroundColor: '#fff', // keep your current color
        padding: 8,
        alignItems: 'center',
        borderRadius: 6,
    },
    word: {
        color: '#616060cb',
        fontSize: 14,
        fontWeight: '600',
    },

    maskedText: {
        color: '#8b8b8b',
        opacity: 0.25,
    },

    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(240, 240, 240, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },

    eyeIcon: {
        width: 64,
        height: 64,
        opacity: 0.95,
        borderRadius: 32,
        backgroundColor: 'rgba(255,255,255,0.25)',
        padding: 12,
    },

    transparentOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'transparent',
    },

});
