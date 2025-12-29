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
import { toggleTokenVisibility } from "../../utils/wallet/tokenSlice";
import CustomTokenModal from "../../components/wallet/customTokenModal";
import { SafeAreaView } from 'react-native-safe-area-context';
import { I18n } from "i18n-js";
import i18n from "../../i18n";
import { store, RootState } from '../../store/store';

type NavigationProp = StackNavigationProp<RootStackParamList, "MainTabs">;

const AssetsScreen: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const [searchQuery, setSearchQuery] = useState("");
    const tokens: Token[] = useSelector((state: any) => state.tokens.list);
    const dispatch = useDispatch();
    const [modalVisible, setModalVisible] = useState(false);
    const [myModalVisible, setMyModalVisible] = useState(false);
    const [customTokenModal, setCustomTokenModal] = useState(false);
    const { wallets, activeWallet, loading } = useSelector((state: RootState) => state.wallets);
    
    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.content}>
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
                    <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Text style={styles.cancelText}>{i18n.t("btn_title_cancel")}</Text>
                    </TouchableOpacity>
                </View>

                {/* Asset Options */}
                <View style={styles.section}>
                    <TouchableOpacity style={styles.optionRow} onPress={() => setModalVisible(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Text style={styles.optionText}>{i18n.t("item_title_home_assets")}</Text>
                        <Ionicons name="chevron-forward" size={20} color="#666" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.optionRow} onPress={() => setMyModalVisible(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Text style={styles.optionText} >{i18n.t("item_title_my_assets")}</Text>
                        <Ionicons name="chevron-forward" size={20} color="#666" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.optionRow} onPress={() => setCustomTokenModal(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Text style={styles.optionText}>{i18n.t("item_title_custom_token")}</Text>
                        <Ionicons name="chevron-forward" size={20} color="#666" />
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
                                <View key={token.address} style={styles.tokenRow}>
                                    <View style={styles.tokenInfo}>
                                        <Image style={styles.tokenIcon} source={{ uri: token.logoURL }} />
                                        <View style={styles.tokenDetails}>
                                            <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                                            <Text style={styles.tokenContract}>
                                                {token.address.slice(0, 6) + "..." + token.address.slice(-4)}
                                            </Text>
                                        </View>
                                    </View>
                                    <TouchableOpacity onPress={() => dispatch(toggleTokenVisibility(token.address))}>
                                        <Image source={token.isShown ? require('../../../assets/ic_reduce.png') : require('../../../assets/ic_add.png')} style={styles.actionIcon} />
                                    </TouchableOpacity>
                                </View>
                            ))}
                    </ScrollView>
                </View>
                <Modal
                    animationType="slide"
                    transparent={false}
                    visible={modalVisible}
                    onRequestClose={() => setModalVisible(false)}
                >
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.backButton1} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                <Ionicons name="chevron-back" size={22} color="white" />
                            </TouchableOpacity>
                            <Text style={styles.modalTitle}>{i18n.t("item_title_home_assets")}</Text>
                        </View>

                        <ScrollView style={styles.modalContent} contentContainerStyle={{ paddingBottom: 50 }}
                            showsVerticalScrollIndicator={false}>
                            {tokens
                                .filter((token) => token.isShown)
                                .map((token) => (
                                    <View key={token.address} style={styles.tokenRow}>
                                        <View style={styles.tokenInfo}>
                                            <Image style={styles.tokenIcon} source={{ uri: token.logoURL }} />
                                            <View style={styles.tokenDetails}>
                                                <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                                                <Text style={styles.tokenContract}>
                                                    {token.address.slice(0, 6) + "..." + token.address.slice(-4)}
                                                </Text>
                                                <Text style={styles.tokenContract}>
                                                    Balance:{(activeWallet?.holdings.find((h: any) => h.address === token.address)?.holding || 0)?.toFixed(4)}
                                                </Text>
                                            </View>
                                        </View>
                                        <TouchableOpacity onPress={() => dispatch(toggleTokenVisibility(token.address))}>
                                            <Image source={token.isShown ? require('../../../assets/ic_reduce.png') : require('../../../assets/ic_add.png')} style={styles.actionIcon} />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                        </ScrollView>
                    </View>
                </Modal>
                <Modal
                    animationType="slide"
                    transparent={false}
                    visible={myModalVisible}
                    onRequestClose={() => setMyModalVisible(false)}
                >
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={() => setMyModalVisible(false)} style={styles.backButton1} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                <Ionicons name="chevron-back" size={22} color="white" />
                            </TouchableOpacity>
                            <Text style={styles.modalTitle}>{i18n.t("item_title_my_assets")}</Text>
                        </View>

                        <ScrollView style={styles.modalContent} contentContainerStyle={{ paddingBottom: 50 }}
                            showsVerticalScrollIndicator={false}>
                            {tokens
                                .filter((token) => token.isShown)
                                .map((token) => (
                                    <View key={token.address} style={styles.tokenRow}>
                                        <View style={styles.tokenInfo}>
                                            <Image style={styles.tokenIcon} source={{ uri: token.logoURL }} />
                                            <View style={styles.tokenDetails}>
                                                <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                                                <Text style={styles.tokenContract}>
                                                    {token.address.slice(0, 6) + "..." + token.address.slice(-4)}
                                                </Text>
                                                <Text style={styles.tokenContract}>
                                                    Balance:{(activeWallet?.holdings.find((h: any) => h.address === token.address)?.holding || 0)?.toFixed(4)}
                                                </Text>
                                            </View>
                                        </View>
                                        <TouchableOpacity onPress={() => dispatch(toggleTokenVisibility(token.address))}>
                                            <Image source={token.isShown ? require('../../../assets/ic_reduce.png') : require('../../../assets/ic_add.png')} style={styles.actionIcon} />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                        </ScrollView>
                    </View>
                </Modal>
                <CustomTokenModal visible={customTokenModal} onClose={() => setCustomTokenModal(false)} />
            </View>
        </SafeAreaView>


    );
};

export default AssetsScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "rgba(64, 193, 207, 0.95)",
    },
    content: {
        flex: 1,
        backgroundColor: "#fff",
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
    section: {
        marginBottom: 10,
    },
    optionRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: "#eee",
    },
    optionText: {
        fontSize: 14,
        color: "#333",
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
        marginTop: 5,
    },
    tokenPrice: {
        fontSize: 11,
        color: "gray",
    },
    actionIcon: {
        width: 20,
        height: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: 'rgba(52, 179, 190, 1)',
        textAlign: 'center',
    },
    backButton: {
        position: 'absolute',
        left: 10,
        marginRight: 8,
    },
    headerText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
        textAlign: 'center',
    },
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
        paddingTop: 55,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(52, 179, 190, 1)',
        paddingVertical: 14,
        position: 'relative',
    },
    modalTitle: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    backButton1: {
        position: 'absolute',
        left: 16,
    },
    modalContent: {
        flex: 1,
        backgroundColor: 'white',
        padding: 16,
    },
    modalText: {
        fontSize: 13,
        color: '#333',
        lineHeight: 22,
    },

});
