import { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ActivityIndicator, Alert, Image,
} from 'react-native';
import { CameraView, useCameraPermissions, CameraType } from 'expo-camera';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { extractTextFromReceipt } from '../../../lib/ocr';

export default function ScanReceiptScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [processing, setProcessing] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);

  async function handleCapture() {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.7 });
      if (!photo) return;

      setCapturedUri(photo.uri);
      setProcessing(true);

      const result = await extractTextFromReceipt(photo.base64 ?? '');

      // Navigate back to add-expense with prefilled data
      router.replace({
        pathname: `/group/${groupId}/add-expense`,
        params: {
          prefillAmount: result.detectedAmount ? String(result.detectedAmount) : '',
          prefillDesc: result.detectedDescription ?? '',
          prefillText: result.rawText.slice(0, 500),
        },
      });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Error desconocido';
      Alert.alert('Error al procesar', message);
      setProcessing(false);
      setCapturedUri(null);
    }
  }

  if (!permission) {
    return (
      <View className="flex-1 items-center justify-center bg-black">
        <ActivityIndicator color="white" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-8">
        <Ionicons name="camera-outline" size={64} color="#D1D5DB" />
        <Text className="text-xl font-bold text-gray-800 mt-4 text-center">
          Permiso de cámara requerido
        </Text>
        <Text className="text-gray-400 text-center mt-2 mb-6">
          Necesitamos acceso a la cámara para escanear el ticket
        </Text>
        <TouchableOpacity
          className="bg-primary rounded-2xl px-6 py-3"
          onPress={requestPermission}
        >
          <Text className="text-white font-bold">Permitir acceso</Text>
        </TouchableOpacity>
        <TouchableOpacity className="mt-4" onPress={() => router.back()}>
          <Text className="text-gray-400">Cancelar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Processing overlay
  if (processing && capturedUri) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <Image source={{ uri: capturedUri }} className="absolute inset-0 w-full h-full opacity-30" resizeMode="cover" />
        <View className="items-center">
          <ActivityIndicator size="large" color="white" />
          <Text className="text-white text-lg font-semibold mt-4">Analizando ticket...</Text>
          <Text className="text-white/60 text-sm mt-1">Extrayendo importe y datos</Text>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">
      <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back">
        {/* Overlay guide */}
        <View className="absolute inset-0 items-center justify-center">
          <View className="w-72 h-96 border-2 border-white/70 rounded-2xl" />
          <Text className="text-white text-sm mt-4 font-medium opacity-80">
            Centra el ticket en el recuadro
          </Text>
        </View>

        {/* Corner brackets */}
        <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
          {/* Top-left */}
          <View className="absolute" style={{ left: '14%', top: '12%' }}>
            <View className="w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg" />
          </View>
          {/* Top-right */}
          <View className="absolute" style={{ right: '14%', top: '12%' }}>
            <View className="w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg" />
          </View>
          {/* Bottom-left */}
          <View className="absolute" style={{ left: '14%', bottom: '23%' }}>
            <View className="w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg" />
          </View>
          {/* Bottom-right */}
          <View className="absolute" style={{ right: '14%', bottom: '23%' }}>
            <View className="w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg" />
          </View>
        </View>
      </CameraView>

      {/* Controls */}
      <View className="bg-black px-8 pb-12 pt-6 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-14 h-14 rounded-full border border-white/30 items-center justify-center"
        >
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleCapture}
          className="w-20 h-20 rounded-full bg-white items-center justify-center"
          style={{ elevation: 4 }}
        >
          <View className="w-16 h-16 rounded-full bg-white border-4 border-gray-200" />
        </TouchableOpacity>

        <View className="w-14" />
      </View>
    </View>
  );
}
