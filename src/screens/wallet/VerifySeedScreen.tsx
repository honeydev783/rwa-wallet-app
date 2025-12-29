import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { RootStackParamList } from '../../types/navigation';
import { createWalletFromMnemonic } from '../../utils/wallet/walletManager';
import { useDispatch } from 'react-redux';
import { addWalletLocal } from '../../utils/wallet/walletSlice';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { RootSiblingParent } from 'react-native-root-siblings';
import { showToast } from '../../utils/toast';
import i18n from '../../i18n';

type Props = StackScreenProps<RootStackParamList, 'VerifySeed'>;

function shuffle<T>(arr: T[]) {
  const s = [...arr];
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
}

const VerifySeedScreen: React.FC<Props> = ({ route, navigation }) => {
  const { name, mnemonic } = route.params;
  const originalWords = mnemonic.split(' ');

  const dispatch = useDispatch();

  const [selectedWords, setSelectedWords] = useState<(string | null)[]>(Array(12).fill(null));
  const [availableWords, setAvailableWords] = useState(() =>
    shuffle(originalWords).map(w => ({ word: w, disabled: false }))
  );
  const [errorIndex, setErrorIndex] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    setSelectedWords(Array(12).fill(null));
    setAvailableWords(shuffle(originalWords).map(w => ({ word: w, disabled: false })));
    setErrorIndex(null);
    setErrorMessage("");
  }, [mnemonic]);

  const handlePick = (word: string, index: number) => {
    const emptySlot = selectedWords.findIndex(w => w === null);
    if (emptySlot === -1) return;

    const newSelected = [...selectedWords];
    newSelected[emptySlot] = word;
    setSelectedWords(newSelected);

    // disable selected word
    const newAvailable = [...availableWords];
    newAvailable[index].disabled = true;
    setAvailableWords(newAvailable);

    // check if incorrect
    if (word !== originalWords[emptySlot]) {
      setErrorIndex(emptySlot);
      setErrorMessage(i18n.t("statement_wallet_create_2")); // wrong order message
    } else {
      // clear error if it was correct
      setErrorIndex(null);
      setErrorMessage("");
    }
  };

  const removeWord = (slotIndex: number) => {
    const word = selectedWords[slotIndex];
    if (!word) return;

    const newSelected = [...selectedWords];
    newSelected[slotIndex] = null;
    setSelectedWords(newSelected);

    // re-enable in available list
    const newAvailable = availableWords.map(item =>
      item.word === word ? { ...item, disabled: false } : item
    );
    setAvailableWords(newAvailable);

    // clear warnings
    setErrorIndex(null);
    setErrorMessage("");
  };

  const handleConfirm = async () => {
    if (selectedWords.includes(null)) {
      showToast(i18n.t("edit_hint_select_mnemonic"));
      return;
    }

    const candidate = selectedWords.join(' ');
    if (candidate !== mnemonic) {
      showToast(i18n.t("statement_wallet_create_2"));
      setSelectedWords(Array(12).fill(null));
      setAvailableWords(shuffle(originalWords).map(w => ({ word: w, disabled: false })));
      return;
    }

    try {
      const walletInfo = await createWalletFromMnemonic(name, mnemonic);
      dispatch(addWalletLocal(walletInfo));
      showToast(i18n.t("wallet_create_success"));

      setTimeout(() => {
        navigation.navigate("MainTabs", { screen: 'Wallet' });
      }, 1500);
    } catch {
      showToast(i18n.t("toast_wallet_creationg_failed"));
    }
  };

  const isComplete = selectedWords.every(w => w !== null);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <RootSiblingParent>
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
            <Ionicons name="chevron-back" size={20} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerText}>{i18n.t("title_validate_mnemonic")}</Text>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={{ padding: 20 }}>

          <Text style={styles.description}>{i18n.t("statement_wallet_create_1")}</Text>

          {/* SELECTED WORDS GRID */}
          <View style={styles.selectedBox}>
            {selectedWords.map((word, i) => (
              <View key={i} style={styles.wordCell}>
                {word && (
                  <>
                    <Text style={styles.wordText}>{word}</Text>

                    {/* Warning Badge */}
                    {errorIndex === i && (
                      <TouchableOpacity
                        onPress={() => removeWord(i)}
                        style={styles.warningBadge}
                        hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                      >
                        <Text style={styles.warningX}>×</Text>
                      </TouchableOpacity>
                    )}
                  </>
                )}
              </View>
            ))}
          </View>

          {/* ERROR MESSAGE */}
          <View style={[
            styles.errorSection,
            errorMessage !== "" && {
              backgroundColor: "#ffdddd", paddingVertical: 6,
            } // light red
          ]}>
            {errorMessage !== "" && (
              <Text style={styles.errorMessage}>{errorMessage}</Text>
            )}
          </View>
          {/* AVAILABLE WORDS */}
          <View style={styles.availableBox}>
            {availableWords.map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.availableWord, item.disabled && styles.disabledWord]}
                disabled={item.disabled || errorMessage !== ""}
                onPress={() => handlePick(item.word, i)}
              >
                <Text style={item.disabled ? styles.disabledText : styles.availableText}>{item.word}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* FOOTER */}
        <View style={styles.footer}>
          <TouchableOpacity
            onPress={handleConfirm}
            disabled={!isComplete}
            style={[styles.confirmButton, !isComplete && styles.confirmDisabled]}
          >
            <Text style={styles.confirmText}>{i18n.t("btn_title_ok")}</Text>
          </TouchableOpacity>
        </View>
      </RootSiblingParent>
    </SafeAreaView>
  );
};

export default VerifySeedScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(52,179,190,1)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 12,
    height: 50,
    alignItems: "center"
  },
  backButton: {
    position: 'absolute',
    left: 8,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  content: {
    flex: 1,
    backgroundColor: '#f6f6f6',
  },
  description: {
    color: 'black',
    marginBottom: 16,
  },

  /* SELECTED GRID */
  selectedBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    backgroundColor: '#dfdbdbff',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
  },
  wordCell: {
    width: '32%',
    marginBottom: 12,
    height: 30,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  wordText: {
    color: 'black',
    fontWeight: '600',
  },

  /* WARNING BADGE */
  warningBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    backgroundColor: 'red',
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  warningX: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,            // slightly smaller to fit 16px circle
    lineHeight: 12,
    textAlign: 'center',

  },
  errorSection: {
    minHeight: 25,
    maxHeight: 70,         // max 3-4 lines for English
    paddingHorizontal: 10,
    marginTop: 10,
    marginBottom: 10,
    alignItems: "flex-start",
    justifyContent: "center"
  },
  errorMessage: {
    color: '#fd1e05ff',
    textAlign: 'left',
    fontWeight: '300',
    fontSize: 11,
    lineHeight: 18,         // supports multi-line readability
    width: "100%",              // <-- make text take full width
    marginBottom: 0,          // remove margin
  },

  /* AVAILABLE WORDS */
  availableBox: {
    marginTop: 15,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  availableWord: {
    width: '32%',
    paddingVertical: 10,
    marginBottom: 10,
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  disabledWord: {
    backgroundColor: '#ffffff',
    borderColor: '#b8b8b8',
  },
  availableText: {
    color: 'black',
    fontWeight: '400',
  },
  disabledText: {
    color: 'grey',
    fontWeight: '400',
  },
  footer: {
    paddingBottom: 45,
    backgroundColor: '#fff',
    paddingHorizontal: 10,
  },
  confirmButton: {
    backgroundColor: 'rgba(52,179,190,1)',
    paddingVertical: 14,
    borderRadius: 5,
    alignItems: 'center',
  },
  confirmDisabled: {
    backgroundColor: '#91e9ec',
  },
  confirmText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
