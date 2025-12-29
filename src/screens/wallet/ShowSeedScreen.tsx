// src/screens/walletCreation/ShowSeedScreen.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { RootStackParamList } from '../../types/navigation';
import * as Clipboard from 'expo-clipboard';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { RootSiblingParent } from 'react-native-root-siblings';
import { showToast } from '../../utils/toast';
import i18n from '../../i18n';

type Props = StackScreenProps<RootStackParamList, 'ShowSeed'>;

const ShowSeedScreen: React.FC<Props> = ({ route, navigation }) => {
  const { name, mnemonic } = route.params;
  const [copied, setCopied] = useState(false);

  const words = mnemonic.split(' ');

  const handleCopy = async () => {
    await Clipboard.setStringAsync(mnemonic);
    setCopied(true);
    showToast(`${i18n.t("toast_mnemonic_copied")}`);
  };

  const handleNext = () => {
    navigation.navigate('VerifySeed', { name, mnemonic });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <RootSiblingParent>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
            <Ionicons name="chevron-back" size={20} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerText}>{i18n.t("title_backup_mnemonic")}</Text>
        </View>
        <ScrollView style={styles.content} contentContainerStyle={{ padding: 20 }}>
          <Text style={styles.description}>{i18n.t("statement_backup_mnemonic_1")}</Text>

          {/* <View style={styles.seedBox}>
            {words.map((w, i) => (
              <View key={`${w}-${i}`} style={styles.word}>
                <Text style={styles.wordIndex}>{i + 1}.</Text>
                <Text style={styles.wordText}>{w}</Text>
              </View>
            ))}
          </View> */}
          <View style={styles.seedBox}>
            {words.map((w, i) => (
              <View key={`${w}-${i}`} style={styles.word}>
                <Text style={styles.wordText}>{w}</Text>
              </View>
            ))}
          </View>
          <View style={styles.warning}>
            <Text style={styles.labelBold}>{i18n.t("statement_backup_mnemonic_2")}</Text>
            <Text style={styles.label}>{i18n.t("statement_backup_mnemonic_3")}</Text>
            <Text style={styles.label}>{i18n.t("statement_backup_mnemonic_4")}</Text>
            <Text style={styles.label}>{i18n.t("statement_backup_mnemonic_5")}</Text>
            <Text style={styles.label}>{i18n.t("statement_backup_mnemonic_6")}</Text>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextButtonText}>{i18n.t("title_backup_complete_validate")}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.copyButton} onPress={handleCopy}>
            <Text style={styles.copyButtonText}>{i18n.t("btn_title_copy_mnemonic")}</Text>
          </TouchableOpacity>

        </View>
      </RootSiblingParent>

    </SafeAreaView>

  );
};

export default ShowSeedScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'rgba(52, 179, 190, 1)', },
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
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12
  },
  description: {
    color: '#000',
    marginBottom: 16
  },
  
  seedBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 20,
    backgroundColor: '#e5dedefa',
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  word: {
    width: "32%",          // 3 items per row (with spacing)
    aspectRatio: 3 / 1,    // rectangle shape (wide)
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    paddingVertical: 5,
  },

  wordText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#111827",
    textAlign: "center",
  },
  nextButton: {
    backgroundColor: 'rgba(52, 179, 190, 1)',
    padding: 14,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  nextButtonText: {
    color: '#fff',
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 13,
  },
  warning: {
    marginTop: 15,
  },
  label: {
    color: 'red',
    fontSize: 14,
    textAlign: 'left',
    paddingHorizontal: 5,
    paddingBottom: 5,
    width: '100%'
  },
  labelBold: {
    color: 'red',
    fontWeight: 'bold',
  },
  footer: {
    paddingBottom: 15,
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
  },
  copyButton: {
    backgroundColor: '#ffffff',
    padding: 10,
    alignItems: 'center',
    marginTop: 12,
    justifyContent: 'center',
    paddingBottom: 30,
  },
  copyButtonText: {
    color: 'black',
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 13,
  },
});
