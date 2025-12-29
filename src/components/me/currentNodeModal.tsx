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
    TouchableWithoutFeedback
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import i18n from "../../i18n";
import { useLanguage } from "../../contexts/LanguageProvider";
import { RootState, AppDispatch } from '../../store/store';
import { useSelector, useDispatch } from 'react-redux';

const CurrentNodeModal: React.FC<{ visible: boolean; onClose: (visible: boolean) => void; }> =
    ({ visible, onClose }) => {
        const { language, changeLanguage } = useLanguage();
        const dispatch = useDispatch<AppDispatch>();
        const navigation = useNavigation();
        const { nodes, loading, activeNode } = useSelector(
            (state: RootState) => state.node
        );
        const [hintVisible, setHintVisible] = useState(false);
        
        return (
            <Modal visible={visible} animationType="slide" onRequestClose={() => onClose(false)}>
                <View style={styles.container}>
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.backButton} onPress={() => onClose(false)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                            <Ionicons name="chevron-back" size={20} color="white" />
                        </TouchableOpacity>
                        <Text style={styles.headerText}>{i18n.t("title_server_node_select")}</Text>
                    </View>
                    <View style={styles.content}>

                        {activeNode && (
                            <TouchableOpacity style={styles.itemRow} onPress={() => setHintVisible(true)}>
                                <View style={styles.rowFlex}>
                                    <Text style={styles.itemText}>{activeNode?.name}</Text>
                                    <Image source={require('../../../assets/ic_selected.png')} style={styles.icon} />
                                </View>
                                <View style={styles.rowFlex}>
                                    <Text style={styles.itemText}>{activeNode?.speedMs}ms</Text>
                                    <View
                                        style={[
                                            styles.nodeStatus,
                                            {
                                                backgroundColor:
                                                    activeNode.speedMs && activeNode?.speedMs < 500 ? 'green'
                                                        : activeNode.speedMs && activeNode?.speedMs >= 500 && activeNode?.speedMs < 1000
                                                            ? 'yellow'
                                                            : 'red',
                                            },
                                        ]}
                                    >
                                    </View>
                                </View>
                            </TouchableOpacity>)
                        }

                    </View>
                </View >
                <Modal transparent visible={hintVisible} animationType="fade">
                    <TouchableWithoutFeedback onPress={() => setHintVisible(false)}>
                        <View style={styles.overlay}>
                            <View style={styles.alertBox}>
                                <Text style={styles.alertTitle}>{i18n.t("dialog_title_hint")}</Text>
                                <Text style={styles.alertMessage}>
                                    {i18n.t("message_server_node_cannot_change")}
                                </Text>

                                <View style={styles.buttonRow}>
                                    <TouchableOpacity
                                        style={styles.okButton}
                                        onPress={() => setHintVisible(false)}
                                    >
                                        <Text style={styles.okText}>{i18n.t("title_i_konwn")}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </Modal>
            </Modal >
        );
    }

export default CurrentNodeModal;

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
        marginLeft: 8,
    },
    rowFlex: {
        flexDirection: 'row',
        alignItems: "center",
    },
    nodeStatus: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginLeft: 10,
        marginRight: 5,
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
})