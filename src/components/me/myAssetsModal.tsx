import React, { useEffect, useMemo, useState, useRef } from 'react';
import { View, Image, Text, StyleSheet, Modal, TextInput, Animated, Easing, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import i18n from '../../i18n';
import { useSelector, useDispatch } from "react-redux";
import { RootState } from '../../store/store';
import { WalletInfo } from '../../types/wallet';
import { Token } from '../../utils/wallet/tokenSlice';
import { HeaderRefresh } from '../wallet/headerRefresh';
import { AppDispatch } from '../../store/store';
import { initializeWallets, refreshPortfolioData, refreshWalletHoldings, setActiveWallet, updateActiveWalletFully } from '../../utils/wallet/walletSlice';
import RefreshIcon from './refreshIcon';


const MyAssetsModal: React.FC<{ visible: boolean, onClose: (visible: boolean) => void; }> = ({ visible, onClose }) => {
    const total_amount = 0.0;
    const [searchQuery, setSearchQuery] = useState("");
    const dispatch = useDispatch<AppDispatch>();
    const walletList = useSelector(
        (state: RootState) => state.wallets.wallets);
    const tokens = useSelector((state: any) => state.tokens.list);

    const getWalletValue = (wallet: WalletInfo) => {
        if (!wallet?.holdings?.length) return 0;

        return wallet.holdings.reduce((acc, holding) => {
            const token = tokens.find((t: Token) => t.address === holding.address);
            const price = token?.price || 0;
            return acc + holding.holding * price;
        }, 0);
    };

    const totalPortfolioValue = useMemo(() => {
        return walletList
            .filter(wallet => !wallet.isWatch) // exclude watch wallets
            .reduce((acc, wallet) => acc + getWalletValue(wallet), 0);
    }, [walletList, tokens]);
    const handleRefresh = async () => {
        await dispatch(refreshPortfolioData());
    };
    return (
        <Modal visible={visible} onRequestClose={() => onClose(false)} animationType='slide'>
            <View style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={() => onClose(false)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Ionicons name="chevron-back" size={20} color="white" />
                    </TouchableOpacity>
                    <Text style={styles.headerText}>{i18n.t("item_title_assets_total")}</Text>
                    <TouchableOpacity onPress={handleRefresh}>
                        {/* <Image source={require('../../../assets/ic_refresh_z.png')}
                            style={{
                                width: 20,
                                height: 20,
                                tintColor: 'white',
                            }}
                        /> */}
                        <RefreshIcon />
                    </TouchableOpacity>
                </View>
                <View style={styles.content}>
                    <View style={styles.totalAmountSection}>
                        <Text style={styles.myAssetsText}>
                            {i18n.t("item_title_my_assets")}($)
                        </Text>
                        <Text style={styles.assetsNumberText}>
                            {totalPortfolioValue.toFixed(4).toString()}
                        </Text>
                    </View>
                    <View style={styles.searchSection}>
                        <Ionicons name="search" size={18} color="#888" style={{ marginRight: 8 }} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder={i18n.t("edit_hint_search")}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            autoCapitalize="none"
                            placeholderTextColor="#999"
                        />
                    </View>
                    <ScrollView style={styles.walletList}>
                        {walletList
                            .filter((w: any) => !w.isWatch)
                            .map((wallet, index) => {
                                // Filter wallet's holdings by token symbol
                                const filteredHoldings = wallet.holdings?.filter((holding: any) => {
                                    const token = tokens.find((t: { address: string }) => t.address === holding.address);
                                    if (!token) return false;
                                    return token.symbol.toLowerCase().includes(searchQuery.toLowerCase());
                                }) || [];

                                return (
                                    <View style={styles.walletAssets} key={index}>
                                        <Text>
                                            {wallet.name} ({wallet.address.slice(0, 6) + '...' + wallet.address.slice(-4)})
                                        </Text>

                                        {filteredHoldings.length > 0 ? (
                                            filteredHoldings.map((holding: any, i: number) => {
                                                const token = tokens.find((t: { address: string }) => t.address === holding.address);
                                                if (!token) return null;
                                                return (
                                                    <View style={styles.tokenRow} key={i}>
                                                        <View style={styles.tokenInfo}>
                                                            <Image
                                                                style={styles.tokenIcon}
                                                                source={{ uri: token.logoURL }}
                                                            />
                                                            <View style={styles.tokenDetails}>
                                                                <View style={styles.addressRow}>
                                                                    <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                                                                </View>
                                                            </View>
                                                        </View>
                                                        <View style={styles.tokenAmount}>
                                                            <Text style={styles.amount}>{(holding.holding || 0).toFixed(4)}</Text>
                                                            <Text style={styles.tokenValue}>
                                                                ${((holding.holding || 0) * (token.price || 0)).toFixed(4)}
                                                            </Text>
                                                        </View>
                                                    </View>
                                                );
                                            })
                                        ) : (
                                            <Text style={{ color: '#999', marginTop: 8 }}>{i18n.t("edit_hint_no_token_found")}</Text>
                                        )}
                                    </View>
                                );
                            })}
                    </ScrollView>

                </View>
            </View>
        </Modal>
    )
}

export default MyAssetsModal;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: 'rgba(52, 179, 190, 1)',
        marginTop: 55,
    },
    backButton: {
        marginRight: 0,
    },
    headerText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: 'white',
    },
    content: {
        flex: 1,
        backgroundColor: "#f7f0f0ed",
        paddingTop: 20,
        paddingHorizontal: 15,
        paddingBottom: 8,
    },
    totalAmountSection: {
        borderRadius: 5,
        padding: 25,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(52, 179, 190, 1)',
    },
    myAssetsText: {
        color: 'white',
        fontWeight: '600',

    },
    assetsNumberText: {
        marginTop: 5,
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
    },
    searchSection: {
        marginTop: 10,
        borderRadius: 8,
        backgroundColor: 'white',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 20,
    },
    searchInput: {
        fontSize: 16,
        width: '100%'
    },
    walletList: {
        marginTop: 15,
    },
    walletAssets: {
        flexDirection: 'column',
        borderRadius: 10,
        backgroundColor: 'white',
        padding: 10,
        marginBottom: 10
    },
    tokenRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderRadius: 5,
        borderBottomWidth: 0.5,
        borderBottomColor: 'grey',
        padding: 10,
        backgroundColor: "#fff"

    },
    tokenInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    tokenIcon: {
        width: 30,
        height: 30,
        borderRadius: 20,
    },
    tokenDetails: {
        marginLeft: 10,
    },
    tokenSymbol: {
        fontSize: 14,
        fontWeight: 'normal',
    },
    tokenContract: {
        fontSize: 10,
        color: 'gray',
    },
    tokenPrice: {
        fontSize: 12,
        color: 'gray',
    },
    tokenAmount: {
        alignItems: 'flex-end',
    },
    amount: {
        fontSize: 14,
        fontWeight: 'normal',
    },
    tokenValue: {
        fontSize: 10,
        color: 'gray',
    },
    addressRow: {
        flexDirection: "row",
        alignItems: "center",
    },
});