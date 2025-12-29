import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Modal, TouchableWithoutFeedback, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp, StackScreenProps } from '@react-navigation/stack';
import { generateMnemonic } from '../../utils/wallet/mnemonicHelper';
import { RootStackParamList } from '../../types/navigation';
import * as Clipboard from 'expo-clipboard';
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import
import { showToast } from '../../utils/toast';
import { RootState } from '../../store/store';
import { useDispatch, useSelector } from 'react-redux';
import { deleteWallet, deleteWalletSafe, initializeWallets, removeWalletLocal } from '../../utils/wallet/walletSlice';
import PrivateKeyModal from '../../components/privateKeyModal';
import { mnemonicToPrivateKey } from '../../utils/wallet/mnemonicHelper';
import { secureStorage } from '../../utils/wallet/secureStorage';
import i18n from '../../i18n';
import { updateWalletName } from '../../utils/wallet/walletSlice';
import { useAppDispatch } from '../../hooks/useRedux';
type Props = StackScreenProps<RootStackParamList, 'WalletDetails'>;

const WalletDetailsScreen: React.FC<Props> = ({ route, navigation }) => {
    const { index, name, address, isWatch, holdings } = route.params;
    const [walletName, setWalletName] = useState(name);
    const [visible, setVisible] = useState(false);
    const dispatch = useAppDispatch();
    const mainWallet = useSelector((state: RootState) => state.wallets.activeWallet);
    const [hasPrivateKey, setHasPrivateKey] = useState(false);
    const [hasMnemonic, setMnemonic] = useState(false);
    const [nameModalVisible, setNameModalVisible] = useState(false);
    const [newName, setNewName] = useState(walletName);
    const { wallets, activeWallet, loading } = useSelector((state: RootState) => state.wallets);

    useEffect(() => {
        const loadKeys = async () => {
            const mnemonic = await secureStorage.getItem(`wallet_${address.toLowerCase()}_mnemonic`);
            if (mnemonic) {
                setMnemonic(true);
                setHasPrivateKey(true);
                return
            }
            const pk = await secureStorage.getItem(`wallet_${address.toLowerCase()}_privateKey`);
            if (pk) {
                setHasPrivateKey(true)
            }
        }
        loadKeys();
    });

    const handleCopy = async (address: string) => {
        await Clipboard.setStringAsync(address);
        showToast(`${address} ${i18n.t("toast_message_address_copied")}`);
    }

    const handleRemove = async () => {
        await dispatch(deleteWalletSafe(address));
    }

    const changeWalletName = () => {
        if (!newName.trim() || !activeWallet) {
            showToast(`${i18n.t("toast_message_input_wallet_name")}`)
            return;
        }
        const isDuplicate = wallets.some(
            (wallet) =>
                wallet.name.trim().toLowerCase() === newName.trim().toLowerCase() && wallet.index != index
        );
        if (isDuplicate) {
            showToast(`${i18n.t("toast_message_wallet_exsit")}`)
            return;
        }
        dispatch(updateWalletName({ index: index, newName: newName.trim() }));
        setWalletName(newName);
    }
    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <RootSiblingParent>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Ionicons name="chevron-back" size={20} color="white" />
                    </TouchableOpacity>
                    <Text style={styles.headerText}>{i18n.t("title_wallet_details")}</Text>
                    <TouchableOpacity onPress={() => setVisible(true)} style={{marginRight: 15}} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Ionicons name="trash" size={20} color="white" />
                    </TouchableOpacity>
                </View>

                {/* Content */}
                <View style={styles.contentSection}>
                    <View style={styles.content}>
                        <Image source={{ uri: 'https://www.iconaves.com/token_icon/depass/0xea4e119339027bd04fd252c24edb1922da2a6272.png' }} style={styles.icon} />
                        <View>
                            <View style={styles.nameRow}>
                                <Text style={styles.walletName}>{walletName}</Text>
                                <TouchableOpacity onPress={() => setNameModalVisible(true)}>
                                    <Image source={require('../../../assets/ic_edit.png')} style={styles.editIcon} />
                                </TouchableOpacity>
                            </View>
                            <View style={styles.nameRow}>
                                <Text style={styles.address}>{address.slice(0, 10) + '...' + address.slice(-8)}</Text>
                                <TouchableOpacity onPress={() => handleCopy(address)}>
                                    <Image source={require('../../../assets/ic_copy.png')} style={styles.editIcon} />
                                </TouchableOpacity>
                            </View>

                        </View>
                    </View>

                    <View style={styles.exportSection}>
                        {hasPrivateKey && (<TouchableOpacity style={styles.row1} onPress={() => navigation.navigate('ExportPrivateKey', route.params)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                            <Text>{i18n.t("item_title_export_private_key")}</Text>
                            <Ionicons name="chevron-forward" size={20} color="black" />
                        </TouchableOpacity>)}
                        {hasMnemonic && (<TouchableOpacity style={styles.row2} onPress={() => navigation.navigate('ExportMnemomic', route.params)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                            <Text>{i18n.t("btn_title_export_mnemonic")}</Text>
                            <Ionicons name="chevron-forward" size={20} color="black" />
                        </TouchableOpacity>)}
                    </View>
                </View>

                <Modal transparent visible={visible} animationType="fade">
                    <TouchableWithoutFeedback onPress={() => setVisible(false)}>
                        <View style={styles.overlay}>
                            <View style={styles.alertBox}>
                                <Text style={styles.alertTitle}>{i18n.t("dialog_title_hint")}</Text>
                                <Text style={styles.alertMessage}>
                                    {i18n.t("message_confirm_delete_wallet")}
                                </Text>

                                <View style={styles.buttonRow}>
                                    <TouchableOpacity style={styles.cancelButton} onPress={() => setVisible(false)}>
                                        <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.okButton}
                                        onPress={async() => {
                                            await handleRemove();
                                            setVisible(false);
                                            navigation.goBack();
                                        }}
                                    >
                                        <Text style={styles.okText}>{i18n.t("dialog_btn_delete_ok")}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </Modal>
                <Modal transparent visible={nameModalVisible} animationType="fade">
                    <TouchableWithoutFeedback onPress={() => setNameModalVisible(false)}>
                        <View style={styles.overlay}>
                            <View style={styles.alertBox}>
                                <Text style={styles.nameModalTitle}>{i18n.t("dialog_title_modify_wallet_title")}</Text>
                                <TextInput value={newName} onChangeText={setNewName} autoCapitalize='none' style={styles.nameInputText} />
                                <View style={styles.buttonRow}>
                                    <TouchableOpacity style={styles.cancelButton} onPress={() => setNameModalVisible(false)}>
                                        <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.okButton}
                                        onPress={() => {
                                            changeWalletName();
                                            setNameModalVisible(false);

                                        }}
                                    >
                                        <Text style={styles.okText}>{i18n.t("confirm_button")}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </Modal>

            </RootSiblingParent>
        </SafeAreaView>
    );
};

export default WalletDetailsScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: 'rgba(52, 179, 190, 1)',
        textAlign: 'center',
    },
    contentSection: {
        flex: 1,
        backgroundColor: 'white',
    },
    backButton: {
        marginRight: 8,
    },
    headerText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
        textAlign: 'center',
    },
    content: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingTop: 20,
        backgroundColor: 'white',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    icon: {
        width: 40,
        height: 40,
        marginRight: 10,
    },
    editIcon: {
        width: 20,
        height: 20,
        marginLeft: 10,
    },
    walletName: {
        fontSize: 14,
    },
    address: {
        fontSize: 12,
    },
    exportSection: {
        marginTop: 20,
    },
    row1: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomColor: 'black',
        borderTopColor: 'black',
        borderBottomWidth: 0.2,
        borderTopWidth: 0.2,
        height: 50,
        fontSize: 16,
        padding: 15,
    },
    row2: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomColor: 'black',
        borderBottomWidth: 0.2,
        height: 50,
        fontSize: 16,
        padding: 15,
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
    nameModalTitle: {
        fontSize: 16,
        fontWeight: "300",
        color: "#222",
        paddingLeft: 10,
        marginVertical: 20,
        textAlign: "center",
    },
    nameInputText: {
        marginHorizontal: 5,
        borderBottomColor: 'black',
        borderBottomWidth: 0.6,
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
        justifyContent: "flex-end",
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
});
