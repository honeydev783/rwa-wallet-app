import React, { useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    StyleSheet,
    Modal,
    Alert,
    Platform,
} from "react-native";
import { WebView } from "react-native-webview";
import ShouldStartLoadRequest from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { Linking } from "react-native"; // For opening external browser
import i18n from "../../i18n";
import { useLanguage } from "../../contexts/LanguageProvider";

const DownloadModal: React.FC<{ visible: boolean; onClose: (visible: boolean) => void }> =
    ({ visible, onClose }) => {
        const { language } = useLanguage();
        const [loading, setLoading] = useState(true);

        // Intercept navigation requests to detect APK downloads
        const handleShouldStartLoad = (request: { url: string }) => {
            const { url } = request;
            // Detect APK download by URL pattern (adjust regex if your API uses different params)
            const isApkDownload = /\.(apk)(\?.*)?$/.test(url) || url.includes('/download/?type=1'); // Matches .apk or your specific endpoint

            if (isApkDownload) {

                // Open in external browser (Safari on iOS)
                Linking.openURL(url)
                    .then(() => {

                        setTimeout(() => {
                        }, 1500);
                    })
                    .catch((error) => {

                    });

                // Prevent loading in WebView
                return false;
            }
            return true;
        };

        // Handle WebView load events
        const onLoadStart = () => {
            setLoading(true);
        };

        const onLoadEnd = () => {
            setLoading(false);
        };

        return (
            <Modal
                visible={visible}
                animationType="slide"
                onRequestClose={() => onClose(false)}
            >
                <View style={styles.container}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity
                            style={styles.backButton}
                            onPress={() => onClose(false)}
                            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                        >
                            <Ionicons name="chevron-back" size={20} color="white" />
                        </TouchableOpacity>
                        <Text style={styles.headerText}>{i18n.t("title_app_update")}</Text>
                    </View>

                    {/* WebView container */}
                    <View style={styles.content}>
                        {loading && (
                            <View style={styles.loadingOverlay}>
                                <ActivityIndicator size="large" color="#00bcd4" />
                                <Text style={styles.loadingText}>{i18n.t("message_klondike_loading")}</Text>
                            </View>
                        )}

                        <WebView
                            source={{ uri: "https://api2.peoplerwa.io/download/index.html?type=1" }}
                            onShouldStartLoadWithRequest={handleShouldStartLoad} // Updated handler
                            onLoadEnd={onLoadEnd}
                            javaScriptEnabled={true}
                            domStorageEnabled={true}
                            startInLoadingState={false}
                            style={styles.webView}
                            // Additional props for better UX
                            scalesPageToFit={true}
                            mediaPlaybackRequiresUserAction={true}
                        />
                    </View>
                </View>
            </Modal>
        );
    };

export default DownloadModal;

// Styles remain the same, but add these for the message overlay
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
        paddingVertical: 15,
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
        backgroundColor: "white",
    },
    webView: {
        flex: 1,
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(255,255,255,0.9)",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 14,
        color: "#333",
    },
    messageOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(255,255,255,0.9)",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 2, // Above loading
    },
    messageText: {
        marginTop: 10,
        fontSize: 14,
        color: "#333",
        textAlign: "center",
        paddingHorizontal: 20,
    },
});