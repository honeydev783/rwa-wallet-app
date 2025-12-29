import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Image,
    Modal,
    TouchableWithoutFeedback,
    Keyboard,
    KeyboardAvoidingView,
    Platform
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSelector, useDispatch } from "react-redux";
import { Token } from "../../utils/wallet/tokenSlice";
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import
import { showToast, showToastK } from '../../utils/toast';
import ScannerModal from "./scannerModal";
import { useAppDispatch } from "../../hooks/useRedux";
import { importWalletFromMnemonic, initializeWallets } from "../../utils/wallet/walletSlice";
import i18n from "../../i18n";
import { mnemonicToPrivateKey } from '../../utils/wallet/mnemonicHelper'; // implement conversion logic
import { findWalletName, walletExistsByPrivateKey } from "../../utils/wallet/walletManager";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../../types/navigation";
import { useKeyboardHeight } from "../../utils/wallet/keyboardHeight";
type MnemonicProp = StackNavigationProp<RootStackParamList, "MainTabs">;

const MnemonicModal: React.FC<{ visible: boolean; onClose: (visible: boolean) => void; handleMnemonicModal: () => void; }> =
    ({ visible, onClose, handleMnemonicModal }) => {
        const tokens: Token[] = useSelector((state: any) => state.tokens.list);
        const [mnemonic, setMnemonic] = useState("");
        const [name, setName] = useState("");
        const dispatch = useAppDispatch();
        const [scannerVisible, setScannerVisible] = useState(false);
        const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
        const navigation = useNavigation<MnemonicProp>();
        const keyboardHeight = useKeyboardHeight();
        
        const importWallet = async () => {
            if (mnemonic == "") {
                showToastK(`${i18n.t("toast_message_input_mnemonic")}`, keyboardHeight);
                return;
            }
            if (name == "") {
                showToastK(`${i18n.t("toast_message_input_wallet_name")}`, keyboardHeight);
                return;
            }
            try {
                showToastK(`${i18n.t("dialog_message_wallet_import")}`, keyboardHeight);

                await sleep(2000);
                const walletMnemonic = mnemonic.trim()
                const pk = await mnemonicToPrivateKey(walletMnemonic);
                const existings = await walletExistsByPrivateKey(pk);

                if (existings) {
                    showToastK(`${i18n.t("toast_message_wallet_exsit")}`, keyboardHeight);
                    return;
                } else {
                    const wallet = await dispatch(importWalletFromMnemonic({ name, mnemonic: walletMnemonic })).unwrap();
                    showToastK(`${i18n.t("dialog_message_wallet_import_success")} : ${wallet.address.slice(0, 6) + '...' + wallet.address.slice(-4)}`, keyboardHeight);
                    setTimeout(async () => {
                        handleMnemonicModal();
                    }, 3000);
                }
            } catch (error: any) {
                showToastK(`${i18n.t("toast_message_wallet_import_failed")}` + ': ' + error.message, keyboardHeight);
            }

        }

        useEffect(() => {
            const setDefaultName = async () => {
                const name = await findWalletName();
                setName(name);
                setMnemonic("");
            }
            setDefaultName();
        }, [])
        return (
            <Modal visible={visible} animationType="slide" onRequestClose={() => onClose(false)}>
                <RootSiblingParent>
                    <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
                        <View style={styles.container}>
                            <View style={styles.header}>
                                <TouchableOpacity style={styles.backButton} onPress={() => onClose(false)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                    <Ionicons name="chevron-back" size={20} color="white" />
                                </TouchableOpacity>
                                <Text style={styles.headerText}>{i18n.t("item_title_mnemonic_import")}</Text>
                                <TouchableOpacity onPress={() => setScannerVisible(true)}>
                                    <Ionicons name="scan-outline" size={20} color="white" />
                                </TouchableOpacity>
                            </View>
                            <KeyboardAvoidingView style={styles.modalContainer}
                                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                                <View style={styles.content}>
                                    <View style={styles.keySection}>
                                        <TextInput
                                            style={styles.keyInput}
                                            placeholder={i18n.t("edit_hint_mnemonic_split_dot")}
                                            value={mnemonic}
                                            onChangeText={setMnemonic}
                                            multiline={true}
                                            textAlignVertical="top"
                                            placeholderTextColor="#888"
                                            autoCapitalize="none"
                                        />
                                    </View>
                                    <View style={styles.nameSection}>
                                        <Text style={styles.label}>{i18n.t("title_my_assets")}</Text>
                                        <TextInput value={name} onChangeText={setName} style={styles.nameText} autoCapitalize="none" placeholder={i18n.t("toast_message_input_wallet_name")}
                                        />
                                    </View>
                                </View>
                                <View style={styles.footer}>
                                    <TouchableOpacity style={styles.button} onPress={importWallet}>
                                        <Text style={styles.buttonText}>{i18n.t("btn_title_start_import")}</Text>
                                    </TouchableOpacity>
                                </View>
                            </KeyboardAvoidingView>
                        </View>
                    </TouchableWithoutFeedback>
                    <ScannerModal visible={scannerVisible} onClose={setScannerVisible} onScan={setMnemonic} />
                </RootSiblingParent>
            </Modal>
        );
    }
export default MnemonicModal;
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
        paddingTop: 55,

    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 15,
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
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-start'
    },
    content: {
        flex: 1,
        backgroundColor: 'white',

    },
    keySection: {
        flex: 1,
        flexDirection: "row",
        margin: 15,
        maxHeight: 100,
        alignItems: "flex-start",
        backgroundColor: '#ece9e9f1',
        borderRadius: 5,
        padding: 10,
    },
    keyInput: {
        flex: 1,
        fontSize: 12,
        color: "#333",
        width: '90%',
    },
    nameSection: {
        margin: 15,
    },
    label: {
        fontSize: 13,
        color: 'black',
        marginBottom: 25,
    },
    nameText: {
        fontSize: 16,
        color: 'black',
        borderBottomColor: "black",
        borderBottomWidth: 0.5,
    },
    footer: {
        paddingBottom: 20,
        backgroundColor: "white",
    },
    button: {
        margin: 15,
        backgroundColor: "rgba(27, 184, 202, 1)",
        padding: 15,
        borderRadius: 5,
        alignItems: "center",
    },
    buttonText: {
        color: "white",
        fontWeight: 600,
        fontSize: 13,
    }
})