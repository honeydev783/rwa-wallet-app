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
import { useSelector, useDispatch } from "react-redux";
import { Token } from "../../utils/wallet/tokenSlice";
import { RootStackParamList } from "../../types/navigation";
import { StackNavigationProp } from "@react-navigation/stack";
import i18n from "../../i18n";

type tokenSelectionProp = StackNavigationProp<RootStackParamList, "DirectTransfer">;

const TokenSelectionModal: React.FC<{ visible: boolean;  onClose: () => void; setToken: (token: Token) => void; }> =
    ({ visible, setToken, onClose,  }) => {
        const [searchQuery, setSearchQuery] = useState("");
        const navigation = useNavigation<tokenSelectionProp>();
        const tokens: Token[] = useSelector((state: any) => state.tokens.list);

        return (
            <Modal visible={visible} animationType="slide">
                <View style={styles.container}>
                    {/* Search Row */}
                    <View style={styles.searchRow}>
                        <View style={styles.searchInputContainer}>
                            <Ionicons name="search" size={18} color="#888" style={{ marginRight: 8 }} />
                            <TextInput
                                style={styles.searchInput}
                                placeholder={i18n.t("edit_hint_token_search")}
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                autoCapitalize="none"
                                placeholderTextColor="#999"
                            />
                        </View>
                        <TouchableOpacity onPress={onClose} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                            <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
                        </TouchableOpacity>
                    </View>
                    {/* Popular Assets (scrollable) */}
                    <View style={styles.popularSection}>
                        <Text style={styles.sectionTitle}>{i18n.t("title_hot_token")}</Text>

                        <ScrollView
                            style={styles.scrollArea}
                            contentContainerStyle={{ paddingBottom: 50 }}
                            showsVerticalScrollIndicator={false}
                        >
                            {tokens
                                .filter((token) => token.symbol.toLocaleLowerCase().includes(searchQuery.toLocaleLowerCase()) || token.address.toLocaleLowerCase().includes(searchQuery.toLocaleLowerCase()))
                                .map((token) => (
                                    <TouchableOpacity key={token.address} style={styles.tokenRow} onPress={() => {
                                        setToken(token);
                                        onClose();
                                    }}>
                                        <View style={styles.tokenInfo}>
                                            <Image style={styles.tokenIcon} source={{ uri: token.logoURL }} />
                                            <View style={styles.tokenDetails}>
                                                <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                                                <Text style={styles.tokenContract}>
                                                    {token.address.slice(0, 6) + "..." + token.address.slice(-4)}
                                                </Text>
                                            </View>
                                        </View>

                                    </TouchableOpacity>
                                ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        );
    }
export default TokenSelectionModal
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fff",
        paddingTop: 50,
        paddingHorizontal: 16,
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
        height: 30,
    },
    searchInput: {
        flex: 1,
        fontSize: 12,
        color: "#333",
    },
    cancelText: {
        marginLeft: 10,
        color: "black",
        fontWeight: "500",
        fontSize: 10,
    },
    sectionTitle: {
        paddingTop: 10,
        fontSize: 11,
        color: "#111",
        marginBottom: 12,
    },
    popularSection: {
        flex: 1, // ✅ key part — gives ScrollView space to scroll
    },
    scrollArea: {
        flex: 1,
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
    },
    tokenPrice: {
        fontSize: 11,
        color: "gray",
    },
    actionIcon: {
        width: 20,
        height: 20,
    },
})