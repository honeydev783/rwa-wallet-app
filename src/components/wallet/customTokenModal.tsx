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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSelector, useDispatch } from "react-redux";
import { Token } from "../../utils/wallet/tokenSlice";
import { RootStackParamList } from "../../types/navigation";
import { StackNavigationProp } from "@react-navigation/stack";
import AddTokenModal from "../../components/wallet/addTokenModal";
import { toggleTokenVisibility } from "../../utils/wallet/tokenSlice";
import i18n from "../../i18n";
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import
import { showToast } from "../../utils/toast";

const CustomTokenModal: React.FC<{ visible: boolean; onClose: () => void; }> =
    ({ visible, onClose }) => {
        const [searchQuery, setSearchQuery] = useState("");
        const tokens: Token[] = useSelector((state: any) => state.tokens.list);
        // const [customTokens, setCustomTokens] = useState<Token[]>([]);
        const [addTokenModal, setAddTokenModal] = useState(false);
        const [isEditing, setIsEditing] = useState(false);
        const [currentToken, setCurrentToken] = useState<Token | undefined>(undefined);
        const dispatch = useDispatch();
        const handleAdd = () => {
            setCurrentToken(undefined);
            setIsEditing(false);
            setAddTokenModal(true);
        }

        const customTokens = tokens.filter((token) => token.isCustom && token.isShown);
        const showUpdateSuccess = () => {
            showToast(`${i18n.t("update_success")}`);
        }
        const showDeleteSuccess = () => {
            showToast(`${i18n.t("token_delete_success")}`);
        }
        const showUpdateFailed = () => {
            showToast(`${i18n.t("update_failed")}`);
        }
        // useEffect(() => {
        //     const customs = tokens.filter((token) => token.isCustom && token.isShown);
        //     setCustomTokens(customs);
        // }, [tokens])
        return (
            <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
                <RootSiblingParent>
                    <View style={styles.container}>
                        <View style={styles.header}>
                            <TouchableOpacity style={styles.backButton} onPress={onClose} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                <Ionicons name="chevron-back" size={20} color="white" />
                            </TouchableOpacity>
                            <Text style={styles.headerText}>{i18n.t("custom_management")}</Text>
                            <TouchableOpacity onPress={handleAdd} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                <Ionicons name="add" size={20} color="white" />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.content}>

                            {
                                customTokens.length > 0 ? (
                                    <ScrollView
                                        style={styles.scrollArea}
                                        contentContainerStyle={{ paddingBottom: 50 }}
                                        showsVerticalScrollIndicator={false}
                                    >
                                        {customTokens
                                            .filter((token) => token.isCustom == true)
                                            .map((token) => (
                                                <View key={token.address} style={styles.tokenRow}>
                                                    <View style={styles.tokenInfo}>
                                                        <Image style={styles.tokenIcon} source={{ uri: token.logoURL }} />
                                                        <View style={styles.tokenDetails}>
                                                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' }}>
                                                                <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                                                                <TouchableOpacity hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} onPress={() => {
                                                                    setIsEditing(true);
                                                                    setCurrentToken(token);
                                                                    setAddTokenModal(true);
                                                                }}>
                                                                    <Image source={require('../../../assets/ic_edit.png')} style={styles.editIcon} />
                                                                </TouchableOpacity>
                                                            </View>

                                                            <Text style={styles.tokenContract}>
                                                                {token.address.slice(0, 10) + "..." + token.address.slice(-8)}
                                                            </Text>
                                                        </View>
                                                    </View>
                                                    <TouchableOpacity onPress={() => dispatch(toggleTokenVisibility(token.address))}>
                                                        <Image source={token.isShown ? require('../../../assets/ic_reduce.png') : require('../../../assets/ic_add.png')} style={styles.actionIcon} />
                                                    </TouchableOpacity>
                                                </View>
                                            ))}
                                    </ScrollView>

                                ) : (
                                    <View style={styles.emptyRow}>
                                        <Image source={require('../../../assets/ic_empty.png')} style={styles.emptyIcon} />
                                        <Text style={styles.emptyText}>{i18n.t("title_has_no_custom_token_add")}</Text>
                                    </View>
                                )
                            }

                        </View>
                    </View>
                    <AddTokenModal  visible={addTokenModal} onClose={() => setAddTokenModal(false)} currentToken={currentToken as Token} isEditing={isEditing} />
                </RootSiblingParent>
            </Modal>
        );
    }
export default CustomTokenModal;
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
    content: {
        flex: 1,
        backgroundColor: 'white',
    },
    emptyRow: {
        alignItems: 'center',
    },
    emptyIcon: {
        marginTop: 30,
        width: 120,
        height: 120,
    },
    emptyText: {
        marginTop: 15,
        fontSize: 12,
    },
    scrollArea: {
        flex: 1,
        padding: 10,
    },
    tokenRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 10,
        borderBottomWidth: 0.5,
        borderBottomColor: "grey",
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
        marginTop: 5,
    },
    actionIcon: {
        width: 20,
        height: 20,
    },
    editIcon: {
        width: 15,
        height: 15,
        marginLeft: 10,
    },
})