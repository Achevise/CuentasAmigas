import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { createGroup } from '../hooks/useGroup';
import { useAuthStore } from '../store/authStore';

const CURRENCIES = ['EUR', 'USD', 'GBP', 'MXN', 'ARS', 'COP'];

export default function CreateGroupScreen() {
  const router = useRouter();
  const { uid } = useAuthStore();
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!name.trim()) {
      Alert.alert('Nombre requerido', 'Por favor introduce un nombre para el grupo.');
      return;
    }
    if (!uid) return;

    setLoading(true);
    try {
      const groupId = await createGroup(name.trim(), currency, uid);
      console.log('[create-group] created, navigating to', groupId);
      router.replace(`/group/${groupId}`);
    } catch (e) {
      console.error('[create-group] error:', e);
      Alert.alert('Error', 'No se pudo crear el grupo. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View className="flex-1 px-6 pt-8">
        <Text className="text-2xl font-bold text-gray-800 mb-1">Nuevo grupo</Text>
        <Text className="text-gray-400 mb-8">Crea un grupo para compartir gastos</Text>

        <Text className="text-sm font-semibold text-gray-600 mb-2">Nombre del grupo</Text>
        <TextInput
          className="bg-white rounded-xl px-4 py-3.5 text-base text-gray-800 border border-gray-100 mb-6"
          placeholder="Ej: Vacaciones Ibiza 2025"
          value={name}
          onChangeText={setName}
          maxLength={50}
          autoFocus
        />

        <Text className="text-sm font-semibold text-gray-600 mb-3">Moneda</Text>
        <View className="flex-row flex-wrap gap-2 mb-8">
          {CURRENCIES.map((c) => (
            <TouchableOpacity
              key={c}
              className={`px-4 py-2 rounded-full border ${
                currency === c
                  ? 'bg-primary border-primary'
                  : 'bg-white border-gray-200'
              }`}
              onPress={() => setCurrency(c)}
            >
              <Text className={`font-semibold ${currency === c ? 'text-white' : 'text-gray-600'}`}>
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          className={`rounded-2xl py-4 items-center flex-row justify-center gap-2 ${
            loading || !name.trim() ? 'bg-gray-300' : 'bg-primary'
          }`}
          onPress={handleCreate}
          disabled={loading || !name.trim()}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={20} color="white" />
              <Text className="text-white font-bold text-base">Crear grupo</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
