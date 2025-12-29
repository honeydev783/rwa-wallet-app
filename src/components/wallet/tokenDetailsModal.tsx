import React, { useEffect, useState, useCallback } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Image,
    Modal,
    FlatList,
    ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import * as Clipboard from "expo-clipboard";
import { RootSiblingParent } from "react-native-root-siblings";
import { showToast } from "../../utils/toast";
import axios from "axios";
import { ethers } from "ethers";
import type { RootState } from "../../store/store";
import { Token } from "../../utils/wallet/tokenSlice";
import { Wallet } from "ethers";
import i18n from "../../i18n";
import TransactionDetailModal from "./transactionDetailModal";
import AsyncStorage from '@react-native-async-storage/async-storage';
type Transaction = {
    id: string;
    from: string;
    to: string;
    type: string;
    amount: string;
    symbol: string;
    date: string;
    gasFee: string;       // new
    blockNumber: string;  // new

};

const TokenDetailsModal: React.FC<{
    visible: boolean;
    onClose: () => void;
    selectedToken: Token;
}> = ({ visible, onClose, selectedToken }) => {
    const activeWallet = useSelector(
        (state: RootState) => state.wallets.activeWallet
    );

    const [selectedTab, setSelectedTab] = useState<"All" | "In" | "Out">("All");
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [inTxs, setInTxs] = useState<Transaction[]>([]);
    const [outTxs, setOutTxs] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(false);
    const [detailModalVisible, setDetailModalVisible] = useState(false);
    const [detailTransaction, setDetailTransaction] = useState<Transaction>();
    const handleCopy = async (address: string) => {
        await Clipboard.setStringAsync(address);
        showToast(`${address} copied`);
    };
    const { nodes, activeNode } = useSelector(
        (state: RootState) => state.node
    );

    const STORAGE_KEY = (wallet: string, symbol: string) =>
        `tx_cache_${wallet.toLowerCase()}_${symbol.toLowerCase()}`;

    const getTransactionData = async (txHash: string) => {
        try {
            const provider = new ethers.JsonRpcProvider(activeNode?.url);
            const tx = await provider.getTransaction(txHash);
            if (!tx) return 0;

            const receipt = await provider.getTransactionReceipt(txHash);
            if (!receipt) return 0;

            const gasUsed = receipt.gasUsed ? BigInt(receipt.gasUsed.toString()) : 0n;
            const gasPrice = tx.gasPrice
                ? BigInt(tx.gasPrice.toString())
                : tx.maxFeePerGas
                    ? BigInt(tx.maxFeePerGas.toString())
                    : 0n;

            const gasFeeWei = gasUsed * gasPrice;
            return parseFloat(ethers.formatEther(gasFeeWei)); // convert to BNB
        } catch (err) {
            return 0;
        }
    };
    const fetchLogs = async () => {
        if (!activeWallet || !selectedToken) return;
        const WALLET = activeWallet.address;
        const symbol = selectedToken.symbol;
        const storageKey = STORAGE_KEY(WALLET, symbol);

        const cached = await AsyncStorage.getItem(storageKey);
        let parsedCache: Transaction[] = [];
        if (cached) {
            parsedCache = JSON.parse(cached);
            setTransactions(parsedCache);
            setLoading(false); // instantly show cached
        } else {
            setLoading(true); // only show spinner if nothing cached
        }

        // STEP 2️⃣: Fetch fresh transactions in background
        try {
            let newTxs: Transaction[] = [];
            let offset = 1;
            const limit = 50;
            let hasMore = true;
            if (symbol !== 'BNB') {
                while (hasMore) {
                    // const TOKEN_TX_URL = `https://rwascan.peoplerwa.net/api/transfer/log/${symbol.toLowerCase()}?wallet=${WALLET.toLowerCase()}&offset=${offset}&limit=${limit}`;
                    const TOKEN_TX_URL = `https://ios.peoplerwa.io/api/transactions/tokens?wallet=${WALLET.toLowerCase()}&contractaddress=${selectedToken?.address.toLowerCase()}&page=${offset}`
                    const response = await axios.get(TOKEN_TX_URL, { timeout: 15000 });

                    if (response.data.code !== 0) break;
                    const result = response.data.data;
                    if (!Array.isArray(result) || result.length === 0) {
                        hasMore = false;
                        break;
                    }
                    const pageTxs = await Promise.all(
                        result.map(async (tx: any) => {
                            const type =
                                tx.to.toLowerCase() === WALLET.toLowerCase()
                                    ? "In"
                                    : tx.from.toLowerCase() === WALLET.toLowerCase()
                                        ? "Out"
                                        : "";

                            const date = new Date(Number(tx.timeStamp) * 1000);
                            const formattedDate = date.toISOString().replace("T", " ").split(".")[0];

                            const gasUsed = BigInt(tx.gasUsed);
                            const gasPrice = BigInt(tx.gasPrice);

                            // Multiply as BigNumbers
                            const gasFeeWei = BigInt(gasUsed * gasPrice);

                            // Convert to Ether
                            const gasFee = parseFloat(ethers.formatEther(gasFeeWei));
                            return {
                                id: tx.hash,
                                from: tx.from.toLowerCase(),
                                to: tx.to.toLowerCase(),
                                type,
                                amount: ethers.formatUnits(tx.value, 18),
                                date: formattedDate,
                                gasFee: gasFee.toFixed(6),
                                blockNumber: tx.blockNumber,
                                symbol: selectedToken.symbol,
                            };
                        })
                    );
                    newTxs.push(...pageTxs);

                    // if less than limit, means no more pages
                    if (result.length < limit) {
                        hasMore = false;
                    } else {
                        offset += 1;
                    }
                }
            } else {
                const TOKEN_TX_URL = `https://ios.peoplerwa.io/api/transactions/bnb?wallet=${WALLET.toLowerCase()}&page=${offset}`;
                const response = await axios.get(TOKEN_TX_URL, { timeout: 15000 });
                const result = response.data.data;
                if (!Array.isArray(result) || !result.length) return;

                newTxs = result.map((tx: any) => {
                    const type =
                        tx.to.toLowerCase() === WALLET.toLowerCase()
                            ? "In"
                            : tx.from.toLowerCase() === WALLET.toLowerCase()
                                ? "Out"
                                : "";
                    const date = new Date(Number(tx.timeStamp) * 1000);
                    const formattedDate = date.toISOString().replace('T', ' ').split('.')[0];
                    const gasFee = (Number(tx.gasUsed) * Number(tx.gasPrice)) / 1e18;

                    return {
                        id: tx.hash,
                        from: tx.from.toLowerCase(),
                        to: tx.to.toLowerCase(),
                        type,
                        amount: ethers.formatUnits(tx.value, 18),
                        date: formattedDate,
                        gasFee: gasFee.toFixed(6),
                        blockNumber: tx.blockNumber,
                        symbol: 'BNB',
                    };
                });
            }
            setTransactions((prev) => {
                const merged = [
                    ...prev,
                    ...newTxs,
                ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

                AsyncStorage.setItem(storageKey, JSON.stringify(merged));
                return merged;
            });
        } catch (err) {
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(() => {
        setSelectedTab("All");
    }, [selectedToken]);
    
    useEffect(() => {
        fetchLogs()
    }, [activeNode, activeNode, selectedToken])
    const displayedTxs =
        selectedTab === "All"
            ? transactions.filter((tx: any) => tx.symbol.toLowerCase() === selectedToken.symbol.toLowerCase())
            : selectedTab === "In"
                ? transactions.filter((tx: any) => tx.symbol.toLowerCase() === selectedToken.symbol.toLowerCase() && tx.type === "In")
                : transactions.filter((tx: any) => tx.symbol.toLowerCase() === selectedToken.symbol.toLowerCase() && tx.type === "Out");
    const noInOrOut = transactions.filter((tx: any) => tx.symbol.toLowerCase() === selectedToken.symbol.toLowerCase() && tx.type === "In").length === 0 && transactions.filter((tx: any) => tx.symbol.toLowerCase() === selectedToken.symbol.toLowerCase() && tx.type === "Out").length === 0;
    const renderTransactionItem = ({ item }: { item: Transaction }) => (
        <TouchableOpacity style={styles.transactionItem} onPress={() => {
            setDetailModalVisible(true);
            setDetailTransaction(item);
        }}>
            <View style={styles.transactionInfo}>
                <Image style={{ width: 25, height: 25 }} source={item.type == "In" ? require("../../../assets/ic_transfer_in.png") : require("../../../assets/ic_transfer_out.png")} />
                <View style={styles.addressRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={styles.addressText}>{item.type == "In" ? item.from.slice(0, 6) + '...' + item.from.slice(-7) : item.to.slice(0, 6) + '...' + item.to.slice(-7)}</Text>
                        <TouchableOpacity onPress={async () => {
                            await Clipboard.setStringAsync(item.type == "In" ? item.from : item.to);
                            showToast(`${item.type == "In" ? item.from : item.to} ${i18n.t("toast_message_address_copied")}`);
                        }}>
                            <Image source={require("../../../assets/ic_copy.png")} style={{ width: 20, height: 20 }} />
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.txDate}>{item.date}</Text>
                </View>
            </View>

            <View style={{ alignItems: "flex-end" }}>
                <Text
                    style={[
                        styles.txAmount,
                        { color: item.type === "In" ? "blue" : "green" },
                    ]}
                >
                    {item.type === "In" ? "+" : "-"}
                    {parseFloat(item.amount).toFixed(4) + ' '}
                    {item.symbol}
                </Text>
            </View>
        </TouchableOpacity>
    );
    const renderTabDisplayText = (type: string) => {
        if (type === "All") {
            return i18n.t("title_transaction_all")
        } else if (type === "In") {
            return i18n.t("title_transaction_in")
        } else if (type === "Out") {
            return i18n.t("title_transaction_out")
        }
    }
    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <RootSiblingParent>
                <View style={styles.container}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.backButton} onPress={onClose} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                            <Ionicons name="chevron-back" size={20} color="white" />
                        </TouchableOpacity>
                        <Text style={styles.headerText}>{i18n.t("title_token_details")}</Text>
                    </View>

                    {/* Content */}
                    <View style={styles.content}>
                        {/* Token Info */}
                        <View style={styles.infoSection}>
                            <Image source={{ uri: selectedToken.logoURL }} style={styles.icon} />
                            <View>
                                <View style={styles.nameRow}>
                                    <Text style={styles.walletName}>{selectedToken.symbol}</Text>
                                </View>
                                <View style={styles.nameRow}>
                                    <Text style={styles.address}>
                                        {selectedToken.address.slice(0, 10) +
                                            "..." +
                                            selectedToken.address.slice(-8)}
                                    </Text>
                                    <TouchableOpacity
                                        onPress={() => handleCopy(selectedToken.address)}
                                    >
                                        <Image
                                            source={require("../../../assets/ic_copy.png")}
                                            style={styles.editIcon}
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* Balance */}
                        <View style={styles.balanceSection}>
                            <Text>{i18n.t("title_assets_balance")}</Text>
                            <View style={styles.amountCol}>
                                <Text>{(activeWallet?.holdings.find(h => h.address === selectedToken.address)?.holding || 0).toFixed(4)}</Text>
                                <Text>
                                    ${((activeWallet?.holdings.find(h => h.address === selectedToken.address)?.holding || 0) * selectedToken.price || 0).toFixed(4)}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.historySection}>
                            {/* 🔥 Always show Tab Bar */}
                            <View style={styles.tabBar}>
                                {["All", "In", "Out"].map((tab) => (
                                    <TouchableOpacity
                                        key={tab}
                                        style={[
                                            styles.tabButton,
                                            selectedTab === tab && styles.activeTab,
                                        ]}
                                        onPress={() => setSelectedTab(tab as "All" | "In" | "Out")}
                                    >
                                        <Text
                                            style={[
                                                styles.tabLabel,
                                                selectedTab === tab && styles.activeTabText,
                                            ]}
                                        >
                                            {renderTabDisplayText(tab)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {/* 🔥 Show content area */}
                            {loading ? (
                                <View style={styles.emptyRow}>
                                    <ActivityIndicator size="large" color="rgba(27,184,202,1)" />
                                    <Text style={styles.emptyText}>{i18n.t("message_klondike_loading")}</Text>
                                </View>
                            ) : displayedTxs.length > 0 ? (
                                <FlatList
                                    data={displayedTxs}
                                    keyExtractor={(item, index) => `${item.id}-${index}`}
                                    renderItem={renderTransactionItem}
                                    contentContainerStyle={styles.transactionList}
                                />
                            ) : (
                                <View style={styles.emptyRow}>
                                    <Image
                                        source={require("../../../assets/ic_empty.png")}
                                        style={styles.emptyIcon}
                                    />
                                    <Text style={styles.emptyText}>
                                        {i18n.t("message_transaction_record_empty")}
                                    </Text>
                                </View>
                            )}
                        </View>
                    </View>
                </View>
                <TransactionDetailModal visible={detailModalVisible} onClose={setDetailModalVisible} tx={detailTransaction as Transaction} symbol={selectedToken.symbol} />
            </RootSiblingParent>
        </Modal>
    );
};

export default TokenDetailsModal;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
        paddingTop: 55,
    },
    header: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomColor: "#eee",
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    backButton: {
        position: "absolute",
        left: 10,
    },
    headerText: {
        fontSize: 16,
        fontWeight: "600",
        color: "white",
    },
    content: {
        flex: 1,
        backgroundColor: "#f9f9f9f6",
    },
    infoSection: {
        flexDirection: "row",
        padding: 10,
        backgroundColor: "white",
    },
    balanceSection: {
        flexDirection: "row",
        justifyContent: "space-between",
        borderTopColor: "#b9b8b8ff",
        borderTopWidth: 0.2,
        alignItems: "center",
        padding: 10,
        backgroundColor: "white",
    },
    amountCol: {
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
    },
    historySection: {
        flex: 1,
        marginTop: 10,
        backgroundColor: "#fff",
    },
    emptyRow: {
        alignItems: "center",
        justifyContent: "center",
        marginTop: 50,
    },
    emptyIcon: {
        width: 100,
        height: 100,
    },
    refreshButton: {
        backgroundColor: "rgba(27, 184, 202, 1)",
        marginTop: 30,
        borderRadius: 5,
        paddingVertical: 12,
        paddingHorizontal: 20,
    },
    refreshText: {
        color: "white",
        fontWeight: "600",
    },
    emptyText: {
        marginTop: 15,
        fontSize: 14,
    },
    nameRow: {
        flexDirection: "row",
        alignItems: "flex-start",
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
    transactionItem: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 5,
        borderBottomWidth: 1,
        borderBottomColor: "#eee",
        alignItems: 'center',
    },
    tabBar: {
        flexDirection: "row",
        justifyContent: "flex-start",
        marginBottom: 20,
        borderBottomWidth: 2,
        borderColor: "#ddd",
    },
    tabButton: {
        marginLeft: 20,
        paddingVertical: 10,
        alignItems: "center",
        width: 40,
    },
    activeTab: {
        borderBottomWidth: 4,
        borderBottomColor: "black",
    },
    tabLabel: {
        fontSize: 12,
        color: "#888",
    },
    activeTabText: {
        color: "black",
        fontWeight: "600",
    },
    transactionList: {
        paddingHorizontal: 20,
    },
    txHash: { fontSize: 10, color: "#333" },
    addressText: { fontSize: 12, color: "black", padding: 5 },
    txAmount: { fontSize: 12, fontWeight: "600" },
    txDate: { fontSize: 10, color: "#5f5d5dff", padding: 5, },
    transactionInfo: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'center'
    },
    addressRow: {
        flexDirection: 'column',
        justifyContent: 'space-between',
        marginLeft: 10,
    },
    transferAmountInfo: {

    }
});

