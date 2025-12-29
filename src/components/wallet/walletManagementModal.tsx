import React, { useEffect, useState } from 'react';
import { View, Image, Text, StyleSheet, Modal, TextInput, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Ionicons from 'react-native-vector-icons/Ionicons';
import WalletActionModal from './walletActionModal';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../types/navigation';
import { StackNavigationProp } from "@react-navigation/stack";
import { Provider, useDispatch, useSelector } from 'react-redux';
import { store, RootState, AppDispatch } from '../../store/store';
import { initializeWallets, refreshWalletHoldings, setActiveWallet } from '../../utils/wallet/walletSlice';
import * as Clipboard from 'expo-clipboard';
import { WalletInfo } from '../../types/wallet';
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import
import { showToast, showToastK } from '../../utils/toast';
import i18n from '../../../i18n';
import { useKeyboardHeight } from '../../utils/wallet/keyboardHeight';
type NavigationProp = StackNavigationProp<RootStackParamList, "MainTabs">;
// Wallet Management Modal Component
const WalletManagementModal: React.FC<{ visible: boolean, onClose: () => void; }> = ({ visible, onClose }) => {
    const navigation = useNavigation<NavigationProp>();
    const [searchVisible, setSearchVisible] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedWallet, setSelectedWallet] = useState<number | null>(null);
    const [actionModalVisible, setActionModalVisible] = useState(false);
    const dispatch = useDispatch<AppDispatch>();
    const { wallets, activeWallet, loading } = useSelector((state: RootState) => state.wallets);
    const tokens = useSelector((state: any) => state.tokens.list);
    const keyboardHeight = useKeyboardHeight();
    // useEffect(() => {
    //     dispatch(refreshWalletHoldings());
    // }, [activeWallet?.address, dispatch])
    const handleCreateWallet = () => {
        setActionModalVisible(false);
        onClose();
        setTimeout(() => {
            navigation.navigate("CreateWallet");
        }, 300); // 300ms is the same as Modal's closing animation
    }
    const getTotalValue = (wallet: WalletInfo) => {
        if (!wallet?.holdings || wallet.holdings.length === 0) return 0;
        return wallet.holdings.reduce((acc: number, token: { address: string; holding: number }) => {
            const priceOfToken = tokens.find((t: { address: string }) => t.address === token.address)?.price || 0;
            return acc + token.holding * priceOfToken;
        }, 0);
    }
    const onManage = () => {
        setActionModalVisible(false);
        onClose();
        setTimeout(() => {
            navigation.navigate("ManageWallet");
        }, 400);
    }


    const handleImportWallet = () => {
        setActionModalVisible(false);
        onClose();
        setTimeout(() => {
            navigation.navigate("ImportWallet");
        }, 400);

    };

    const toggleSearch = () => {
        setSearchVisible(!searchVisible);
        setSearchQuery(''); // Reset search query when closing search
    };

    const selectWallet = (walletId: number) => {
        setSelectedWallet(walletId);
    };

    const setMainWallet = (w: WalletInfo) => {
        dispatch(setActiveWallet(w.address));
        onClose();
    }

    const handleCopy = async (address: string) => {
        await Clipboard.setStringAsync(address);
        showToastK(`${address}`, keyboardHeight);
    };

    return (
        visible && (<Modal
            animationType="slide"
            transparent={true}
            presentationStyle="overFullScreen"
            visible={visible}
            onRequestClose={onClose}
        >
            <RootSiblingParent>
                <KeyboardAvoidingView
                    style={styles.modalContainer}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}

                >
                    <TouchableWithoutFeedback onPress={() => {
                        Keyboard.dismiss();
                        onClose();
                    }}>

                        <View style={styles.overlay}>

                            <View style={styles.modal}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.manageText} onPress={onManage}>{i18n.t("btn_title_manager")}</Text>
                                    <TouchableOpacity style={styles.circleButton} onPress={() => setActionModalVisible(true)}>
                                        <Image source={require('../../../assets/ic_add.png')} style={{ width: 20, height: 20 }} />
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={toggleSearch} style={styles.searchButton}>
                                        <Ionicons name="search" size={20} color="black" />
                                    </TouchableOpacity>
                                    <Text style={styles.walletListText}>{i18n.t("title_wallet_list")}</Text>
                                    <TouchableOpacity onPress={onClose} style={styles.closeButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                                        <Ionicons name="close" size={20} color="black" />
                                    </TouchableOpacity>
                                </View>

                                {/* Search Input Section */}
                                {searchVisible && (
                                    <View style={styles.searchInputContainer}>
                                        <Ionicons name="search" size={20} color="black" style={styles.searchIcon} />
                                        <TextInput
                                            style={styles.searchInput}
                                            placeholder={i18n.t("input_wallet_address_secect")}
                                            value={searchQuery}
                                            autoCapitalize="none"
                                            onChangeText={setSearchQuery}
                                            autoFocus={searchVisible} // Focus only when search is visible

                                        />
                                        <TouchableOpacity onPress={toggleSearch}>
                                            <Ionicons name="close" size={20} color="black" />
                                        </TouchableOpacity>
                                    </View>
                                )}

                                {/* Wallet List */}
                                <ScrollView style={styles.walletList} keyboardShouldPersistTaps="handled"
                                >
                                    {wallets
                                        .filter(wallet => wallet.address.toLowerCase().includes(searchQuery.toLowerCase()) || wallet.name.toLowerCase().includes(searchQuery.toLowerCase()))
                                        .map(wallet => (
                                            <TouchableOpacity key={wallet.index} onPress={() => setMainWallet(wallet)}>
                                                <View style={styles.walletRow}>
                                                    <View style={styles.walletInfo}>
                                                        <Text style={styles.walletName}>
                                                            {wallet.name}
                                                        </Text>
                                                        {wallet.isWatch && (
                                                            <Text style={styles.watchMark}>{i18n.t("title_observe_wallet")}</Text>
                                                        )}
                                                        {activeWallet?.address === wallet.address && (
                                                            <Image source={require('../../../assets/main_wallet.png')} style={styles.activeMark} />
                                                        )}
                                                    </View>
                                                    <View style={styles.walletAddressArea}>
                                                        <Text style={styles.walletAddress}>
                                                            {wallet.address.slice(0, 6) + '...' + wallet.address.slice(-4)}
                                                        </Text>

                                                        <TouchableOpacity onPress={() => handleCopy(wallet.address)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                                            <Image source={require('../../../assets/ic_copy_2.png')} style={styles.activeMark} />
                                                        </TouchableOpacity>
                                                    </View>

                                                    <Text style={styles.walletBalance}>
                                                        $ {getTotalValue(wallet).toFixed(4)}
                                                    </Text>

                                                </View>
                                            </TouchableOpacity>

                                        ))}
                                </ScrollView>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </KeyboardAvoidingView>
                <WalletActionModal
                    visible={actionModalVisible}
                    onClose={() => setActionModalVisible(false)}
                    onCreateWallet={handleCreateWallet}
                    onImportWallet={handleImportWallet}
                />
            </RootSiblingParent>
        </Modal>)
    );
};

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
        height: '50%',
    },
    scrollViewContent: {

    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'white',
        borderTopLeftRadius: 5,
        borderTopRightRadius: 5,
        paddingLeft: 5,
        paddingTop: 5,
        paddingBottom: 5,
    },
    manageText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#5aa7f0ff',
        marginLeft: 10,
    },
    circleButton: {
        borderRadius: 100,
    },
    searchButton: {
        padding: 10,
    },
    walletListText: {
        fontSize: 14,
        fontWeight: 'normal',
    },
    closeButton: {
        padding: 10,
    },
    searchInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        paddingLeft: 5,
        paddingRight: 5,
        borderRadius: 5,
        marginTop: 5,
        marginLeft: 10,
        marginRight: 10,
    },
    searchIcon: {
        marginRight: 10,
    },
    searchInput: {
        flex: 1,
        height: 40,
    },
    walletList: {
        marginTop: 20,
    },
    walletRow: {
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
        backgroundColor: 'black',
        marginLeft: 10,
        marginRight: 10,
        marginBottom: 10,
        borderRadius: 5,
    },
    walletInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    walletName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#e48430ff',
    },
    walletAddressArea: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        marginTop: 5,

    },
    walletAddress: {
        fontSize: 14,
        color: '#e48430ff',
        marginRight: 10,
    },
    walletBalance: {
        fontSize: 12,
        color: '#e48430ff',
        textAlign: 'right',
    },
    selectText: {
        color: 'blue',
        fontSize: 12,
    },
    activeMark: {
        width: 20,
        height: 20,
        tintColor: '#e48430ff'

    },
    watchMark: {
        borderWidth: 2,
        borderColor: '#e48430ff',
        padding: 2,
        color: '#e48430ff',
        borderRadius: 2,
        fontWeight: '800',
        marginLeft: 5,
        marginRight: 10,
    }
});

export default WalletManagementModal;
