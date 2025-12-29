import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, TouchableWithoutFeedback, Keyboard, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { generateMnemonic } from '../../utils/wallet/mnemonicHelper';
import { RootStackParamList } from '../../types/navigation';
import i18n from '../../i18n';
import { RootSiblingParent } from 'react-native-root-siblings';
import { findWalletName } from '../../utils/wallet/walletManager';
import { showToast } from '../../utils/toast';
type NavigationProp = StackNavigationProp<RootStackParamList, 'CreateWallet'>;

const CreateWalletScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const [walletName, setWalletName] = useState('BSC-');

    const handleCreate = () => {
        if (!walletName.trim()) {
            showToast(`${i18n.t("toast_message_input_wallet_name")}`)
            return;
        }
        showToast(`${i18n.t("dialog_message_do_create_wallet")}`)
        setTimeout(() => {
            const mnemonic = generateMnemonic();
            navigation.navigate('ShowSeed', { name: walletName, mnemonic });
        }, 1000)

    };
    useEffect(()=> {
        const setDefaultName = async () => {
            const name = await findWalletName();
            setWalletName(name);
        }
        setDefaultName();
    }, [])

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <RootSiblingParent>
                <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
                    <View style={{ flex: 1 }}>
                        {/* Header */}
                        <View style={styles.header}>
                            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                <Ionicons name="chevron-back" size={20} color="white" />
                            </TouchableOpacity>
                            <Text style={styles.headerText}>{i18n.t("title_create_web3_wallet")}</Text>
                        </View>
                        <KeyboardAvoidingView style={styles.modalContainer}
                            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                            {/* Content */}
                            <View style={styles.content}>
                                <Text style={styles.label}>{i18n.t("title_my_assets")}</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder={i18n.t("edit_hint_wallet_create_1")}
                                    value={walletName}
                                    autoCapitalize="none"
                                    onChangeText={setWalletName}
                                />
                            </View>

                            {/* Bottom Button */}
                            <View style={styles.footer}>
                                <TouchableOpacity style={styles.createButton} onPress={handleCreate}>
                                    <Text style={styles.createButtonText}>{i18n.t("title_start_create_wallet")}</Text>
                                </TouchableOpacity>
                            </View>
                        </KeyboardAvoidingView>
                    </View>
                </TouchableWithoutFeedback>
            </RootSiblingParent>
        </SafeAreaView>
    );
};

export default CreateWalletScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: 'rgba(52, 179, 190, 1)',
        textAlign: 'center',
    },
    backButton: {
        position: 'absolute',
        left: 10,
        marginRight: 8,
    },
    headerText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
        textAlign: 'center',
    },
    modalContainer: {
        flex:1,
        justifyContent: 'flex-start',
    },
    content: {
        flex: 1,
        backgroundColor: 'white',
        paddingHorizontal: 20,
        paddingTop: 30,
    },
    label: {
        fontSize: 12,
        marginBottom: 8,
    },
    input: {
        borderBottomWidth: 1,
        borderBottomColor: '#b3b1b1ff',
        paddingTop: 10,
        fontSize: 14,
        backgroundColor: 'white',
    },
    footer: {
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        backgroundColor: 'white',
        paddingBottom: 50,
    },
    createButton: {
        backgroundColor: 'rgba(52, 179, 190, 1)',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    createButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '700',
    },
});
