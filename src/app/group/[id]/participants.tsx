import { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  Modal, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  useParticipants,
  addParticipant,
  updateParticipant,
  deleteParticipant,
} from '../../../hooks/useParticipants';
import { PARTICIPANT_COLORS } from '../../../types';
import type { Participant } from '../../../types';

function FactorSlider({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const presets = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
  return (
    <View>
      <View className="flex-row justify-between mb-2">
        <Text className="text-sm text-gray-600">Factor</Text>
        <Text className="text-sm font-bold text-primary">{value.toFixed(2)}x</Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {presets.map((p) => (
          <TouchableOpacity
            key={p}
            className={`px-3 py-1.5 rounded-full border ${
              Math.abs(value - p) < 0.01
                ? 'bg-primary border-primary'
                : 'bg-white border-gray-200'
            }`}
            onPress={() => onChange(p)}
          >
            <Text
              className={`text-sm font-semibold ${
                Math.abs(value - p) < 0.01 ? 'text-white' : 'text-gray-600'
              }`}
            >
              {p}x
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text className="text-xs text-gray-400 mt-2">
        1x = pago completo · 0.5x = paga la mitad · 2x = paga el doble
      </Text>
    </View>
  );
}

function ParticipantModal({
  visible,
  initial,
  participantCount,
  onSave,
  onClose,
}: {
  visible: boolean;
  initial: Participant | null;
  participantCount: number;
  onSave: (name: string, days: number, factor: number, colorIdx: number) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [days, setDays] = useState(String(initial?.days ?? 1));
  const [factor, setFactor] = useState(initial?.factor ?? 1.0);
  const [colorIdx, setColorIdx] = useState(
    initial ? PARTICIPANT_COLORS.indexOf(initial.color) : participantCount % PARTICIPANT_COLORS.length,
  );
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Nombre requerido');
      return;
    }
    const daysNum = parseInt(days, 10);
    if (isNaN(daysNum) || daysNum < 1) {
      Alert.alert('Días inválidos', 'Introduce un número de días mayor que 0.');
      return;
    }
    setSaving(true);
    try {
      await onSave(name.trim(), daysNum, factor, colorIdx);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView
        className="flex-1 bg-surface"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View className="flex-row items-center px-6 pt-6 pb-4 border-b border-gray-100">
          <TouchableOpacity onPress={onClose} className="mr-4">
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-gray-800 flex-1">
            {initial ? 'Editar persona' : 'Nueva persona'}
          </Text>
          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            className="bg-primary rounded-xl px-4 py-2"
          >
            <Text className="text-white font-bold">{saving ? '...' : 'Guardar'}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1 px-6 pt-6" keyboardShouldPersistTaps="handled">
          {/* Name */}
          <Text className="text-sm font-semibold text-gray-600 mb-2">Nombre</Text>
          <TextInput
            className="bg-white rounded-xl px-4 py-3.5 text-base text-gray-800 border border-gray-100 mb-6"
            placeholder="Ej: María"
            value={name}
            onChangeText={setName}
            autoFocus={!initial}
          />

          {/* Color */}
          <Text className="text-sm font-semibold text-gray-600 mb-3">Color</Text>
          <View className="flex-row flex-wrap gap-3 mb-6">
            {PARTICIPANT_COLORS.map((c, i) => (
              <TouchableOpacity
                key={c}
                className="w-10 h-10 rounded-full items-center justify-center"
                style={{ backgroundColor: c }}
                onPress={() => setColorIdx(i)}
              >
                {colorIdx === i && <Ionicons name="checkmark" size={18} color="white" />}
              </TouchableOpacity>
            ))}
          </View>

          {/* Days */}
          <Text className="text-sm font-semibold text-gray-600 mb-2">Días en el grupo</Text>
          <View className="flex-row items-center bg-white rounded-xl border border-gray-100 mb-6">
            <TouchableOpacity
              className="px-4 py-3.5"
              onPress={() => {
                const v = Math.max(1, parseInt(days, 10) - 1);
                setDays(String(v));
              }}
            >
              <Ionicons name="remove" size={20} color="#4F46E5" />
            </TouchableOpacity>
            <TextInput
              className="flex-1 text-center text-xl font-bold text-gray-800"
              value={days}
              onChangeText={setDays}
              keyboardType="number-pad"
              maxLength={3}
            />
            <TouchableOpacity
              className="px-4 py-3.5"
              onPress={() => setDays(String(parseInt(days, 10) + 1))}
            >
              <Ionicons name="add" size={20} color="#4F46E5" />
            </TouchableOpacity>
          </View>

          {/* Factor */}
          <View className="mb-8">
            <FactorSlider value={factor} onChange={setFactor} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ParticipantRow({
  participant,
  onEdit,
  onDelete,
}: {
  participant: Participant;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View className="bg-white rounded-xl px-4 py-3 mb-2 flex-row items-center">
      <View
        className="w-10 h-10 rounded-full items-center justify-center mr-3"
        style={{ backgroundColor: participant.color }}
      >
        <Text className="text-white font-bold text-base">
          {participant.name.charAt(0).toUpperCase()}
        </Text>
      </View>

      <View className="flex-1">
        <Text className="text-base font-bold text-gray-800">{participant.name}</Text>
        <Text className="text-xs text-gray-400">
          {participant.days} día{participant.days !== 1 ? 's' : ''} · factor {participant.factor}x
        </Text>
      </View>

      <View className="flex-row gap-4">
        <TouchableOpacity onPress={onEdit}>
          <Ionicons name="pencil-outline" size={18} color="#4F46E5" />
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete}>
          <Ionicons name="trash-outline" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function ParticipantsScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const { participants, loading } = useParticipants(groupId);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Participant | null>(null);

  function openAdd() {
    setEditing(null);
    setModalVisible(true);
  }

  function openEdit(p: Participant) {
    setEditing(p);
    setModalVisible(true);
  }

  async function handleSave(name: string, days: number, factor: number, colorIdx: number) {
    if (editing) {
      await updateParticipant(groupId, editing.id, { name, days, factor });
    } else {
      await addParticipant(groupId, name, days, factor, colorIdx);
    }
  }

  function confirmDelete(p: Participant) {
    Alert.alert(
      'Eliminar persona',
      `¿Eliminar a ${p.name} del grupo? Sus gastos no se borrarán.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => deleteParticipant(groupId, p.id),
        },
      ],
    );
  }

  return (
    <View className="flex-1 bg-surface px-4 pt-4">
      {participants.length === 0 && !loading ? (
        <View className="flex-1 items-center justify-center">
          <Ionicons name="person-add-outline" size={60} color="#D1D5DB" />
          <Text className="text-gray-400 text-lg font-semibold mt-4">Sin personas todavía</Text>
          <Text className="text-gray-400 text-sm mt-1 text-center px-8">
            Añade los participantes que compartirán los gastos
          </Text>
        </View>
      ) : (
        <FlatList
          data={participants}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <ParticipantRow
              participant={item}
              onEdit={() => openEdit(item)}
              onDelete={() => confirmDelete(item)}
            />
          )}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        className="absolute bottom-6 right-6 bg-primary w-16 h-16 rounded-full items-center justify-center shadow-lg"
        style={{ elevation: 6 }}
        onPress={openAdd}
      >
        <Ionicons name="person-add-outline" size={26} color="white" />
      </TouchableOpacity>

      <ParticipantModal
        visible={modalVisible}
        initial={editing}
        participantCount={participants.length}
        onSave={handleSave}
        onClose={() => setModalVisible(false)}
      />
    </View>
  );
}
