import React, { useEffect, useState } from 'react';
import { View, Image, Text, StyleSheet, Modal, TextInput, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { initializeWallets, setActiveWallet } from '../../utils/wallet/walletSlice';
import * as Clipboard from 'expo-clipboard';
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../store/store";
import { setSlippage, setCustomSlippage } from "../../utils/wallet/slippageSlice";
import i18n from '../../i18n';

const SlippageSettingModal: React.FC<{ visible: boolean, onClose: (visible: boolean) => void; }> = ({ visible, onClose }) => {
    const dispatch = useDispatch();
    const currentSlippage = useSelector((state: RootState) => state.slippage.value);
    const isCustom = useSelector((state: RootState) => state.slippage.custom);

    const [customValue, setCustomValue] = useState("");

    const predefinedValues = [0.3, 1, 2, 5];

    const handleSelect = (value: number) => {
        dispatch(setSlippage(value));
        // setCustomValue("");
    };
    // last valid number stored separately
    const [lastValidValue, setLastValidValue] = useState(0);

    const handleCustomChange = (text: string) => {
        // Allow only digits and dot
        if (!/^[0-9.]*$/.test(text)) return;

        // Prevent multiple dots
        const dotCount = (text.match(/\./g) || []).length;
        if (dotCount > 1) return;

        // Limit to 2 decimals
        if (text.includes(".")) {
            const [_, decPart] = text.split(".");
            if (decPart.length > 2) return;
        }

        // Always update the input display
        setCustomValue(text);

        // Only update Redux if input ends with a digit (fully valid number)
        if (/^\d*\.?\d+$/.test(text)) {
            const numeric = parseFloat(text);
            setLastValidValue(numeric);       // store last valid number
            dispatch(setCustomSlippage(numeric));
        }

        // If input is empty or invalid, Redux is not updated
    };


    useEffect(() => {
        if (isCustom) {
            setCustomValue(currentSlippage.toString());
        }
    }, []);
    return (
        visible && (<Modal
            animationType="slide"
            transparent={true}
            presentationStyle="overFullScreen"
            visible={visible}
            onRequestClose={() => onClose(false)}
        >
            <RootSiblingParent>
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
                                    <Text style={styles.walletListText}>{i18n.t("title_slippage")}</Text>
                                    <TouchableOpacity onPress={() => onClose(false)} style={styles.closeButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                        <Ionicons name="close" size={20} color="black" />
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.content}>
                                    <Text style={styles.title}>{i18n.t("title_slippage_setting")}</Text>
                                    <Text style={styles.description}>{i18n.t("title_slippage_setting_hint")}</Text>
                                    <View style={styles.slippageOptions}>
                                        {predefinedValues.map((v) => (
                                            <TouchableOpacity
                                                key={v}
                                                style={[
                                                    styles.slippageButton,
                                                    currentSlippage === v && styles.selectedButton,
                                                ]}
                                                onPress={() => handleSelect(v)}
                                            >
                                                <Text
                                                    style={[
                                                        styles.slippageText,
                                                        currentSlippage === v && styles.selectedText,
                                                    ]}
                                                >
                                                    {v}%
                                                </Text>
                                            </TouchableOpacity>
                                        ))}

                                        <View style={styles.customInputContainer}>
                                            <TextInput
                                                style={styles.customInput}
                                                placeholder={i18n.t("title_custom")}
                                                keyboardType="numeric"
                                                value={customValue}
                                                autoCapitalize="none"
                                                onChangeText={handleCustomChange}
                                            />
                                            <Text style={styles.percent}>%</Text>
                                        </View>
                                    </View>

                                </View>
                            </View>

                        </KeyboardAvoidingView>
                    </View>
                </TouchableWithoutFeedback>
            </RootSiblingParent >
        </Modal >)
    );
};
export default SlippageSettingModal;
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
        height: '40%',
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
    manageText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#5aa7f0ff',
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
        justifyContent: "flex-start",
        backgroundColor: 'white',
        padding: 10,
        paddingTop: 20,
    },
    title: {
        textAlign: "left",
        fontSize: 14,
        color: "black",
    },
    description: {
        marginTop: 15,
        fontSize: 12,
        color: "#6f6d6dff"
    },
    slippageOptions: {
        flexDirection: "row",
        justifyContent: "center",
        flexWrap: "wrap",
        marginTop: 20,
        gap: 10,
        alignItems: "center",
        backgroundColor: "#dad6d6ed",
        borderRadius: 5,
    },
    slippageButton: {
        borderColor: "#aaa",
        borderRadius: 8,
        paddingVertical: 6,
        paddingHorizontal: 15,
    },
    slippageText: {
        fontSize: 12,
        color: "black"
    },
    selectedButton: {
        backgroundColor: "rgba(64,193,207,0.9)",
        borderColor: "rgba(64,193,207,1)"
    },
    selectedText: {
        color: "white"
    },
    customInputContainer: {
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 8,
        paddingHorizontal: 10,
        backgroundColor: "white",
        margin: 5,
    },
    customInput: {
        width: 60,
        height: 35,
        textAlign: "center",
        color: "black"
    },
    percent: {
        fontSize: 14,
        color: "#333"
    },
    bold: {
        fontWeight: "bold",
        color: "black"
    },

});


