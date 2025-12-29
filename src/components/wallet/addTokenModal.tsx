import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Image,
    Modal,
    Platform, TouchableWithoutFeedback, KeyboardAvoidingView, Keyboard
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSelector, useDispatch } from "react-redux";
import { Token } from "../../utils/wallet/tokenSlice";
import { RootStackParamList } from "../../types/navigation";
import { StackNavigationProp } from "@react-navigation/stack";
import ScannerModal from "./scannerModal";
import { ethers } from 'ethers';
import { addToken } from "../../utils/wallet/tokenSlice";
import i18n from "../../i18n";
import { showToast } from "../../utils/toast";
import * as tokenSlice from "../../utils/wallet/tokenSlice";
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import

const ERC20_ABI = [
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)"
];

const AddTokenModal: React.FC<{ visible: boolean; onClose: () => void; isEditing: boolean; currentToken: Token; }> =
    ({ visible, onClose, isEditing, currentToken }) => {
        const [searchQuery, setSearchQuery] = useState("");
        const tokens: Token[] = useSelector((state: any) => state.tokens.list);
        const [customTokens, setCustomTokens] = useState([]);
        const [contract, setContract] = useState("");
        const [tokenName, setTokenName] = useState("");
        const [precision, setPrecision] = useState("18");
        const [scannerVisible, setScannerVisible] = useState(false);
        const [symbol, setSymbol] = useState("");
        const dispatch = useDispatch();
        const navigation = useNavigation();
        const [modalVisible, setModalVisible] = useState(false);
        const selectedNode: string = useSelector((state: any) => state.node.activeNode.url);
        useEffect(() => {
            async function fetchTokenInfo() {
                if (isEditing) {
                    return;
                }
                // Provider (BSC Mainnet example)
                const provider = new ethers.JsonRpcProvider(selectedNode);
                // Basic ERC20 address validation
                if (!ethers.isAddress(contract)) {
                    return;
                }

                try {
                    const tokenContract = new ethers.Contract(contract, ERC20_ABI, provider);

                    const [name, symbol, decimals] = await Promise.all([
                        tokenContract.name(),
                        tokenContract.symbol(),
                        tokenContract.decimals(),
                    ]);
                    setTokenName(name);
                    setPrecision(decimals.toString());
                    setSymbol(symbol);
                    // Optionally set in state
                    // setTokenInfo({ address: data, name, symbol, decimals });
                } catch (err) {
                }
            }
            if (contract.length > 10) {
                fetchTokenInfo();
            }
        }, [contract])

        const handleScan = async (data: string) => {

            setContract(data);
        };

        const addCustomToken = () => {
            if (!contract) {
                showToast(`${i18n.t("edit_hint_token_address")}`)
                return;
            }
            if (!tokenName) {
                showToast(`${i18n.t("input_add_token_name")}`)
                return;
            }

            dispatch(addToken({
                address: contract,
                name: tokenName,
                symbol: tokenName,
                decimals: Number(precision),
                price: 0, // can fetch later
                isShown: true,
                logoURL: 'https://ave.ai/icon-default.png', // optional, or let user set
                isCustom: true,
            }));

            // Reset input / scanner
            setContract('');
            setTokenName('');
            setPrecision('');
            setSymbol('');
            setScannerVisible(false);
            onClose();

        };
        useEffect(() => {
            if (currentToken) {
                setContract(currentToken.address);
                setPrecision(currentToken.decimals.toString());
                setTokenName('');
            } else {
                setContract('');
                setPrecision('');
                setTokenName('');
            }

        }, [isEditing])

        const handleDeleteToken = () => {
            if (!contract) {
                showToast(`${i18n.t("edit_hint_token_address")}`)
                return;
            }
            setModalVisible(false);
            try {
                dispatch(tokenSlice.deleteToken(contract));
                showToast(`${i18n.t("token_delete_success")}`);
                setTimeout(()=> {
                    onClose();
                }, 2500)
            } catch (error) {
                showToast(`${i18n.t("failed")}`);
                setTimeout(()=> {
                    onClose();
                }, 2500)
            }

        }
        const handleEditToken = () => {
            if (!currentToken) return;

            if (!tokenName) {
                showToast(`${i18n.t("input_add_token_name")}`);
                return;
            }
            try {
                dispatch(tokenSlice.editToken({
                    address: currentToken.address,
                    changes: {
                        name: tokenName,
                        symbol: tokenName,
                        decimals: Number(precision)
                    }
                }));
                showToast(`${i18n.t("update_success")}`)
                setTimeout(() => {
                    onClose();
                }, 2500)
            } catch (error) {
                showToast(`${i18n.t("update_failed")}`)
            }
        }

        return (
            <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
                <RootSiblingParent>
                    <TouchableWithoutFeedback onPress={() => { Keyboard.dismiss(); setModalVisible(false); }}>
                        <View style={styles.container}>
                            <View style={styles.header}>
                                <TouchableOpacity style={styles.backButton} onPress={onClose} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                    <Ionicons name="chevron-back" size={20} color="white" />
                                </TouchableOpacity>
                                <Text style={styles.headerText}>{i18n.t("add_custom_token")}</Text>

                            </View>
                            <KeyboardAvoidingView
                                style={styles.modalContainer}
                                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                            >
                                <View style={styles.content}>
                                    <View>
                                        <View style={styles.contractRow}>
                                            <Text style={styles.labelText}>{i18n.t("title_token_address")}</Text>
                                            <TouchableOpacity onPress={() => setScannerVisible(true)} disabled={isEditing}>
                                                <Image source={require('../../../assets/ic_scan.png')} style={styles.scanIcon} />
                                            </TouchableOpacity>
                                        </View>
                                        <TextInput
                                            style={styles.contract}
                                            placeholder={i18n.t("edit_hint_token_address")}
                                            placeholderTextColor="#767373ff"
                                            value={contract}
                                            onChangeText={setContract}
                                            autoCapitalize="none"
                                        />
                                    </View>

                                    <View>
                                        <View style={styles.contractRow}>
                                            <Text style={styles.labelText}>{i18n.t("title_token_symbol")}</Text>
                                        </View>
                                        <TextInput
                                            style={styles.contract}
                                            placeholder={i18n.t("edit_hint_token_symbol")}
                                            placeholderTextColor="#767373ff"
                                            value={tokenName}
                                            onChangeText={setTokenName}
                                            autoCapitalize="none"

                                        />
                                    </View>

                                    <View>
                                        <View style={styles.contractRow}>
                                            <Text style={styles.labelText}>{i18n.t("title_token_decimal")}</Text>
                                        </View>
                                        <TextInput
                                            style={styles.contract}
                                            placeholder="18"
                                            placeholderTextColor="#767373ff"
                                            value={precision}
                                            onChangeText={setPrecision}
                                            autoCapitalize="none"
                                        />
                                    </View>

                                </View>
                                {!isEditing && (
                                    <View style={styles.footer}>
                                        <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                                            <Text style={styles.white}>{i18n.t("btn_title_cancel")}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.confirmButton} onPress={addCustomToken}>
                                            <Text style={styles.white}>{i18n.t("btn_title_ok")}</Text>
                                        </TouchableOpacity>
                                    </View>)
                                }
                                {
                                    isEditing && (
                                        <View style={styles.footer}>
                                            <TouchableOpacity style={styles.cancelButton1} onPress={onClose}>
                                                <Text style={styles.white}>{i18n.t("btn_title_cancel")}</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity style={styles.cancelButton1} onPress={() => setModalVisible(true)}>
                                                <Text style={styles.white}>{i18n.t("btn_title_delete")}</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity style={styles.confirmButton1} onPress={handleEditToken}>
                                                <Text style={styles.white}>{i18n.t("btn_title_ok")}</Text>
                                            </TouchableOpacity>
                                        </View>
                                    )
                                }
                            </KeyboardAvoidingView>
                        </View>
                    </TouchableWithoutFeedback>

                    <ScannerModal
                        visible={scannerVisible}
                        onClose={() => setScannerVisible(false)}
                        onScan={handleScan}
                    />
                    <Modal transparent visible={modalVisible} animationType="fade">
                        <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
                            <View style={styles.overlay}>
                                <View style={styles.alertBox}>
                                    <Text style={styles.alertTitle}>{i18n.t("dialog_title_hint")}</Text>
                                    <Text style={styles.alertMessage}>
                                        {i18n.t("delete_add_token")}
                                    </Text>

                                    <View style={styles.buttonRow}>
                                        <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                                            <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={styles.okButton}
                                            onPress={handleDeleteToken}
                                        >
                                            <Text style={styles.okText}>{i18n.t("btn_title_delete")}</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>
                        </TouchableWithoutFeedback>
                    </Modal>
                </RootSiblingParent>
            </Modal>
        );
    }
export default AddTokenModal;
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
        paddingTop: 55,

    },
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-start'
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomColor: '#eee',
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    backButton: {
        position: 'absolute',
        left: 15,
    },
    headerText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
    },
    content: {
        flex: 1,
        backgroundColor: 'white',
        padding: 10,
    },
    emptyRow: {
        alignItems: 'center',
    },
    emptyIcon: {
        width: 150,
        height: 150,
    },
    emptyText: {
        fontSize: 14,
    },
    labelText: {
        fontSize: 14,
    },
    scanIcon: {
        width: 25,
        height: 25,
    },
    contractRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    contract: {
        marginTop: 15,
        marginBottom: 20,
        paddingBottom: 10,
        borderBottomColor: 'black',
        borderBottomWidth: 0.2,
        fontSize: 12,
    },
    footer: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingBottom: 40,
        padding: 15,
        backgroundColor: "white",
    },
    cancelButton: {
        backgroundColor: '#f75353ff',
        borderRadius: 5,
        width: '45%',
        padding: 10,
        alignItems: "center",
    },
    confirmButton: {
        backgroundColor: 'rgba(52, 179, 190, 1)',
        borderRadius: 5,
        width: '45%',
        padding: 12,
        alignItems: "center",
    },
    cancelButton1: {
        backgroundColor: '#f75353ff',
        borderRadius: 5,
        width: '30%',
        padding: 12,
        alignItems: "center",
    },
    confirmButton1: {
        backgroundColor: 'rgba(52, 179, 190, 1)',
        borderRadius: 5,
        width: '30%',
        padding: 12,
        alignItems: "center",
    },
    white: {
        color: 'white',
        fontSize: 13,
        fontWeight: 'bold',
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
        justifyContent: "flex-end",
        paddingTop: 30,
    },
    cancelBtn: {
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
})