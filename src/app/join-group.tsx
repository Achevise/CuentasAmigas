import { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { joinGroupByCode } from '../hooks/useGroup';
import { useAuthStore } from '../store/authStore';
import { normalizeCode } from '../lib/groupCode';

export default function JoinGroupScreen() {
  const router = useRouter();
  const uid = useAuthStore((s) => s.uid);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  async function handleJoin(rawCode: string) {
    const normalized = normalizeCode(rawCode);
    if (normalized.length < 6) {
      Alert.alert('Código inválido', 'El código debe tener 6 caracteres.');
      return;
    }
    if (!uid) return;

    setLoading(true);
    try {
      const groupId = await joinGroupByCode(normalized, uid);
      if (!groupId) {
        Alert.alert('Grupo no encontrado', 'Comprueba el código e inténtalo de nuevo.');
        return;
      }
      router.replace(`/group/${groupId}`);
    } catch (e) {
      Alert.alert('Error', 'No se pudo unir al grupo. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  async function openScanner() {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permiso denegado', 'Necesitamos acceso a la cámara para escanear el QR.');
        return;
      }
    }
    setScanned(false);
    setShowScanner(true);
  }

  function handleBarCodeScanned({ data }: { data: string }) {
    if (scanned) return;
    setScanned(true);
    setShowScanner(false);

    // QR contains: cuentasamigas://join/XXXXXX
    const match = data.match(/cuentasamigas:\/\/join\/([A-Z0-9]{6})/i);
    const extractedCode = match?.[1] ?? data;
    handleJoin(extractedCode);
  }

  return (
    <View className="flex-1 bg-surface px-6 pt-8">
      <Text className="text-2xl font-bold text-gray-800 mb-1">Unirme a un grupo</Text>
      <Text className="text-gray-400 mb-8">
        Introduce el código que te han compartido o escanea el QR
      </Text>

      <Text className="text-sm font-semibold text-gray-600 mb-2">Código del grupo</Text>
      <TextInput
        className="bg-white rounded-xl px-4 py-3.5 text-2xl font-bold text-center tracking-widest text-gray-800 border border-gray-100 mb-4"
        placeholder="XXXXXX"
        value={code}
        onChangeText={(v) => setCode(normalizeCode(v))}
        maxLength={6}
        autoCapitalize="characters"
        autoCorrect={false}
      />

      <TouchableOpacity
        className={`rounded-2xl py-4 items-center flex-row justify-center gap-2 mb-4 ${
          loading || code.length < 6 ? 'bg-gray-300' : 'bg-primary'
        }`}
        onPress={() => handleJoin(code)}
        disabled={loading || code.length < 6}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <>
            <Ionicons name="enter-outline" size={20} color="white" />
            <Text className="text-white font-bold text-base">Unirme</Text>
          </>
        )}
      </TouchableOpacity>

      <View className="flex-row items-center my-4">
        <View className="flex-1 h-px bg-gray-200" />
        <Text className="mx-4 text-gray-400">o</Text>
        <View className="flex-1 h-px bg-gray-200" />
      </View>

      <TouchableOpacity
        className="border-2 border-primary rounded-2xl py-4 items-center flex-row justify-center gap-2"
        onPress={openScanner}
      >
        <Ionicons name="qr-code-outline" size={20} color="#4F46E5" />
        <Text className="text-primary font-bold text-base">Escanear código QR</Text>
      </TouchableOpacity>

      {/* QR Scanner Modal */}
      <Modal visible={showScanner} animationType="slide">
        <View className="flex-1 bg-black">
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          />
          <View className="absolute inset-0 items-center justify-center">
            <View className="w-64 h-64 border-4 border-white rounded-2xl opacity-70" />
            <Text className="text-white mt-4 text-base font-semibold">
              Enfoca el código QR
            </Text>
          </View>
          <TouchableOpacity
            className="absolute top-12 right-6 bg-black/50 rounded-full p-2"
            onPress={() => setShowScanner(false)}
          >
            <Ionicons name="close" size={28} color="white" />
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}
