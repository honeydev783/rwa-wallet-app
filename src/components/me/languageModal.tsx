import React, { useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Image,
    Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import i18n from "../../i18n";
import { useLanguage } from "../../contexts/LanguageProvider";
const languages = [
    {
        "label": "English",
        "code": "en"
    },
    {
        "label": "Chinese HK",
        "code": "zh"
    }
]
const LanguageModal: React.FC<{ visible: boolean; onClose: (visible: boolean) => void; }> =
    ({ visible, onClose }) => {
        const { language, changeLanguage } = useLanguage();
        return (
            <Modal visible={visible} animationType="slide" onRequestClose={() => onClose(false)}>
                <View style={styles.container}>
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.backButton} onPress={() => onClose(false)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                            <Ionicons name="chevron-back" size={20} color="white" />
                        </TouchableOpacity>
                        <Text style={styles.headerText}>{i18n.t("item_title_language")}</Text>
                    </View>
                    <View style={styles.content}>
                        {
                            languages.map((item, index) => (
                                <TouchableOpacity style={styles.itemRow} key={index} onPress={()=>changeLanguage(item.code)}>
                                    <Text style={styles.itemText}>{item.label}</Text>
                                    {i18n.locale == item.code && <Image source={require('../../../assets/ic_selected.png')} style={styles.icon} />}

                                </TouchableOpacity>
                            ))
                        }
                    </View>
                </View >
            </Modal >
        );
    }

export default LanguageModal;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
        paddingTop: 55,
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 15,
        borderBottomColor: '#eee',
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    backButton: {
        position: 'absolute',
        left: 10,
    },
    headerText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
    },
    content: {
        flex: 1,
        backgroundColor: 'white',

    },
    itemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 15,
        borderBottomColor: '#a4a1a1ff',
        borderBottomWidth: 0.2,
        backgroundColor: 'white',
    },
    itemText: {
        fontSize: 13,
    },
    icon: {
        width: 20,
        height: 20,
    },
})