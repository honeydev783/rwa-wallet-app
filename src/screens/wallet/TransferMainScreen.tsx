import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ActivityIndicator, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from "@react-navigation/stack";
import axios from 'axios';
import { useSelector } from "react-redux";
import { ethers, Wallet } from "ethers";
import type { RootStackParamList } from "../../types/navigation";
import type { RootState } from "../../store/store";
import i18n from '../../i18n';
import * as Clipboard from "expo-clipboard";
import { RootSiblingParent } from "react-native-root-siblings";
import { showToast } from "../../utils/toast";
import TransactionDetailModal from '../../components/wallet/transactionDetailModal';
import AsyncStorage from '@react-native-async-storage/async-storage';

type TransferProp = StackNavigationProp<RootStackParamList, "Transfer">;


type Transaction = {
    id: string,
    from: string,
    to: string,
    type: string,
    date: string,
}
const TransferMainScreen: React.FC = () => {
    const navigation = useNavigation<TransferProp>();
    const [history, setHistory] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(false);
    const activeWallet = useSelector((state: RootState) => state.wallets.activeWallet);
    const [detailModalVisible, setDetailModalVisible] = useState(false);
    const [detailTransaction, setDetailTransaction] = useState<Transaction>();
    const tokens = useSelector((state: any) => state.tokens.list);
    const HISTORY_KEY = `txHistory_${activeWallet?.address.toLowerCase()}`;

    const mergeAndSaveHistory = async (newTxs: Transaction[]) => {
        setHistory((prev) => {
            const merged = [
                ...prev,
                ...newTxs.filter((tx) => !prev.some((existing) => existing.id === tx.id)),
            ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

            AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(merged));
            return merged;
        });
    };
    const fetchStandardTxs = async () => {
        const WALLET = activeWallet?.address;
        const url = `https://ios.peoplerwa.io/api/transactions/bnb?wallet=${activeWallet?.address}&page=1`;

        try {
            const res = await axios.get(url, { timeout: 15000 });
            if (res.data.code === 0) {
                const txs = res.data.data
                    .filter((tx: any) => tx.from?.toLowerCase() === WALLET?.toLowerCase() && tx.functionName.includes("transfer("))
                    .map((tx: any) => ({
                        id: tx.hash,
                        from: tx.from.toLowerCase(),
                        to: tx.to.toLowerCase(),
                        type: 'Out',
                        date: new Date(Number(tx.timeStamp) * 1000)
                            .toISOString()
                            .replace('T', ' ')
                            .split('.')[0],
                    }));
                await mergeAndSaveHistory(txs);
            }
        } catch (err) {
        }
    };

    const fetchTokenTxs = async (token: string) => {
        const url = `https://ios.peoplerwa.io/api/transactions/tokens?wallet=${activeWallet?.address.toLowerCase()}&contractaddress=${token}&page=1`;

        try {
            const res = await axios.get(url, { timeout: 20000 });
            const data = res.data;
            if (!data || data.code !== 0 || !Array.isArray(data.data)) {
                return;
            }

            const txs = data.data
                .filter((tx: any) => {
                    tx.from.toLowerCase() === activeWallet?.address.toLowerCase()
                })
                .map((tx: any) => {
                    const date = new Date(Number(tx.timeStamp) * 1000);
                    const formattedDate = date.toISOString().replace('T', ' ').split('.')[0];

                    return {
                        id: tx.hash,
                        from: tx.from?.toLowerCase(),
                        to: tx.to?.toLowerCase(),
                        type:
                            tx.to?.toLowerCase() === activeWallet?.address?.toLowerCase()
                                ? 'In'
                                : tx.from?.toLowerCase() === activeWallet?.address?.toLowerCase()
                                    ? 'Out'
                                    : '',
                        date: formattedDate,
                    };
                });
            if (txs.length > 0) {
                await mergeAndSaveHistory(txs);
            } else {
            }
        } catch (err) {
        }
    };
    const fetchAllTokenTxs = async () => {
        const promises = tokens.map((token: any) => fetchTokenTxs(token.address.toLowerCase()));
        await Promise.allSettled(promises);
    };
    const fetchAll = async () => {
        let hasLocalData = false;

        try {
            const saved = await AsyncStorage.getItem(HISTORY_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed.length > 0) {
                    setHistory(parsed);
                    hasLocalData = true;
                }
            }

            if (!hasLocalData) setLoading(true);

            await fetchStandardTxs();
            await fetchAllTokenTxs();
        } catch (err) {

        } finally {
            if (!hasLocalData) setLoading(false);
        }
    };


    useEffect(() => {
        fetchAll();
    }, []);

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity style={styles.transactionItem} key={item.id} onPress={() => {
            navigation.navigate('DirectTransfer', { address: item.to })
        }}>
            <View style={styles.transactionInfo}>
                <View style={styles.addressRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={styles.addressText}>{item.type == "In" ? item.from.slice(0, 6) + '...' + item.from.slice(-7) : item.to.slice(0, 6) + '...' + item.to.slice(-7)}</Text>

                    </View>
                    <Text style={styles.txDate}>{item.date}</Text>
                </View>
            </View>

        </TouchableOpacity>
    );

    return (

        <SafeAreaView style={styles.safeArea} edges={['top']}
        >
            <RootSiblingParent>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() =>
                        navigation.goBack()
                    } style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Ionicons name="chevron-back" size={20} color="white" />
                    </TouchableOpacity>
                    <Text style={styles.headerText}>{i18n.t("title_transaction")}</Text>
                </View>

                <View style={styles.content}>
                    <View style={styles.actionRow}>
                        <TouchableOpacity
                            style={styles.actionRowItem}
                            onPress={() => navigation.navigate('DirectTransfer', { address: "" })}
                        >
                            <View style={styles.mark}>
                                <Image source={require('../../../assets/ic_swap_white.png')} style={{
                                    width: 20,
                                    height: 20,
                                    tintColor: 'white',
                                }} />
                            </View>
                            <Text style={styles.actionText}>{i18n.t("title_direct_transfer")}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionRowItem}
                            onPress={() => navigation.navigate('Scancode')}
                        >
                            <View style={styles.mark}>
                                <Image source={require('../../../assets/ic_scan_white.png')} style={{
                                    width: 20,
                                    height: 20,
                                    tintColor: 'white'
                                }} />
                            </View>
                            <Text style={styles.actionText}>{i18n.t("title_scan_transfer")}</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.historySection}>
                        <View style={styles.title}>
                            <Text style={styles.titleText}>{i18n.t("title_transfer_history")}</Text>
                        </View>

                        {loading ? (
                            <ActivityIndicator size="large" color="#00bcd4" style={{ marginTop: 50 }} />
                        ) : history.length > 0 ? (
                            <FlatList
                                data={history}
                                renderItem={renderItem}
                                keyExtractor={(item, index) => `${item.id}-${index}`}
                                contentContainerStyle={{ paddingBottom: 20 }}
                            />
                        ) : (
                            <View style={styles.emptyContainer}>
                                <Image
                                    source={require("../../../assets/ic_empty.png")}
                                    style={styles.emptyImage}
                                />
                                <Text style={styles.emptyText}>{i18n.t("message_transfer_history_empty")}</Text>
                                <TouchableOpacity
                                    style={styles.refreshButton}
                                    onPress={fetchAll}
                                >
                                    <Text style={styles.refreshText}>{i18n.t("btn_title_refresh")}</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </RootSiblingParent>
        </SafeAreaView>
    );
};

export default TransferMainScreen;

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    backButton: {
        position: 'absolute',
        left: 8,
    },
    headerText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'white',
        textAlign: 'center',
    },
    content: {
        flex: 1,
        backgroundColor: '#ede8e8ef',
    },
    actionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 15,
    },
    actionRowItem: {
        backgroundColor: '#fff',
        padding: 10,
        width: "45%",
        height: 80,
        borderRadius: 8,
        alignItems: 'center',
    },
    mark: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(52, 179, 190, 1)',
        width: 35,
        height: 35,
        borderRadius: 5,
        marginBottom: 10,
    },
    actionText: {
        fontSize: 12,
    },
    historySection: {
        flex: 1,
        marginHorizontal: 15,
        backgroundColor: 'white',
        marginBottom: 30,
        borderRadius: 5,
    },
    title: {
        padding: 15,
    },
    titleText: {
        fontSize: 14,
    },
    txItem: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    refreshButton: {
        backgroundColor: "rgba(27, 184, 202, 1)",
        marginTop: 15,
        borderRadius: 5,
        paddingVertical: 12,
        paddingHorizontal: 20,
    },
    refreshText: {
        color: "white",
        fontWeight: "600",
    },
    txDetail: {
        fontSize: 11,
        color: '#555',
        marginTop: 2,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: "flex-start",
        alignItems: "center",
        marginTop: 50,
    },
    emptyImage: {
        width: 150,
        height: 150,
        opacity: 0.7,
    },
    emptyText: {
        marginTop: 10,
        fontSize: 14,
        color: "#000",
    },
    transactionItem: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 5,
        borderBottomWidth: 1,
        borderBottomColor: "#eee",
        alignItems: 'center',
        paddingHorizontal: 10,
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
        fontSize: 14,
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
