import React, { useState } from "react"
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Image,
    Modal,
    FlatList,
    ActivityIndicator,
    Linking
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSelector, useDispatch } from "react-redux";
import * as Clipboard from "expo-clipboard";
import i18n from "../../i18n";
import QRCode from 'react-native-qrcode-svg';
import { showToast } from "../../utils/toast";
import { RootSiblingParent } from "react-native-root-siblings";
type Transaction = {
    id: string;
    from: string;
    to: string;
    type: string;
    amount: string;
    date: string;
    gasFee: string;       // new
    blockNumber: string;  // new
};

const TransactionDetailModal: React.FC<{ visible: boolean; onClose: (visible: boolean) => void; tx: Transaction; symbol: string }> = ({ visible, onClose, tx, symbol }) => {
    const tokens = useSelector((state: any) => state.tokens.list);
    return (
        <Modal visible={visible} animationType="slide" onRequestClose={() => onClose(false)}>
            <RootSiblingParent>
                <View style={styles.container}>
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.backButton} onPress={() => onClose(false)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                            <Ionicons name="chevron-back" size={20} color="white" />
                        </TouchableOpacity>
                        <Text style={styles.headerText}>{i18n.t("title_transaction_detail")}</Text>

                    </View>
                    <View style={styles.content}>

                        <View style={styles.infoSection}>
                            <Image source={require("../../../assets/ic_success.png")} style={styles.successMark} />
                            <Text style={styles.successText}>{i18n.t("title_success")}</Text>
                            <Text style={styles.transactionText}>{tx?.type === 'In' ? '+' : '-'} {(Number(tx?.amount)).toLocaleString(undefined, {
                                minimumFractionDigits: 3,
                                maximumFractionDigits: 3,
                            })}{' '} {symbol}</Text>
                            <Text style={styles.labelText}>{i18n.t("transaction_detail_send")}</Text>
                            <TouchableOpacity style={{ flexDirection: 'row' }} onPress={async () => {
                                await Clipboard.setStringAsync(tx?.from);
                                showToast(tx?.from);
                            }}>
                                <Text>{tx?.from.slice(0, 10) + '...' + tx?.from.slice(-8)}</Text>
                                <Image source={require("../../../assets/ic_copy.png")} style={styles.copyIcon} />
                            </TouchableOpacity>

                            <Text style={styles.labelText}>{i18n.t("transaction_detail_receive")}</Text>
                            <TouchableOpacity style={{ flexDirection: 'row' }} onPress={async () => {
                                await Clipboard.setStringAsync(tx?.to);
                                showToast(tx?.to);
                            }}>
                                <Text>{tx?.to.slice(0, 10) + '...' + tx?.to.slice(-8)}</Text>
                                <Image source={require("../../../assets/ic_copy.png")} style={styles.copyIcon} />
                            </TouchableOpacity>

                            <Text style={styles.labelText}>{i18n.t("transaction_detail_gas")}</Text>
                            <TouchableOpacity style={{ flexDirection: 'row' }} >
                                <Text>{tx?.gasFee}BNB (≈ ${(Number(tx?.gasFee) * tokens.find((t: { symbol: string }) => t.symbol == 'BNB').price).toFixed(6)})</Text>
                            </TouchableOpacity>
                            <View style={styles.detailInfo}>
                                <View style={styles.infoItem}>
                                    <Text style={styles.labelText}>{i18n.t("transaction_detail_hash")}</Text>
                                    <TouchableOpacity style={{ flexDirection: 'row' }} onPress={async () => {
                                        await Clipboard.setStringAsync(tx?.id);
                                        showToast(tx?.id);
                                    }}>
                                        <Text>{tx?.id.slice(0, 8) + '...' + tx?.id.slice(-8)}</Text>
                                        <Image source={require("../../../assets/ic_copy.png")} style={styles.copyIcon} />
                                    </TouchableOpacity>

                                    <Text style={styles.labelText}>{i18n.t("transaction_detail_block")}</Text>
                                    <TouchableOpacity style={{ flexDirection: 'row' }} onPress={async () => {
                                        await Clipboard.setStringAsync(tx?.blockNumber);
                                        showToast(tx?.blockNumber);
                                    }}>
                                        <Text>{tx?.blockNumber}</Text>
                                        <Image source={require("../../../assets/ic_copy.png")} style={styles.copyIcon} />
                                    </TouchableOpacity>

                                    <Text style={styles.labelText}>{i18n.t("transaction_detail_time")}</Text>
                                    <TouchableOpacity style={{ flexDirection: 'row' }}>
                                        <Text>{tx?.date}</Text>
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.qrSection} >
                                    <QRCode value={`https://bscscan.com/tx/${tx?.id}`} size={70} />
                                    <TouchableOpacity onPress={async () => {
                                        await Clipboard.setStringAsync(`https://bscscan.com/tx/${tx?.id}`);
                                        showToast(`https://bscscan.com/tx/${tx?.id}`);
                                    }} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20 }}>
                                        <Text>
                                            {i18n.t("transaction_detail_link")}
                                        </Text>
                                        <Image source={require("../../../assets/ic_copy.png")} style={styles.copyIcon} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                        <View style={styles.querySection}>
                            <Text style={{ textAlign: 'center' }}>
                                {i18n.t("transaction_detail_query")}
                            </Text>
                            <View style={styles.scanItems}>
                                <TouchableOpacity style={styles.colFlex} onPress={async () => {
                                    const url = `https://bscscan.com/tx/${tx?.id}`;
                                    const supported = await Linking.canOpenURL(url);
                                    if (supported) {
                                        await Linking.openURL(url);
                                    } else {
                                    }
                                }}>
                                    <Image source={require('../../../assets/ic_bscscan.png')} style={{ width: 50, height: 50 }} />
                                    <Text>bscscan</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.colFlex} onPress={async () => {
                                    const url = `https://www.oklink.com/bsc/tx/${tx?.id}`;
                                    const supported = await Linking.canOpenURL(url);
                                    if (supported) {
                                        await Linking.openURL(url);
                                    } else {
                                    }
                                }}>
                                    <Image source={require('../../../assets/ic_oklink.png')} style={{ width: 50, height: 50 }} />
                                    <Text>OKLink</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>

                </View>
            </RootSiblingParent>
        </Modal>
    );
}
export default TransactionDetailModal;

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
        backgroundColor: '#d9d6d6ff',

    },
    transactionText: {
        textAlign: 'center',
        fontSize: 18,
        fontWeight: '400',
        marginTop: 15,
    },
    successText: {
        textAlign: 'center',
        color: 'green',
        fontWeight: '500',
        marginTop: 10,
    },
    successMark: {
        width: 40,
        height: 40,
        position: 'absolute',
        top: -15,
        alignSelf: 'center',
        zIndex: 10,

    },
    infoSection: {
        flexDirection: 'column',
        paddingTop: 25,
        marginHorizontal: 10,
        borderRadius: 10,
        backgroundColor: '#fff',
        padding: 15,
        marginTop: 30,
        position: 'relative',
    },
    transaction_detail_send: {

    },
    copyIcon: {
        width: 20,
        height: 20,
        marginLeft: 10,
    },
    detailInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderTopColor: '#d3ceceff',
        borderTopWidth: 0.2,
        marginTop: 30,
    },
    infoItem: {
        flexDirection: 'column',
        justifyContent: 'flex-start',
    },
    labelText: {
        fontSize: 13,
        marginTop: 30,
    },
    qrSection: {
        flexDirection: 'column',
        justifyContent: 'flex-start',
        marginTop: 60,

    },
    querySection: {
        marginTop: 20,
        flexDirection: 'column',
        paddingHorizontal: 50,
    },
    scanItems: {
        marginTop: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    colFlex: {
        flexDirection: 'column',
        justifyContent: 'center'
    },

});