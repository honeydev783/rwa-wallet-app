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
    FlatList
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSelector, useDispatch } from "react-redux";
import { Token } from "../../utils/wallet/tokenSlice";
import { RootStackParamList } from "../../types/navigation";
import { StackNavigationProp } from "@react-navigation/stack";
import AddTokenModal from "../../components/wallet/addTokenModal";
import * as Clipboard from 'expo-clipboard';
import { RootSiblingParent } from 'react-native-root-siblings'; // Add this import
import { showToast } from '../../utils/toast';
import axios from 'axios';
import type { RootState } from '../../store/store';
import { SafeAreaView } from 'react-native-safe-area-context';
import PrivateKeyModal from "../../components/wallet/privateKeyModal";
import MnemonicModal from "../../components/wallet/mnemonicModal";
import WatchWalletModal from "../../components/wallet/watchWalletModal";
import i18n from "../../i18n";
type ImportScreenProp = StackNavigationProp<RootStackParamList, "ImportWallet">;

const ImportWalletScreen: React.FC = () => {
    const navigation = useNavigation<ImportScreenProp>();
    const [privateVisible, setPrivateModalVisible] = useState(false);
    const [mnemonicVisible, setMnemonicModalVisible] = useState(false);
    const [watchVisible, setWatchVisible] = useState(false);
    const handleWatchModal = () => {
        setWatchVisible(false);
        navigation.navigate("MainTabs", {screen: "Wallet"});
    }
    const handlePrivateKeyModal = () => {
        setPrivateModalVisible(false);
        navigation.navigate("MainTabs", {screen: "Wallet"});
    }
    const handleMnemonicModal = () => {
        setMnemonicModalVisible(false);
        navigation.navigate("MainTabs", {screen: "Wallet"});
    }
    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                    <Ionicons name="chevron-back" size={20} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerText}>{i18n.t("title_import_way")}</Text>

            </View>
            <View style={styles.content}>
                <View style={styles.section}>
                    <TouchableOpacity style={styles.optionRow} onPress={()=> setPrivateModalVisible(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <View style={styles.left}>
                                <Image source={require('../../../assets/ic_private_key_way.png')} style={styles.typeIcon} />
                                <Text style={styles.optionText}>{i18n.t("item_title_private_key_import")}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#666" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.optionRow} onPress={()=> setMnemonicModalVisible(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <View style={styles.left}>
                            <Image source={require('../../../assets/ic_mnemonic_way.png')} style={styles.typeIcon} />
                            <Text style={styles.optionText} >{i18n.t("item_title_mnemonic_import")}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#666" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.optionRow} onPress={()=> setWatchVisible(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <View style={styles.left}>
                            <Image source={require('../../../assets/ic_obs_wallet.png')} style={styles.typeIcon} />
                            <Text style={styles.optionText}>{i18n.t("item_title_import_observe_wallet")}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#666" />
                    </TouchableOpacity>
                </View>
            </View>
            <PrivateKeyModal visible={privateVisible} onClose={setPrivateModalVisible} handlePrivateKeyModal = {handlePrivateKeyModal} />
            <MnemonicModal visible={mnemonicVisible} onClose={setMnemonicModalVisible} handleMnemonicModal = {handleMnemonicModal} />
            <WatchWalletModal visible={watchVisible} onClose={setWatchVisible} handleWatchModal = {handleWatchModal} />
        </SafeAreaView>
    );
}   

export default ImportWalletScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(52, 179, 190, 1)',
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
        backgroundColor: '#f9f9f9f6',
    },
    section: {
        marginTop: 10,
        marginBottom: 10,
    },
    optionRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#f0ededff",
        paddingHorizontal: 10,
        backgroundColor: 'white',
    },
    optionText: {
        fontSize: 14,
        color: "#333",
    },
    left: {
        flexDirection: "row",
    },
    typeIcon: {
        width: 20,
        height: 20,
        marginRight: 8,
    }
});