import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, Alert, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { addExpense } from '../../../hooks/useExpenses';
import { useParticipants } from '../../../hooks/useParticipants';
import { useGroup } from '../../../hooks/useGroup';
import { useAuthStore } from '../../../store/authStore';
import { parseToCents, formatAmount } from '../../../lib/settlement';
import { EXPENSE_CATEGORIES } from '../../../types';
import type { Participant } from '../../../types';

export default function AddExpenseScreen() {
  const { id: groupId, prefillAmount, prefillDesc, prefillText } =
    useLocalSearchParams<{
      id: string;
      prefillAmount?: string;
      prefillDesc?: string;
      prefillText?: string;
    }>();
  const router = useRouter();
  const uid = useAuthStore((s) => s.uid);
  const { participants } = useParticipants(groupId);
  const { group } = useGroup(groupId);

  const [description, setDescription] = useState(prefillDesc ?? '');
  const [amountStr, setAmountStr] = useState(
    prefillAmount ? (parseInt(prefillAmount, 10) / 100).toFixed(2).replace('.', ',') : '',
  );
  const [paidBy, setPaidBy] = useState<string>(participants[0]?.id ?? '');
  const [category, setCategory] = useState('otros');
  const [date] = useState(Date.now());
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!description.trim()) {
      Alert.alert('Descripción requerida');
      return;
    }
    const cents = parseToCents(amountStr);
    if (cents <= 0) {
      Alert.alert('Importe inválido', 'Introduce un importe mayor que 0.');
      return;
    }
    if (!paidBy) {
      Alert.alert('Pagador requerido', 'Selecciona quién pagó este gasto.');
      return;
    }
    if (!uid) return;

    setSaving(true);
    try {
      await addExpense(groupId, uid, {
        description: description.trim(),
        amount: cents,
        paidBy,
        date,
        category,
        receiptText: prefillText,
      });
      router.back();
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar el gasto.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View className="flex-1 bg-surface">
      {/* Header */}
      <View className="bg-primary px-6 pt-14 pb-6 flex-row items-center">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>
        <Text className="text-white text-xl font-bold flex-1">Nuevo gasto</Text>
        <TouchableOpacity
          onPress={handleSave}
          disabled={saving}
          className="bg-white/20 rounded-xl px-4 py-2"
        >
          {saving ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text className="text-white font-bold">Guardar</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView className="flex-1 px-6 pt-6" keyboardShouldPersistTaps="handled">
          {/* Amount - prominent */}
          <View className="items-center mb-6">
            <Text className="text-sm text-gray-400 mb-1">Importe</Text>
            <View className="flex-row items-center">
              <Text className="text-4xl font-bold text-gray-800 mr-1">
                {group?.currency === 'EUR' ? '€' : group?.currency ?? '€'}
              </Text>
              <TextInput
                className="text-4xl font-bold text-primary"
                value={amountStr}
                onChangeText={setAmountStr}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor="#D1D5DB"
                style={{ minWidth: 120 }}
              />
            </View>
            <TouchableOpacity
              className="mt-2 flex-row items-center gap-1"
              onPress={() => router.push(`/group/${groupId}/scan-receipt`)}
            >
              <Ionicons name="scan-outline" size={16} color="#4F46E5" />
              <Text className="text-primary text-sm font-semibold">Escanear ticket</Text>
            </TouchableOpacity>
          </View>

          {/* Description */}
          <Text className="text-sm font-semibold text-gray-600 mb-2">Descripción</Text>
          <TextInput
            className="bg-white rounded-xl px-4 py-3.5 text-base text-gray-800 border border-gray-100 mb-5"
            placeholder="Ej: Cena en el restaurante"
            value={description}
            onChangeText={setDescription}
            maxLength={80}
          />

          {/* Who paid */}
          <Text className="text-sm font-semibold text-gray-600 mb-3">¿Quién pagó?</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5">
            <View className="flex-row gap-2 pr-4">
              {participants.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setPaidBy(p.id)}
                  className={`flex-row items-center gap-2 px-4 py-2.5 rounded-full border ${
                    paidBy === p.id ? 'border-transparent' : 'border-gray-200 bg-white'
                  }`}
                  style={paidBy === p.id ? { backgroundColor: p.color } : undefined}
                >
                  <Text
                    className={`font-semibold text-sm ${paidBy === p.id ? 'text-white' : 'text-gray-600'}`}
                  >
                    {p.name}
                  </Text>
                </TouchableOpacity>
              ))}
              {participants.length === 0 && (
                <Text className="text-gray-400 italic">
                  Añade participantes primero
                </Text>
              )}
            </View>
          </ScrollView>

          {/* Category */}
          <Text className="text-sm font-semibold text-gray-600 mb-3">Categoría</Text>
          <View className="flex-row flex-wrap gap-2 mb-8">
            {EXPENSE_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                className={`px-4 py-2 rounded-full border capitalize ${
                  category === cat
                    ? 'bg-primary border-primary'
                    : 'bg-white border-gray-200'
                }`}
                onPress={() => setCategory(cat)}
              >
                <Text
                  className={`font-semibold text-sm capitalize ${
                    category === cat ? 'text-white' : 'text-gray-600'
                  }`}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
