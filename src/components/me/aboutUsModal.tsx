import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Modal,
  ImageBackground,
  TouchableWithoutFeedback,
  SafeAreaView,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import i18n from "../../i18n";
import { useLanguage } from "../../contexts/LanguageProvider";
import DownloadModal from "./downLoadModal";

const AboutUsModal: React.FC<{ visible: boolean; onClose: (visible: boolean) => void }> = ({
  visible,
  onClose,
}) => {
  const { height, width } = useWindowDimensions();
  const isTablet = width >= 768;

  const { language } = useLanguage();
  const [visibleDownloadModal, setVisibleDownloadModal] = useState(false);
  const [visibleLogs, setVisibleLogs] = useState(false);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => onClose(false)}>
      <SafeAreaView style={styles.safe}>
        <ImageBackground
          source={require("../../../assets/ic_about_us_bk.webp")}
          style={styles.container}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scrollContainer,
              { paddingHorizontal: isTablet ? 40 : 15 },
            ]}
            bounces={false}
          >
            {/* HEADER */}
            <TouchableOpacity style={styles.header} onPress={() => onClose(false)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
              <Ionicons name="chevron-back" size={22} color="#000" />
              <Text style={styles.backText}>{i18n.t("btn_back")}</Text>
            </TouchableOpacity>
            <View style={{ flex: 1, alignItems: "center" }}>
              {/* VERSION SECTION */}
              <View style={styles.versionRow}>
                <Text style={styles.chainText}>{i18n.t("text_coined_title")}</Text>

                <Image
                  source={require("../../../assets/ic_logo_new.png")}
                  style={[styles.newLogoIcon, { width: isTablet ? 90 : 60, height: isTablet ? 90 : 60 }]}
                />

                <Text style={styles.publishVersion}>
                  {i18n.t("version_info", { s: "1.0.0.beta.02" })}
                </Text>
              </View>

              {/* VERSION BOX */}
              <View style={[styles.latestVersion, { padding: isTablet ? 20 : 10 }]}>
                <TouchableOpacity
                  style={styles.newVersionRow}
                  onPress={() => setVisibleDownloadModal(true)}
                  hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                >
                  <Text style={styles.rowLabel}>{i18n.t("title_version_update")}</Text>
                  <View style={styles.rowFlex}>
                    {/* <Text>{i18n.t("new_version_info", { s: "1.01" })}</Text>
                    <View style={styles.circleMark}></View> */}
                    <Ionicons name="chevron-forward" size={20} />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity style={styles.newVersionRow} onPress={() => setVisibleLogs(true)} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                  <Text style={styles.rowLabel}>{i18n.t("title_update_log")}</Text>
                  <Ionicons name="chevron-forward" size={20} />
                </TouchableOpacity>
              </View>

              {/* IMAGE */}
              <View style={styles.imageRow}>
                <Image
                  source={require("../../../assets/ic_about_us_collaborate.webp")}
                  resizeMode="contain"
                  style={[
                    styles.bottomImage,
                    {
                      height: isTablet ? 450 : 280,
                      maxWidth: 600,
                    },
                  ]}
                />
              </View>
            </View>
          </ScrollView>
        </ImageBackground>
      </SafeAreaView>

      {/* DOWNLOAD MODAL */}
      <DownloadModal visible={visibleDownloadModal} onClose={setVisibleDownloadModal} />

      {/* LOGS MODAL */}
      <Modal transparent visible={visibleLogs} animationType="fade">
        <TouchableWithoutFeedback onPress={() => setVisibleLogs(false)}>
          <View style={styles.overlay}>
            <View style={[styles.alertBox, { maxWidth: isTablet ? 500 : "90%" }]}>
              <Text style={styles.alertTitle}>{i18n.t("title_version_upgrade")}</Text>

              <Text style={styles.versionText}>1.0.1</Text>

              <Text style={styles.alertMessage}>1. Add new network nodes</Text>
              <Text style={styles.alertMessage}>
                2. Fix the issue where some token exchange records cannot be retrieved
              </Text>
              <Text style={styles.alertMessage}>3. Modify some known bugs</Text>

              <View style={styles.buttonRow}>
                <TouchableOpacity style={styles.okButton} onPress={() => setVisibleLogs(false)}>
                  <Text style={styles.okText}>{i18n.t("btn_title_close")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </Modal>
  );
};

export default AboutUsModal;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#000" },

  container: {
    flex: 1,
    width: "100%",
    height: "100%",
  },

  scrollContainer: {
    paddingBottom: 50,
    //alignItems: "center",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: 'flex-start',
    marginTop: 20,
  },
  backText: { marginLeft: 5, fontSize: 14 },

  versionRow: {
    marginTop: 20,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  chainText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
  },
  newLogoIcon: {
    marginBottom: 15,
  },
  publishVersion: {
    color: "white",
    fontWeight: "bold",
  },

  latestVersion: {
    width: "100%",
    maxWidth: 600,
    backgroundColor: "white",
    borderRadius: 12,
    marginTop: 30,
  },

  newVersionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomColor: "#ccc",
    borderBottomWidth: 0.5,
    paddingVertical: 14,
    paddingHorizontal: 10,
  },

  rowLabel: { fontSize: 13 },
  circleMark: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginHorizontal: 6,
    backgroundColor: "red",
  },

  rowFlex: {
    flexDirection: "row",
    alignItems: "center",
  },

  imageRow: {
    marginTop: 30,
    alignItems: "center",
    width: "100%",
  },
  bottomImage: {
    width: "100%",
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  alertBox: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },

  alertTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#222",
    marginBottom: 10,
  },
  versionText: {
    fontSize: 14,
    color: "#333",
  },
  alertMessage: {
    fontSize: 12,
    color: "#333",
    marginTop: 8,
  },

  buttonRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 25,
  },
  okButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  okText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "600",
  },
});
