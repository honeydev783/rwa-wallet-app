import React, { useState } from "react";
import { View, Image, Text, StyleSheet, Modal, TextInput, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Pressable } from 'react-native';
import { Ionicons } from "@expo/vector-icons";
import { Token } from "../../utils/wallet/tokenSlice";
import { useSelector, useDispatch } from "react-redux";
import i18n from "../../i18n";
import { SWAP_PAIRS } from "../../utils/tokenUtils";

const SwapTokenSelectionModal: React.FC<{
    visible: boolean, onClose: (visible: boolean) => void; type: string, setSourceToken: (token: Token) => void; setTargetToken: (token: Token | undefined) => void;
    sourceToken: Token | undefined, targetToken: Token | undefined
}> = ({ visible, onClose, type, setSourceToken, setTargetToken, sourceToken, targetToken }) => {
    const [searchQuery, setSearchQuery] = useState("");
    const tokens: Token[] = useSelector((state: any) => state.tokens.list);

    return (
        <Modal
            animationType="slide"
            transparent={true}
            presentationStyle="overFullScreen"
            visible={visible}
            onRequestClose={() => onClose(false)}
        >
            <TouchableWithoutFeedback onPress={() => {
                Keyboard.dismiss();
                onClose(false);
            }}>
                <View style={styles.overlay}>
                    <KeyboardAvoidingView
                        style={styles.modalContainer}
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    >
                        <View style={styles.modal}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.walletListText}>{type === "Out" ? i18n.t("title_select_send_token") : i18n.t("title_select_receiver_token")}</Text>
                                <TouchableOpacity onPress={() => onClose(false)} style={styles.closeButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                    <Ionicons name="close" size={20} color="black" />
                                </TouchableOpacity>
                            </View>
                            <View style={styles.content}>
                                {/* Search Row */}
                                <View style={styles.searchRow}>
                                    <View style={styles.searchInputContainer}>
                                        <Ionicons name="search" size={18} color="#888" style={{ marginRight: 8 }} />
                                        <TextInput
                                            style={styles.searchInput}
                                            placeholder={i18n.t("edit_hint_swap_token_search")}
                                            value={searchQuery}
                                            autoCapitalize="none"
                                            onChangeText={setSearchQuery}
                                            placeholderTextColor="#999"
                                        />
                                    </View>
                                </View>
                                {/* Scroll Area */}
                                <ScrollView
                                    style={styles.scrollArea}
                                    contentContainerStyle={styles.scrollContentContainer}
                                    showsVerticalScrollIndicator={true}
                                    keyboardShouldPersistTaps="handled"
                                >
                                    {tokens
                                        .filter((token) => {
                                            const queryMatch =
                                                token.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                                token.address.toLowerCase().includes(searchQuery.toLowerCase());

                                            // ✅ If selecting the source token, show all that match search
                                            if (type === "Out") {
                                                return queryMatch;
                                            }

                                            // ✅ If selecting the target token, only show valid swap options
                                            if (type === "In" && sourceToken) {
                                                const sourceAddr = sourceToken.address;
                                                // tokens swappable from this source token
                                                const allowedTargets = SWAP_PAIRS[sourceAddr?.toLowerCase()] || [];
                                                // show only if this token is allowed as target
                                                return queryMatch && allowedTargets.includes(token.address.toLowerCase());
                                            }

                                            return queryMatch;
                                        })
                                        .map((token) => (
                                            <Pressable key={token.address} style={styles.tokenRow} onPress={() => {
                                                if (type === "Out") {
                                                    setSourceToken(token);
                                                    setTargetToken(undefined);
                                                } else {
                                                    setTargetToken(token);
                                                }
                                                onClose(false);
                                            }

                                            }>
                                                <View style={styles.tokenInfo}>
                                                    <Image style={styles.tokenIcon} source={{ uri: token.logoURL }} />
                                                    <View style={styles.tokenDetails}>
                                                        <View style={styles.iconRow}>
                                                            <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                                                            {(type === "Out" && token.address === sourceToken?.address || type === "In" && token.address === targetToken?.address) &&
                                                                <Image source={require('../../../assets/ic_selected.png')} style={styles.slectedMark} />
                                                            }
                                                        </View>

                                                        <Text style={styles.tokenContract}>
                                                            {token.address.slice(0, 6) + "..." + token.address.slice(-4)}
                                                        </Text>
                                                    </View>
                                                </View>
                                            </Pressable>
                                        ))}
                                </ScrollView>


                            </View>

                        </View>
                    </KeyboardAvoidingView>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

export default SwapTokenSelectionModal;

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modal: {
        backgroundColor: '#eee6e6f7',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: '70%',
    },
    scrollViewContent: {

    },
    modalHeader: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: 'white',
        borderTopLeftRadius: 5,
        borderTopRightRadius: 5,
        paddingLeft: 5,
        paddingTop: 15,
        paddingBottom: 15,
        borderBottomColor: "#464545ff",
        borderBottomWidth: 0.2,
    },
    walletListText: {
        textAlign: 'center',
        fontSize: 14,
        fontWeight: 'normal',
    },
    closeButton: {
        position: 'absolute',
        right: 10,
    },
    content: {
        flex: 1,
        flexDirection: "column",
        backgroundColor: "white",
        paddingHorizontal: 10,
        paddingTop: 10,
    },
    searchRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingTop: 10,
        marginBottom: 20,
    },
    searchInputContainer: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#f2f2f2",
        borderRadius: 50,
        paddingHorizontal: 10,
        height: 40,
    },
    searchInput: {
        flex: 1,
        fontSize: 12,
        color: "#333",
    },
    tokenView: {
        flex: 1,
    },
    scrollArea: {
        flexGrow: 1,
        marginBottom: 10,
    },
    scrollContentContainer: {
        paddingBottom: 100,
    },
    tokenRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        paddingHorizontal: 5,
        borderBottomWidth: 0.5,
        borderBottomColor: "#ccc",
    },
    tokenInfo: {
        flexDirection: "row",
        alignItems: "center",
    },
    tokenIcon: {
        width: 25,
        height: 25,
        borderRadius: 20,
    },
    tokenDetails: {
        marginLeft: 10,
    },
    tokenSymbol: {
        fontSize: 12,
    },
    tokenContract: {
        fontSize: 10,
        color: "gray",
    },
    iconRow: {
        flexDirection: "row",

    },
    slectedMark: {
        width: 20,
        height: 20,
        marginLeft: 10,
    }
});