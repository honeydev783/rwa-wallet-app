import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Modal, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import WalletActionModal from '../../components/wallet/walletActionModal';
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from '../../types/navigation';
import { RootState } from '../../store/store';
import { useDispatch, useSelector } from 'react-redux';
import { deleteWalletSafe, removeWalletLocal } from '../../utils/wallet/walletSlice';
import { WalletInfo } from '../../types/wallet';
import * as Clipboard from 'expo-clipboard';
import { RootSiblingParent } from 'react-native-root-siblings';
import { showToast } from '../../utils/toast';
import i18n from '../../i18n';
import { useAppDispatch } from '../../hooks/useRedux';

type NavigationProp = StackNavigationProp<RootStackParamList, "MainTabs">;

const ManageWalletScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const dispatch = useAppDispatch();
    const { wallets, activeWallet, loading } = useSelector((state: RootState) => state.wallets);
    const tokens = useSelector((state: any) => state.tokens.list);
    const [actionModalVisible, setActionModalVisible] = useState(false);
    const [visible, setVisible] = useState(false);
    const [addressToDelete, setAddressToDelete] = useState("");
    const handleCreateWallet = () => {
        setActionModalVisible(false);

        setTimeout(() => {
            navigation.navigate("CreateWallet");
        }, 300);
    }

    const handleImportWallet = () => {
        setActionModalVisible(false);

        setTimeout(() => {
            navigation.navigate("ImportWallet");
        }, 300);
    }
    const handleCopy = async (address: string) => {
        await Clipboard.setStringAsync(address);
        showToast(`${address} ${i18n.t("toast_message_address_copied")}`);
    };
    const removeWallet = async () => {
        await dispatch(deleteWalletSafe(addressToDelete))
    }

    const getTotalValue = (wallet: WalletInfo) => {
        if (!wallet?.holdings || wallet.holdings.length === 0) return 0;
        return wallet.holdings.reduce((acc: number, token: { address: string; holding: number }) => {
            const priceOfToken = tokens.find((t: { address: string }) => t.address === token.address)?.price || 0;
            return acc + token.holding * priceOfToken;
        }, 0);
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <RootSiblingParent>
                <View style={{ flex: 1 }}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                            <Ionicons name="chevron-back" size={20} color="white" />
                        </TouchableOpacity>
                        <Text style={styles.headerText}>{i18n.t("item_title_wallet_manager")}</Text>
                        <TouchableOpacity style={styles.addButton} onPress={() => setActionModalVisible(true)} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
                            <Ionicons name="add" size={20} color="white" />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.content}>
                        <ScrollView style={styles.walletList}>
                            {wallets
                                .map(wallet => (
                                    <TouchableOpacity key={wallet.index} onPress={() => navigation.navigate('WalletDetails', wallet)}>
                                        <View style={styles.walletRow}>
                                            <View style={styles.firstRow}>
                                                <View style={styles.walletInfo}>
                                                    <Text style={styles.walletName}>
                                                        {wallet.name}
                                                    </Text>
                                                    {wallet.isWatch && (
                                                        <Text style={styles.watchMark}>{i18n.t("title_observe_wallet")}</Text>
                                                    )}
                                                    {activeWallet?.address === wallet.address && (
                                                        <Image source={require('../../../assets/main_wallet.png')} style={styles.activeMark} />
                                                    )}
                                                </View>
                                                <TouchableOpacity onPress={() => {
                                                    setAddressToDelete(wallet.address);
                                                    setVisible(true);
                                                }}>
                                                    <Image source={require('../../../assets/ic_wallet_delete.png')} style={styles.removeIcon} />
                                                </TouchableOpacity>
                                            </View>

                                            <View style={styles.walletAddressArea}>
                                                <Text style={styles.walletAddress}>
                                                    {wallet.address.slice(0, 6) + '...' + wallet.address.slice(-4)}
                                                </Text>
                                                <TouchableOpacity onPress={() => handleCopy(wallet.address)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                                    <Image source={require('../../../assets/ic_copy_2.png')} style={styles.activeMark} />
                                                </TouchableOpacity>
                                            </View>

                                            <Text style={styles.walletBalance}>
                                                $ {getTotalValue(wallet).toFixed(4)}
                                            </Text>

                                        </View>
                                    </TouchableOpacity>

                                ))}
                        </ScrollView>
                    </View>

                    <WalletActionModal
                        visible={actionModalVisible}
                        onClose={() => setActionModalVisible(false)}
                        onCreateWallet={handleCreateWallet}
                        onImportWallet={handleImportWallet}
                    />
                    <Modal transparent visible={visible} animationType="fade">
                        <View style={styles.overlay}>
                            <View style={styles.alertBox}>
                                <Text style={styles.alertTitle}>{i18n.t("dialog_title_hint")}</Text>
                                <Text style={styles.alertMessage}>
                                    {i18n.t("dialog_message_delete_wallet")}
                                </Text>

                                <View style={styles.buttonRow}>
                                    <TouchableOpacity style={styles.cancelButton} onPress={() => setVisible(false)}>
                                        <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.okButton}
                                        onPress={async () => {
                                            await removeWallet();
                                            setVisible(false);
                                        }}
                                    >
                                        <Text style={styles.okText}>{i18n.t("confirm_button")}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </Modal>
                </View>
            </RootSiblingParent>
        </SafeAreaView>
    );
};

export default ManageWalletScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    backButton: {
        marginRight: 0,
    },
    headerText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
    },
    content: {
        flex: 1,
        backgroundColor: "white",
    },
    walletList: {
        marginTop: 20,
        backgroundColor: 'white'
    },
    walletRow: {
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
        backgroundColor: 'black',
        marginLeft: 10,
        marginRight: 10,
        marginBottom: 10,
        borderRadius: 5,
    },
    firstRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    walletInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    walletName: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#e48430ff',
    },
    walletAddressArea: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        marginTop: 5,

    },
    walletAddress: {
        fontSize: 14,
        color: '#e48430ff',
        marginRight: 10,
    },
    walletBalance: {
        fontSize: 12,
        color: '#e48430ff',
        textAlign: 'right',
    },
    activeMark: {
        width: 20,
        height: 20,
        marginLeft: 10,
        tintColor: '#e48430ff'
    },
    removeIcon: {
        width: 25,
        height: 25,
        tintColor: '#e48430ff',
    },
    addButton: {

    },
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "center",
        alignItems: "center",
    },
    alertBox: {
        width: '90%',
        flexDirection: 'column',
        backgroundColor: "white",
        padding: 10,
        shadowColor: "#000",
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    alertTitle: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#222",
        paddingLeft: 10,
        marginBottom: 8,
        textAlign: "left",
    },
    alertMessage: {
        fontSize: 16,
        fontFamily: 'bold',
        color: "#333",
        textAlign: "left",
        paddingLeft: 10,
        paddingTop: 10,
        marginBottom: 20,
    },
    buttonRow: {
        flexDirection: "row",
        justifyContent: "space-around",
        paddingTop: 30,
    },
    cancelButton: {
        backgroundColor: "#fff",
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    okButton: {
        backgroundColor: "#fff",
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    cancelText: { color: "#333", fontSize: 13, fontFamily: 'bold', },
    okText: { color: "#333", fontSize: 13, fontFamily: 'bold', },
    watchMark: {
        borderWidth: 2,
        borderColor: '#e48430ff',
        padding: 2,
        color: '#e48430ff',
        borderRadius: 2,
        fontWeight: '800',
        marginLeft: 5,
    }

});
