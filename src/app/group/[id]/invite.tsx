import { View, Text, TouchableOpacity, Share, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useGroup } from '../../../hooks/useGroup';

export default function InviteScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { group } = useGroup(groupId);

  const code = group?.code ?? '...';
  const qrValue = `cuentasamigas://join/${code}`;

  async function handleShare() {
    try {
      await Share.share({
        message: `Únete a "${group?.name ?? 'mi grupo'}" en CuentasAmigas con el código: ${code}\n\nO abre este enlace: ${qrValue}`,
        title: 'Invitación a CuentasAmigas',
      });
    } catch (e) {
      // User cancelled
    }
  }

  async function handleCopyCode() {
    await Clipboard.setStringAsync(code);
    Alert.alert('Copiado', 'El código se ha copiado al portapapeles.');
  }

  return (
    <View className="flex-1 bg-surface">
      {/* Header */}
      <View className="bg-primary px-6 pt-14 pb-6 flex-row items-center">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-white text-xl font-bold">Invitar al grupo</Text>
          <Text className="text-white/70 text-sm">{group?.name}</Text>
        </View>
      </View>

      <View className="flex-1 items-center px-8 pt-10">
        {/* QR Code */}
        <View className="bg-white rounded-3xl p-6 shadow-sm mb-6">
          <QRCode
            value={qrValue}
            size={200}
            color="#1F2937"
            backgroundColor="white"
          />
        </View>

        <Text className="text-gray-400 text-sm mb-3">O comparte este código</Text>

        {/* Code display */}
        <TouchableOpacity
          className="bg-white rounded-2xl px-8 py-4 flex-row items-center gap-3 shadow-sm mb-8"
          onPress={handleCopyCode}
        >
          <Text className="text-3xl font-bold tracking-widest text-primary">{code}</Text>
          <Ionicons name="copy-outline" size={20} color="#9CA3AF" />
        </TouchableOpacity>

        <Text className="text-gray-400 text-sm text-center mb-6 px-4">
          Tus amigos deben abrir CuentasAmigas, tocar "Unirme" e introducir este código (o escanear el QR).
        </Text>

        {/* Share button */}
        <TouchableOpacity
          className="bg-primary rounded-2xl py-4 px-8 flex-row items-center gap-2 w-full justify-center"
          onPress={handleShare}
        >
          <Ionicons name="share-social-outline" size={20} color="white" />
          <Text className="text-white font-bold text-base">Compartir invitación</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
