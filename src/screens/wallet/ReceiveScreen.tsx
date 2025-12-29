import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image } from "react-native";
import * as Clipboard from "expo-clipboard";
import { SafeAreaView } from 'react-native-safe-area-context';
import { RootSiblingParent } from 'react-native-root-siblings';
import { showToast } from '../../utils/toast';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import QRCode from 'react-native-qrcode-svg';
import { Provider, useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../../store/store';
import i18n from "../../i18n";

const ReceiveScreen: React.FC = () => {
    const navigation = useNavigation();
    const activeWallet = useSelector((state: RootState) => state.wallets.activeWallet);

    const handleCopy = async () => {
        await Clipboard.setStringAsync(activeWallet?.address || "");
        showToast(`${i18n.t("message_receipt_address_copied")}`);
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <RootSiblingParent>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                        <Ionicons name="chevron-back" size={20} color="white" />
                    </TouchableOpacity>
                    <Text style={styles.headerText}>{i18n.t("title_receive")}</Text>
                </View>
                <View style={styles.content}>
                    <View style={styles.mainSection}>
                        <View style={styles.warning}>
                            <Image source={require('../../../assets/ic_warn.png')} style={styles.warnIcon} />
                            <Text style={styles.waringText} numberOfLines={2} ellipsizeMode="tail">{i18n.t("statement_collection_1")}</Text>
                        </View>
                        <View style={styles.qrcode}>
                            <QRCode
                                value={activeWallet?.address || 'loading...'}
                                size={180}
                                backgroundColor="white"
                                color="black"
                            />
                        </View>
                        <View style={styles.plainSection}>
                            <Text style={styles.title}>{i18n.t("title_receipt_address")}</Text>
                            <Text style={styles.address}>{activeWallet?.address}</Text>
                        </View>
                        <View style={styles.copyRow} onTouchEnd={handleCopy}>
                            <Image source={require("../../../assets/ic_copy.png")} style={styles.copyIcon} />
                            <Text>{i18n.t("title_copy")}</Text>
                        </View>
                    </View>
                </View>
            </RootSiblingParent>
        </SafeAreaView>
    );

}
export default ReceiveScreen;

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
        paddingVertical: 12,
        backgroundColor: 'rgba(52, 179, 190, 1)',
        height: 50,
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
        backgroundColor: '#343333ef',
    },
    mainSection: {
        marginTop: 15,
        marginHorizontal: 15,
        backgroundColor: 'white',
        borderRadius: 5,
    },
    warning: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: "center",
        marginTop: 20,
        marginBottom: 30,
        marginHorizontal: 15,
        paddingVertical: 8,
        paddingHorizontal: 10,
        backgroundColor: '#f4151532',
    },
    warnIcon: {
        marginLeft: 10,
        width: 25,
        height: 25,
        tintColor: '#f41515f6'
    },
    waringText: {
        flex: 1,
        flexShrink: 1,
        paddingLeft: 5,
        color: '#f41515d8',
        fontSize: 12,
    },
    qrcode: {
        alignItems: 'center',
    },
    plainSection: {
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 50,
        marginBottom: 30,
        marginHorizontal: 15,
        paddingVertical: 15,
        paddingHorizontal: 5,
        borderRadius: 5,
        backgroundColor: '#b1adae73',
    },
    title: {
        fontSize: 12,
        textAlign: 'center',
        paddingBottom: 12,
    },
    address: {
        fontSize: 12,
        textAlign: 'center',
        paddingHorizontal: 15,
    },
    copyRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 30,
    },
    copyIcon: {
        width: 20,
        height: 20,
        marginHorizontal: 10,
    }

});
